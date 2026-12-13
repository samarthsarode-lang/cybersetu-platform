import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signSessionToken, AUTH_COOKIE_NAME } from "@/lib/auth";
import { jwtVerify } from "jose";
import crypto from "crypto";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "cybersetu_production_grade_jwt_secret_key_super_secure_32chars"
);

export async function POST(request: Request) {
  try {
    const { email, code, fullName, challengeToken } = await request.json();

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email address and OTP code are required" },
        { status: 400 }
      );
    }

    const cleanedEmail = String(email).trim().toLowerCase();
    const codeHash = crypto.createHash("sha256").update(String(code).trim()).digest("hex");

    let verified = false;

    // 1. Verify via signed stateless challengeToken when provided
    if (challengeToken && typeof challengeToken === "string") {
      try {
        const { payload } = await jwtVerify(challengeToken, JWT_SECRET);
        if (payload.email === cleanedEmail && payload.codeHash === codeHash) {
          verified = true;
        }
      } catch {
        verified = false;
      }
    }

    // 2. Fallback to DB OTP lookup if challengeToken not provided
    if (!verified) {
      try {
        const verification = await prisma.otpVerification.findFirst({
          where: {
            email: cleanedEmail,
            codeHash,
            expiresAt: { gt: new Date() },
          },
          orderBy: { createdAt: "desc" },
        });
        if (verification) {
          verified = true;
          await prisma.otpVerification.delete({ where: { id: verification.id } });
        }
      } catch {
        // Ignore DB error if already failed challengeToken
      }
    }

    if (!verified) {
      return NextResponse.json(
        { error: "Invalid or expired verification code. Please request a new one." },
        { status: 400 }
      );
    }

    // Find or create user in DB (with graceful stateless fallback if Vercel DB is not yet linked)
    let userRecord: {
      id: string;
      email: string | null;
      phone: string | null;
      fullName: string | null;
      role: string;
    };

    try {
      let user = await prisma.user.findUnique({
        where: { email: cleanedEmail },
      });

      if (!user) {
        user = await prisma.user.create({
          data: {
            email: cleanedEmail,
            emailVerified: true,
            fullName: fullName?.trim() || cleanedEmail.split("@")[0],
            role: "CUSTOMER",
          },
        });
      } else if (!user.emailVerified || (fullName && !user.fullName)) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            emailVerified: true,
            fullName: user.fullName || fullName?.trim() || undefined,
          },
        });
      }
      userRecord = user;
    } catch (dbErr) {
      console.warn("User DB lookup skipped (stateless session fallback):", (dbErr as any)?.message);
      userRecord = {
        id: `usr_${crypto.createHash("sha256").update(cleanedEmail).digest("hex").slice(0, 16)}`,
        email: cleanedEmail,
        phone: null,
        fullName: fullName?.trim() || cleanedEmail.split("@")[0],
        role: "CUSTOMER",
      };
    }

    const token = await signSessionToken({
      userId: userRecord.id,
      phone: userRecord.phone,
      email: userRecord.email,
      role: userRecord.role as any,
      fullName: userRecord.fullName,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: userRecord.id,
        email: userRecord.email,
        phone: userRecord.phone,
        fullName: userRecord.fullName,
        role: userRecord.role,
      },
    });

    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Error verifying email OTP:", error);
    return NextResponse.json({ error: "Email verification failed" }, { status: 500 });
  }
}
