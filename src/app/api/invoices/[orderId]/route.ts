import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createInvoiceForOrder } from "@/lib/payments";

export async function GET(
  _req: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const order = await prisma.order.findUnique({
      where: { id: params.orderId },
      include: {
        payments: {
          where: { paymentStatus: "SUCCESS" },
          orderBy: { createdAt: "desc" },
        },
        invoice: true,
        customer: { select: { fullName: true, phone: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isOwner = order.customerId === session.userId;
    const isStaff = session.role === "ADMIN" || session.role === "OPERATOR";
    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    let invoice = order.invoice;
    if (!invoice && order.payments.length > 0) {
      invoice = await createInvoiceForOrder(order.id);
    }

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice is generated after payment is confirmed" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      invoice: {
        ...invoice,
        shopDetails: JSON.parse(invoice.shopDetails),
        items: JSON.parse(invoice.items),
      },
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt,
        customerPhone: order.customer.phone,
      },
      payment: order.payments[0] || null,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load invoice" }, { status: 500 });
  }
}
