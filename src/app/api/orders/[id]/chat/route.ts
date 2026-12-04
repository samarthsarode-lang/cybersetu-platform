import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
      select: { customerId: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isOwner = order.customerId === session.userId;
    const isStaff = session.role === "OPERATOR" || session.role === "ADMIN";

    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const messages = await prisma.chatMessage.findMany({
      where: { orderId: params.id },
      include: {
        sender: {
          select: { id: true, fullName: true, role: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ messages });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch chat" }, { status: 500 });
  }
}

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
      select: { id: true, customerId: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isOwner = order.customerId === session.userId;
    const isStaff = session.role === "OPERATOR" || session.role === "ADMIN";

    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { message, attachment } = await request.json();

    if (!message && !attachment) {
      return NextResponse.json({ error: "Message or attachment is required" }, { status: 400 });
    }

    // If attachment was uploaded, save it to orderDocument as CHAT_ATTACHMENT
    let attachmentKey = null;
    if (attachment && attachment.s3Key) {
      attachmentKey = attachment.s3Key;
      await prisma.orderDocument.create({
        data: {
          orderId: order.id,
          category: "CHAT_ATTACHMENT",
          fileName: attachment.fileName,
          s3Key: attachment.s3Key,
          fileSize: attachment.fileSize,
          mimeType: attachment.mimeType,
          sha256Hash: attachment.sha256Hash,
          purgeStatus: "ACTIVE",
        },
      });
    }

    const chatMsg = await prisma.chatMessage.create({
      data: {
        orderId: order.id,
        senderId: session.userId,
        message: message || (attachment ? `Sent attachment: ${attachment.fileName}` : ""),
        hasAttachment: Boolean(attachmentKey),
        attachmentKey,
      },
      include: {
        sender: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    return NextResponse.json({ success: true, message: chatMsg });
  } catch (error) {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
