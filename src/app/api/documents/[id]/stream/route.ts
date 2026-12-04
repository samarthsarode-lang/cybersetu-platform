import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readDecryptedFile } from "@/lib/storage";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const doc = await prisma.orderDocument.findUnique({
      where: { id: params.id },
      include: {
        order: {
          select: {
            customerId: true,
            assignedStaffId: true,
            orderNumber: true,
            status: true,
          },
        },
      },
    });

    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // RBAC: Check ownership or staff privileges
    const isOwner = doc.order.customerId === session.userId;
    const isStaff = session.role === "OPERATOR" || session.role === "ADMIN";

    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Customer input documents cannot be directly downloaded by anyone to prevent data leaks;
    // They are viewed only inside the watermarked secure canvas.
    const url = new URL(request.url);
    const download = url.searchParams.get("download") === "true";

    if (download && doc.category !== "OPERATOR_OUTPUT" && !isOwner) {
      return NextResponse.json(
        { error: "Direct download of customer identity documents is disabled for security." },
        { status: 403 }
      );
    }

    // Read and decrypt in memory
    const { buffer, mimeType } = await readDecryptedFile(doc.s3Key);

    // Audit log document view
    await prisma.auditLog.create({
      data: {
        actorUserId: session.userId,
        action: "VIEW_DOCUMENT",
        resourceType: "DOCUMENT",
        resourceId: doc.id,
        metadata: JSON.stringify({
          orderNumber: doc.order.orderNumber,
          category: doc.category,
          sha256: doc.sha256Hash,
        }),
      },
    });

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": mimeType,
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
        "Content-Disposition": download
          ? `attachment; filename="${doc.fileName}"`
          : `inline; filename="${doc.fileName}"`,
      },
    });
  } catch (error: any) {
    console.error("Stream error:", error);
    return NextResponse.json({ error: "Failed to stream document" }, { status: 500 });
  }
}
