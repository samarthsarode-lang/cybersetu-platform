import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storeEncryptedFile } from "@/lib/storage";
import { generateOrderNumber } from "@/lib/orders";
import { calculatePrintQuote } from "@/lib/printPricing";
import crypto from "crypto";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const formData = await req.formData();

    // Extract print configuration
    const pages = parseInt(formData.get("pages") as string) || 1;
    const copies = parseInt(formData.get("copies") as string) || 1;
    const colorMode = (formData.get("colorMode") as string) || "BW";
    const paperSize = (formData.get("paperSize") as string) || "A4";
    const duplexMode = (formData.get("duplexMode") as string) || "SIMPLEX";
    const finishing = (formData.get("finishing") as string) || "NONE";
    const customerNotes = (formData.get("customerNotes") as string) || "";

    // Validate
    if (!["BW", "COLOR"].includes(colorMode)) {
      return NextResponse.json({ error: "Invalid colorMode" }, { status: 400 });
    }
    if (!["A4", "A3", "LEGAL"].includes(paperSize)) {
      return NextResponse.json({ error: "Invalid paperSize" }, { status: 400 });
    }

    // Calculate quote
    const quote = calculatePrintQuote({
      pages,
      copies,
      colorMode: colorMode as "BW" | "COLOR",
      paperSize: paperSize as "A4" | "A3" | "LEGAL",
      duplexMode: duplexMode as "SIMPLEX" | "DUPLEX",
      finishing: finishing as "NONE" | "SPIRAL_BINDING" | "HARD_BINDING" | "LAMINATION",
    });

    // Handle file upload(s)
    const uploadedDocIds: string[] = [];
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "At least one file is required for printing" }, { status: 400 });
    }

    // Validate file types
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/tiff"];
    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        return NextResponse.json(
          { error: `File type ${file.type} not supported. Allowed: PDF, JPEG, PNG, TIFF` },
          { status: 400 }
        );
      }
      if (file.size > 50 * 1024 * 1024) {
        return NextResponse.json({ error: "File size cannot exceed 50MB" }, { status: 400 });
      }
    }

    // Create order in database
    const orderNumber = await generateOrderNumber();
    const printConfig = JSON.stringify({
      pages,
      copies,
      colorMode,
      paperSize,
      duplexMode,
      finishing,
      fileCount: files.length,
    });

    const order = await prisma.order.create({
      data: {
        orderNumber,
        orderType: "PRINT_XEROX",
        customerId: user.userId,
        status: "SUBMITTED",
        statusHistory: JSON.stringify([
          {
            status: "SUBMITTED",
            timestamp: new Date().toISOString(),
            updatedBy: user.userId,
            note: "Print order submitted by customer",
          },
        ]),
        printConfig,
        customerNotes,
        subtotal: quote.subtotal,
        taxAmount: quote.taxAmount,
        totalAmount: quote.totalAmount,
        deliveryMethod: "DIGITAL",
      },
    });

    // Store files in encrypted vault
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const metadata = await storeEncryptedFile(buffer, file.name, file.type);

      await prisma.orderDocument.create({
        data: {
          orderId: order.id,
          category: "PRINT_JOB_PAYLOAD",
          fileName: metadata.fileName,
          s3Key: metadata.s3Key,
          fileSize: metadata.fileSize,
          mimeType: metadata.mimeType,
          sha256Hash: metadata.sha256Hash,
          purgeStatus: "ACTIVE",
        },
      });
    }

    // Create PrintJob record
    await prisma.printJob.create({
      data: {
        orderId: order.id,
        totalPages: pages,
        totalCopies: copies,
        colorMode,
        paperSize,
        duplexMode,
        printStatus: "QUEUED",
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        actorUserId: user.userId,
        action: "PRINT_ORDER_CREATED",
        resourceType: "ORDER",
        resourceId: order.id,
        metadata: JSON.stringify({
          orderNumber,
          pages,
          copies,
          colorMode,
          totalAmount: quote.totalAmount,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        totalAmount: order.totalAmount,
        printConfig: quote.breakdown,
      },
    }, { status: 201 });
  } catch (err: any) {
    console.error("Print order error:", err);
    return NextResponse.json({ error: err.message || "Failed to create print order" }, { status: 500 });
  }
}
