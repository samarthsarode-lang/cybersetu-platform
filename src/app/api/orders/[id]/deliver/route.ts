import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { APP_CONFIG } from "@/lib/constants";
import { sendUserNotification } from "@/lib/notifications";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getCurrentUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "OPERATOR")) {
      return NextResponse.json({ error: "Only staff can deliver certificates" }, { status: 403 });
    }

    const { document, note } = await request.json();

    if (!document || !document.s3Key) {
      return NextResponse.json({ error: "Certificate document payload is required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({ where: { id: params.id } });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Compute TTL for output certificate download (Default 48 hours)
    const ttlHours = APP_CONFIG.certificateTtlHours;
    const outputExpiryAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

    // Save final document
    const finalDoc = await prisma.orderDocument.create({
      data: {
        orderId: order.id,
        category: "OPERATOR_OUTPUT",
        fileName: document.fileName,
        s3Key: document.s3Key,
        fileSize: document.fileSize,
        mimeType: document.mimeType,
        sha256Hash: document.sha256Hash,
        expiresAt: outputExpiryAt,
        purgeStatus: "ACTIVE",
      },
    });

    // Update order status to DELIVERED
    const currentHistory = JSON.parse(order.statusHistory || "[]");
    const updatedHistory = [
      ...currentHistory,
      {
        status: "DELIVERED",
        timestamp: new Date().toISOString(),
        updatedBy: session.fullName || "Staff",
        note: note || `Finished certificate delivered digitally (Available for ${ttlHours}h)`,
      },
    ];

    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "DELIVERED",
        outputExpiryAt,
        statusHistory: JSON.stringify(updatedHistory),
      },
    });

    // Post notification in order chat
    await prisma.chatMessage.create({
      data: {
        orderId: order.id,
        senderId: session.userId,
        message: `🎉 Great news! Your official certificate "${document.fileName}" has been delivered! You can download it directly from your order dashboard. Please save it within ${ttlHours} hours before auto-purge.`,
        hasAttachment: true,
        attachmentKey: document.s3Key,
      },
    });

    await sendUserNotification({
      userId: order.customerId,
      title: `Certificate Delivered — ${order.orderNumber}`,
      body: `Your document "${document.fileName}" is ready for download. Please save it within ${ttlHours} hours before auto-purge.`,
      type: "ORDER_UPDATE",
      channel: "IN_APP",
    });

    return NextResponse.json({
      success: true,
      message: "Certificate delivered successfully",
      document: finalDoc,
    });
  } catch (error: any) {
    console.error("Delivery error:", error);
    return NextResponse.json({ error: "Failed to deliver certificate" }, { status: 500 });
  }
}
