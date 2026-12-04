import crypto from "crypto";
import { prisma } from "./prisma";
import { APP_CONFIG } from "./constants";
import { sendUserNotification } from "./notifications";

/**
 * Generates sequential invoice number like INV-2026-0001.
 */
export async function generateInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.invoice.count();
  const seq = String(count + 1).padStart(4, "0");
  return `INV-${year}-${seq}`;
}

/**
 * Creates or returns an existing Invoice for a paid Order.
 */
export async function createInvoiceForOrder(orderId: string) {
  const existing = await prisma.invoice.findUnique({ where: { orderId } });
  if (existing) return existing;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      service: true,
      customer: { select: { fullName: true, phone: true } },
    },
  });

  if (!order) {
    throw new Error("Order not found for invoicing");
  }

  const items: Array<{ label: string; quantity: number; unitPrice: number; amount: number }> = [];

  if (order.service) {
    if (order.service.officialFee > 0) {
      items.push({
        label: `${order.service.title} — Official Govt Fee`,
        quantity: 1,
        unitPrice: order.service.officialFee,
        amount: order.service.officialFee,
      });
    }
    if (order.service.cafeCharge > 0) {
      items.push({
        label: `${order.service.title} — Cafe Processing Charge`,
        quantity: 1,
        unitPrice: order.service.cafeCharge,
        amount: order.service.cafeCharge,
      });
    }
  } else if (order.orderType === "PRINT_XEROX") {
    const cfg = order.printConfig ? JSON.parse(order.printConfig) : {};
    const desc = `Remote Xerox / Printing (${cfg.pages || 1}p × ${cfg.copies || 1} sets, ${cfg.colorMode || "BW"}, ${cfg.paperSize || "A4"})`;
    items.push({
      label: desc,
      quantity: 1,
      unitPrice: order.subtotal,
      amount: order.subtotal,
    });
  } else {
    items.push({
      label: `Cyber Cafe Service (${order.orderNumber})`,
      quantity: 1,
      unitPrice: order.subtotal,
      amount: order.subtotal,
    });
  }

  const invoiceNumber = await generateInvoiceNumber();

  return prisma.invoice.create({
    data: {
      invoiceNumber,
      orderId: order.id,
      shopGstin: APP_CONFIG.shopGstin || null,
      shopDetails: JSON.stringify({
        name: APP_CONFIG.shopName,
        address: APP_CONFIG.shopAddress,
        phone: APP_CONFIG.shopPhone,
        email: APP_CONFIG.shopEmail,
        upiId: APP_CONFIG.shopUpiId,
      }),
      customerName: order.customer.fullName || `+91 ${order.customer.phone}`,
      items: JSON.stringify(items),
      taxAmount: order.taxAmount,
      totalAmount: order.totalAmount,
    },
  });
}

/**
 * Verifies Razorpay HMAC SHA-256 signature if secret is configured.
 */
export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string
): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  return expected === signature;
}

/**
 * Finalizes a payment as SUCCESS, logs DailyCashBook income, generates Invoice,
 * transitions order to PAID (when awaiting payment), and notifies the customer.
 */
export async function finalizeSuccessfulPayment(params: {
  paymentId: string;
  gatewayTxnId?: string;
  gatewaySignature?: string;
  collectedByStaffId?: string;
  actorUserId: string;
  note?: string;
}) {
  const {
    paymentId,
    gatewayTxnId,
    gatewaySignature,
    collectedByStaffId,
    actorUserId,
    note,
  } = params;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true, cashBookEntry: true },
  });

  if (!payment) throw new Error("Payment record not found");

  if (payment.paymentStatus === "SUCCESS") {
    const invoice = await createInvoiceForOrder(payment.orderId);
    return { payment, invoice, alreadyFinalized: true };
  }

  const updatedPayment = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: "SUCCESS",
      gatewayTxnId: gatewayTxnId || payment.gatewayTxnId,
      gatewaySignature: gatewaySignature || payment.gatewaySignature,
      collectedByStaffId: collectedByStaffId || payment.collectedByStaffId,
      notes: note || payment.notes,
    },
  });

  // Record DailyCashBook income entry idempotently
  if (!payment.cashBookEntry) {
    const category = payment.order.orderType === "PRINT_XEROX" ? "PRINTING" : "SERVICE_FEE";
    await prisma.dailyCashBook.create({
      data: {
        paymentId: updatedPayment.id,
        entryType: "INCOME",
        category,
        amount: updatedPayment.amount,
        description: `${payment.order.orderNumber} (${updatedPayment.paymentMethod.replace(/_/g, " ")})`,
        recordedById: actorUserId,
      },
    });
  }

  // Transition order to PAID if still waiting for payment
  if (["SUBMITTED", "PAYMENT_PENDING"].includes(payment.order.status)) {
    const history = JSON.parse(payment.order.statusHistory || "[]");
    history.push({
      status: "PAID",
      timestamp: new Date().toISOString(),
      updatedBy: collectedByStaffId ? "Staff Counter" : "Online Payment",
      note: `Payment of ₹${updatedPayment.amount.toFixed(2)} confirmed via ${updatedPayment.paymentMethod}`,
    });

    await prisma.order.update({
      where: { id: payment.orderId },
      data: {
        status: "PAID",
        statusHistory: JSON.stringify(history),
      },
    });
  }

  // Generate invoice
  const invoice = await createInvoiceForOrder(payment.orderId);

  // Send customer notification
  await sendUserNotification({
    userId: payment.order.customerId,
    title: `Payment Confirmed — ${payment.order.orderNumber}`,
    body: `We received ₹${updatedPayment.amount.toFixed(2)} via ${updatedPayment.paymentMethod.replace(/_/g, " ")}. Invoice ${invoice.invoiceNumber} is ready.`,
    type: "PAYMENT_CONFIRM",
    channel: "IN_APP",
  });

  // Zero-PII Audit Log
  await prisma.auditLog.create({
    data: {
      actorUserId,
      action: "PAYMENT_CONFIRMED",
      resourceType: "PAYMENT",
      resourceId: updatedPayment.id,
      metadata: JSON.stringify({
        orderNumber: payment.order.orderNumber,
        amount: updatedPayment.amount,
        method: updatedPayment.paymentMethod,
        invoiceNumber: invoice.invoiceNumber,
      }),
    },
  });

  return { payment: updatedPayment, invoice, alreadyFinalized: false };
}
