import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signSessionToken, AUTH_COOKIE_NAME } from "@/lib/auth";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    const { email, code, fullName } = await request.json();

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email address and OTP code are required" },
        { status: 400 }
      );
    }

    const cleanedEmail = String(email).trim().toLowerCase();
    const codeHash = crypto.createHash("sha256").update(String(code).trim()).digest("hex");

    const verification = await prisma.otpVerification.findFirst({
      where: {
        email: cleanedEmail,
        codeHash,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!verification) {
      return NextResponse.json(
        { error: "Invalid or expired verification code. Please request a new one." },
        { status: 400 }
      );
    }

    await prisma.otpVerification.delete({ where: { id: verification.id } });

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

    const token = await signSessionToken({
      userId: user.id,
      phone: user.phone,
      email: user.email,
      role: user.role as any,
      fullName: user.fullName,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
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
