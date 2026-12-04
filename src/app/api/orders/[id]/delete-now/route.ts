import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { purgeOrderInputDocuments } from "@/lib/purgeEngine";
import { sendUserNotification } from "@/lib/notifications";

export async function POST(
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
      select: { id: true, customerId: true, orderNumber: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isOwner = order.customerId === session.userId;
    const isAdmin = session.role === "ADMIN";

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Execute verified purge
    const result = await purgeOrderInputDocuments(
      order.id,
      "CUSTOMER_REQUESTED",
      session.userId
    );

    // Notify in order chat
    await prisma.chatMessage.create({
      data: {
        orderId: order.id,
        senderId: session.userId,
        message: `🛡️ [DPDP Act 2023 Erasure Receipt]: All customer-uploaded identity documents have been permanently purged from the storage vault. Cryptographic verification confirmed.`,
      },
    });

    await sendUserNotification({
      userId: order.customerId,
      title: `Documents Purged — ${order.orderNumber}`,
      body: `All uploaded identity documents (${result.purgedCount} file(s)) have been permanently erased from encrypted storage.`,
      type: "PURGE_ALERT",
      channel: "IN_APP",
    });

    return NextResponse.json({
      success: true,
      message: "Customer documents permanently deleted and verified.",
      purgedCount: result.purgedCount,
    });
  } catch (error: any) {
    console.error("Delete now error:", error);
    return NextResponse.json(
      { error: "Failed to purge documents" },
      { status: 500 }
    );
  }
}
