import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";
import { SignJWT } from "jose";
import crypto from "crypto";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "cybersetu_production_grade_jwt_secret_key_super_secure_32chars"
);

export async function POST(request: Request) {
  try {
    const { email, fullName } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email address is required" }, { status: 400 });
    }

    const cleanedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanedEmail)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
    }

    const rawOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = crypto.createHash("sha256").update(rawOtp).digest("hex");
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // Best-effort DB persistence (works locally; skipped gracefully if Vercel has no DB yet)
    try {
      await prisma.otpVerification.create({
        data: {
          email: cleanedEmail,
          codeHash,
          expiresAt,
        },
      });
    } catch (dbErr) {
      console.warn("OTP DB store skipped (using signed challengeToken):", (dbErr as any)?.message);
    }

    // Signed stateless challenge token (works on Vercel serverless even without DB)
    const challengeToken = await new SignJWT({ email: cleanedEmail, codeHash })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(JWT_SECRET);

    const emailResult = await sendVerificationEmail({
      to: cleanedEmail,
      otp: rawOtp,
      fullName: typeof fullName === "string" ? fullName.trim() : undefined,
    });

    if (emailResult.provider === "resend" && !emailResult.delivered) {
      return NextResponse.json(
        { error: emailResult.error || "Failed to send verification email via Resend" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      provider: emailResult.provider,
      challengeToken,
      message:
        emailResult.provider === "resend"
          ? "Verification code sent to your email via Resend"
          : "Verification code generated (dev console fallback)",
      devOtp:
        emailResult.provider === "dev-console" && process.env.ENABLE_DEV_OTP_AUTOFILL === "true"
          ? rawOtp
          : undefined,
    });
  } catch (error: any) {
    console.error("Error sending email OTP:", error);
    return NextResponse.json(
      { error: "Failed to send verification email. Please try again." },
      { status: 500 }
    );
  }
}
