import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { finalizeSuccessfulPayment, verifyRazorpaySignature } from "@/lib/payments";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json();
    const {
      paymentId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      sandboxConfirm,
    } = body;

    if (!paymentId) {
      return NextResponse.json({ error: "paymentId is required" }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });

    if (!payment) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
    }

    const isOwner = payment.order.customerId === session.userId;
    const isStaff = session.role === "ADMIN" || session.role === "OPERATOR";
    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const hasLiveSecret =
      !!process.env.RAZORPAY_KEY_SECRET &&
      !process.env.RAZORPAY_KEY_SECRET.includes("demo") &&
      !payment.gatewayTxnId?.startsWith("order_sim_");

    let verifiedTxnId = razorpayPaymentId || payment.gatewayTxnId;
    let verifiedSig = razorpaySignature || null;

    if (hasLiveSecret) {
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return NextResponse.json({ error: "Missing Razorpay verification parameters" }, { status: 400 });
      }
      if (!verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { paymentStatus: "FAILED", notes: "Signature verification failed" },
        });
        return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
      }
    } else if (!sandboxConfirm && !razorpayPaymentId) {
      return NextResponse.json(
        { error: "Missing payment confirmation parameters" },
        { status: 400 }
      );
    } else {
      verifiedTxnId = `pay_sim_${crypto.randomBytes(6).toString("hex")}`;
      verifiedSig = "SANDBOX_VERIFIED";
    }

    const result = await finalizeSuccessfulPayment({
      paymentId: payment.id,
      gatewayTxnId: verifiedTxnId || undefined,
      gatewaySignature: verifiedSig || undefined,
      actorUserId: session.userId,
      note: "Online payment verified",
    });

    return NextResponse.json({
      success: true,
      payment: result.payment,
      invoice: result.invoice,
    });
  } catch (err: any) {
    console.error("Verify payment error:", err);
    return NextResponse.json({ error: err.message || "Payment verification failed" }, { status: 500 });
  }
}
