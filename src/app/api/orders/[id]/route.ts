import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canTransition } from "@/lib/orders";
import { purgeOrderInputDocuments } from "@/lib/purgeEngine";
import { sendUserNotification } from "@/lib/notifications";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        service: true,
        customer: { select: { id: true, fullName: true, phone: true } },
        assignedStaff: { select: { id: true, fullName: true, phone: true } },
        documents: {
          orderBy: { createdAt: "asc" },
        },
        payments: {
          orderBy: { createdAt: "desc" },
        },
        invoice: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // RBAC: Verify ownership
    const isOwner = order.customerId === session.userId;
    const isStaff = session.role === "OPERATOR" || session.role === "ADMIN";

    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    return NextResponse.json({
      order: {
        ...order,
        formData: JSON.parse(order.formData || "{}"),
        statusHistory: JSON.parse(order.statusHistory || "[]"),
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getCurrentUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "OPERATOR")) {
      return NextResponse.json({ error: "Only cafe staff can update order status" }, { status: 403 });
    }

    const { status, note, internalNotes } = await request.json();

    const order = await prisma.order.findUnique({ where: { id: params.id } });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (!canTransition(order.status, status)) {
      return NextResponse.json(
        { error: `Invalid status transition from ${order.status} to ${status}` },
        { status: 400 }
      );
    }

    const currentHistory = JSON.parse(order.statusHistory || "[]");
    const updatedHistory = [
      ...currentHistory,
      {
        status,
        timestamp: new Date().toISOString(),
        updatedBy: session.fullName || "Staff",
        note: note || `Order updated to ${status}`,
      },
    ];

    const data: any = {
      status,
      statusHistory: JSON.stringify(updatedHistory),
    };

    if (internalNotes !== undefined) {
      data.internalNotes = internalNotes;
    }

    if (status === "COMPLETED") {
      data.completedAt = new Date();
    }

    const updated = await prisma.order.update({
      where: { id: params.id },
      data,
    });

    // DPDP Act 2023 Enforcement: Permanent auto-purge of all customer input documents upon completion or cancellation
    if (["COMPLETED", "CANCELLED", "REJECTED"].includes(status)) {
      const trigger = status === "COMPLETED" ? "AUTO_ON_COMPLETION" : "ORDER_CANCELLED";
      await purgeOrderInputDocuments(order.id, trigger, session.userId);
    }

    // Send customer status notification
    await sendUserNotification({
      userId: order.customerId,
      title: `Order ${order.orderNumber} — ${status.replace(/_/g, " ")}`,
      body: note || `Your application status changed to ${status.replace(/_/g, " ")}.`,
      type: status === "COMPLETED" ? "PURGE_ALERT" : "ORDER_UPDATE",
      channel: "IN_APP",
    });

    // Add automated audit log entry
    await prisma.auditLog.create({
      data: {
        actorUserId: session.userId,
        action: "UPDATE_ORDER_STATUS",
        resourceType: "ORDER",
        resourceId: order.id,
        metadata: JSON.stringify({
          fromStatus: order.status,
          toStatus: status,
          orderNumber: order.orderNumber,
        }),
      },
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to update order status" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getCurrentUser();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can reassign orders" }, { status: 403 });
    }

    const { staffId } = await request.json();

    const updated = await prisma.order.update({
      where: { id: params.id },
      data: { assignedStaffId: staffId || null },
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (error) {
    return NextResponse.json({ error: "Failed to assign staff" }, { status: 500 });
  }
}
