import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signSessionToken, AUTH_COOKIE_NAME } from "@/lib/auth";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    const { phone, code, fullName } = await request.json();

    if (!phone || !code) {
      return NextResponse.json({ error: "Phone and OTP code are required" }, { status: 400 });
    }

    const cleanedPhone = phone.replace(/\D/g, "").slice(-10);
    const codeHash = crypto.createHash("sha256").update(code.trim()).digest("hex");

    // Check latest valid OTP
    const verification = await prisma.otpVerification.findFirst({
      where: {
        phone: cleanedPhone,
        codeHash,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!verification) {
      return NextResponse.json(
        { error: "Invalid or expired OTP. Please request a new code." },
        { status: 400 }
      );
    }

    // Clean up used OTP
    await prisma.otpVerification.delete({ where: { id: verification.id } });

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { phone: cleanedPhone },
    });

    if (!user) {
      // First registered user gets ADMIN if phone matches default admin or starts fresh
      const isDefaultAdmin = cleanedPhone === "9876543210";
      user = await prisma.user.create({
        data: {
          phone: cleanedPhone,
          phoneVerified: true,
          fullName: fullName || (isDefaultAdmin ? "Cyber Cafe Owner" : "Customer"),
          role: isDefaultAdmin ? "ADMIN" : "CUSTOMER",
        },
      });
    } else if (!user.phoneVerified) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { phoneVerified: true },
      });
    }

    // Generate JWT token
    const token = await signSessionToken({
      userId: user.id,
      phone: user.phone,
      role: user.role as any,
      fullName: user.fullName,
    });

    // Create response and set httpOnly cookie
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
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
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Error verifying OTP:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
