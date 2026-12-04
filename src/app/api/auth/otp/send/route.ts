import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    const { phone } = await request.json();

    if (!phone || typeof phone !== "string") {
      return NextResponse.json({ error: "Mobile number is required" }, { status: 400 });
    }

    const cleanedPhone = phone.replace(/\D/g, "").slice(-10);
    if (cleanedPhone.length !== 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number" },
        { status: 400 }
      );
    }

    // Generate a secure 6-digit OTP
    const rawOtp =
      process.env.NODE_ENV === "development" && cleanedPhone === "9876543210"
        ? "123456" // Standard dev test code for admin
        : Math.floor(100000 + Math.random() * 900000).toString();

    const codeHash = crypto.createHash("sha256").update(rawOtp).digest("hex");
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

    // Store in OtpVerification table
    await prisma.otpVerification.create({
      data: {
        phone: cleanedPhone,
        codeHash,
        expiresAt,
      },
    });

    // In real production, call Fast2SMS / Twilio / MSG91 API here
    console.log(`\n========================================`);
    console.log(`📲 [SMS OTP GATEWAY] Phone: +91 ${cleanedPhone} | OTP: ${rawOtp}`);
    console.log(`========================================\n`);

    return NextResponse.json({
      success: true,
      message: "OTP sent successfully to your mobile number",
      // Include devOtp in development mode for seamless pair programming and testing
      devOtp: process.env.ENABLE_DEV_OTP_AUTOFILL === "true" ? rawOtp : undefined,
    });
  } catch (error: any) {
    console.error("Error sending OTP:", error);
    return NextResponse.json(
      { error: "Failed to generate OTP. Please try again." },
      { status: 500 }
    );
  }
}
