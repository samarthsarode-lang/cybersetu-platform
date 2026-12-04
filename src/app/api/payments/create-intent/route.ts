import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { APP_CONFIG } from "@/lib/constants";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json();
    const { orderId, paymentMethod = "RAZORPAY_UPI" } = body;

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    if (!["RAZORPAY_UPI", "RAZORPAY_CARD"].includes(paymentMethod)) {
      return NextResponse.json({ error: "Invalid online paymentMethod" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isOwner = order.customerId === session.userId;
    const isStaff = session.role === "ADMIN" || session.role === "OPERATOR";
    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const alreadyPaid = order.payments.find((p) => p.paymentStatus === "SUCCESS");
    if (alreadyPaid) {
      return NextResponse.json({ error: "Order is already paid" }, { status: 400 });
    }

    const amountInPaise = Math.round(order.totalAmount * 100);
    const hasRazorpayKeys =
      !!process.env.RAZORPAY_KEY_ID &&
      !!process.env.RAZORPAY_KEY_SECRET &&
      !process.env.RAZORPAY_KEY_ID.includes("demo");

    let gatewayOrderId = `order_sim_${crypto.randomBytes(8).toString("hex")}`;
    let mode: "RAZORPAY_LIVE" | "SANDBOX" = "SANDBOX";

    if (hasRazorpayKeys) {
      try {
        const auth = Buffer.from(
          `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
        ).toString("base64");

        const rpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: amountInPaise,
            currency: "INR",
            receipt: order.orderNumber,
          }),
        });

        if (rpRes.ok) {
          const rpData = await rpRes.json();
          gatewayOrderId = rpData.id;
          mode = "RAZORPAY_LIVE";
        }
      } catch (e) {
        console.warn("Razorpay live intent fallback to sandbox:", e);
      }
    }

    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        paymentMethod,
        paymentStatus: "PENDING",
        amount: order.totalAmount,
        currency: "INR",
        gatewayTxnId: gatewayOrderId,
        notes: `Intent created (${mode})`,
      },
    });

    if (order.status === "SUBMITTED") {
      const history = JSON.parse(order.statusHistory || "[]");
      history.push({
        status: "PAYMENT_PENDING",
        timestamp: new Date().toISOString(),
        updatedBy: "Customer",
        note: `Online payment initiated (${paymentMethod})`,
      });
      await prisma.order.update({
        where: { id: order.id },
        data: { status: "PAYMENT_PENDING", statusHistory: JSON.stringify(history) },
      });
    }

    const upiIntentUri = `upi://pay?pa=${encodeURIComponent(APP_CONFIG.shopUpiId)}&pn=${encodeURIComponent(
      APP_CONFIG.shopName
    )}&am=${order.totalAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(order.orderNumber)}`;

    return NextResponse.json({
      success: true,
      mode,
      paymentId: payment.id,
      gatewayOrderId,
      amount: order.totalAmount,
      amountInPaise,
      currency: "INR",
      orderNumber: order.orderNumber,
      upiId: APP_CONFIG.shopUpiId,
      upiIntentUri,
      razorpayKeyId: mode === "RAZORPAY_LIVE" ? process.env.RAZORPAY_KEY_ID : null,
    });
  } catch (err: any) {
    console.error("Create payment intent error:", err);
    return NextResponse.json({ error: err.message || "Failed to initiate payment" }, { status: 500 });
  }
}
