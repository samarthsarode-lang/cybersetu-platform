import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { finalizeSuccessfulPayment } from "@/lib/payments";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "OPERATOR")) {
      return NextResponse.json({ error: "Staff or Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const {
      orderId,
      paymentMethod = "CASH_AT_COUNTER",
      amount,
      referenceNo,
      notes,
    } = body;

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    if (!["CASH_AT_COUNTER", "SHOP_OFFLINE_UPI"].includes(paymentMethod)) {
      return NextResponse.json({ error: "Invalid offline paymentMethod" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const alreadyPaid = order.payments.find((p) => p.paymentStatus === "SUCCESS");
    if (alreadyPaid) {
      return NextResponse.json({ error: "Order already has a successful payment" }, { status: 400 });
    }

    const collectedAmount = typeof amount === "number" && amount > 0 ? amount : order.totalAmount;
    const txnRef =
      referenceNo?.trim() ||
      `POS-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const pending = await prisma.payment.create({
      data: {
        orderId: order.id,
        paymentMethod,
        paymentStatus: "PENDING",
        amount: collectedAmount,
        currency: "INR",
        gatewayTxnId: txnRef,
        collectedByStaffId: session.userId,
        notes: notes || `Counter collection by ${session.fullName || "Staff"}`,
      },
    });

    const result = await finalizeSuccessfulPayment({
      paymentId: pending.id,
      collectedByStaffId: session.userId,
      actorUserId: session.userId,
      note: notes || `Collected at counter (${paymentMethod})`,
    });

    return NextResponse.json({
      success: true,
      payment: result.payment,
      invoice: result.invoice,
    }, { status: 201 });
  } catch (err: any) {
    console.error("Offline payment error:", err);
    return NextResponse.json({ error: err.message || "Failed to record payment" }, { status: 500 });
  }
}
