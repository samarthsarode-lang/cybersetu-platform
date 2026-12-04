import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/orders";

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to place an order" }, { status: 401 });
    }

    const body = await request.json();
    const {
      serviceId,
      formData,
      uploadedDocuments, // Array of { s3Key, fileName, fileSize, mimeType, sha256Hash, category }
      deliveryMethod,
      deliveryAddress,
      customerNotes,
    } = body;

    let service = null;
    let subtotal = 0;
    let orderType = "GOVERNMENT_SERVICE";

    if (serviceId) {
      service = await prisma.serviceItem.findUnique({ where: { id: serviceId } });
      if (!service) {
        return NextResponse.json({ error: "Selected service does not exist" }, { status: 400 });
      }
      subtotal = service.officialFee + service.cafeCharge;
      orderType = service.serviceType;
    }

    const orderNumber = await generateOrderNumber();

    const order = await prisma.order.create({
      data: {
        orderNumber,
        orderType,
        customerId: session.userId,
        serviceId: service?.id || null,
        status: "SUBMITTED",
        statusHistory: JSON.stringify([
          {
            status: "SUBMITTED",
            timestamp: new Date().toISOString(),
            updatedBy: session.fullName || "Customer",
            note: "Order created and documents submitted online",
          },
        ]),
        formData: JSON.stringify(formData || {}),
        subtotal,
        totalAmount: subtotal,
        deliveryMethod: deliveryMethod || "DIGITAL",
        deliveryAddress: deliveryAddress || null,
        customerNotes: customerNotes || null,
        documents: {
          create: (uploadedDocuments || []).map((doc: any) => ({
            category: doc.category || "CUSTOMER_INPUT",
            fileName: doc.fileName,
            s3Key: doc.s3Key,
            fileSize: doc.fileSize,
            mimeType: doc.mimeType,
            sha256Hash: doc.sha256Hash,
            purgeStatus: "ACTIVE",
          })),
        },
      },
      include: {
        documents: true,
        service: true,
      },
    });

    // Create initial system message in order chat
    await prisma.chatMessage.create({
      data: {
        orderId: order.id,
        senderId: session.userId,
        message: `Hello! I have submitted my application for "${service?.title || "Cyber Cafe Service"}". Please review my uploaded documents.`,
      },
    });

    return NextResponse.json({ success: true, order });
  } catch (error: any) {
    console.error("Order creation failed:", error);
    return NextResponse.json({ error: "Failed to submit order" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const where: any = {};

    // Customer only sees their orders
    if (session.role === "CUSTOMER") {
      where.customerId = session.userId;
    } else {
      // Staff / Admin can filter by status
      if (status && status !== "ALL") {
        where.status = status;
      }
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        service: { select: { title: true, slug: true, estimatedDays: true } },
        customer: { select: { fullName: true, phone: true } },
        assignedStaff: { select: { fullName: true, phone: true } },
        _count: { select: { documents: true, chatMessages: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const parsedOrders = orders.map((o) => ({
      ...o,
      formData: JSON.parse(o.formData || "{}"),
      statusHistory: JSON.parse(o.statusHistory || "[]"),
    }));

    return NextResponse.json({ orders: parsedOrders });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}
