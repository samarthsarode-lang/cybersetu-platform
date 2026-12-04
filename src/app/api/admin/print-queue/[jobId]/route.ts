import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readDecryptedFile } from "@/lib/storage";
import { purgeOrderInputDocuments } from "@/lib/purgeEngine";

// ============================================================
// GET  /api/admin/print-queue/[jobId]  — Get single print job details + stream document
// PATCH /api/admin/print-queue/[jobId] — Update print job status (dispatch, mark printed, etc.)
// ============================================================

type Params = { params: { jobId: string } };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OPERATOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { jobId } = params;
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action"); // "stream-doc"
    const docId = searchParams.get("docId");

    if (action === "stream-doc" && docId) {
      // Stream a print document for operator browser printing
      const doc = await prisma.orderDocument.findFirst({
        where: {
          id: docId,
          category: "PRINT_JOB_PAYLOAD",
          purgeStatus: "ACTIVE",
          order: { printJob: { id: jobId } },
        },
        include: { order: { select: { orderNumber: true } } },
      });

      if (!doc) {
        return NextResponse.json({ error: "Document not found or already purged" }, { status: 404 });
      }

      // Audit: document view
      await prisma.auditLog.create({
        data: {
          actorUserId: user.userId,
          action: "VIEW_PRINT_DOCUMENT",
          resourceType: "DOCUMENT",
          resourceId: doc.id,
          metadata: JSON.stringify({
            orderNumber: doc.order.orderNumber,
            sha256: doc.sha256Hash,
          }),
        },
      });

      const { buffer, mimeType } = await readDecryptedFile(doc.s3Key);
      return new Response(new Uint8Array(buffer), {
        headers: {
          "Content-Type": mimeType,
          "Content-Disposition": `inline; filename="${doc.fileName}"`,
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    // Default: get job details
    const job = await prisma.printJob.findUnique({
      where: { id: jobId },
      include: {
        order: {
          include: {
            customer: { select: { phone: true, fullName: true } },
            documents: {
              where: { category: "PRINT_JOB_PAYLOAD" },
              select: {
                id: true,
                fileName: true,
                fileSize: true,
                mimeType: true,
                purgeStatus: true,
                createdAt: true,
              },
            },
          },
        },
        agentDevice: {
          select: { deviceName: true, isOnline: true, lastSeenAt: true },
        },
      },
    });

    if (!job) {
      return NextResponse.json({ error: "Print job not found" }, { status: 404 });
    }

    return NextResponse.json({
      job: {
        ...job,
        order: {
          ...job.order,
          printConfig: job.order.printConfig ? JSON.parse(job.order.printConfig) : null,
          statusHistory: job.order.statusHistory ? JSON.parse(job.order.statusHistory) : [],
        },
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OPERATOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { jobId } = params;
    const body = await req.json();
    const { action, agentDeviceId, printerName, errorLog } = body;

    const job = await prisma.printJob.findUnique({
      where: { id: jobId },
      include: { order: true },
    });

    if (!job) {
      return NextResponse.json({ error: "Print job not found" }, { status: 404 });
    }

    let updatedJob;
    let orderStatusUpdate: string | null = null;

    switch (action) {
      case "DISPATCH": {
        // Send to agent device (or queue for browser print)
        if (job.printStatus !== "QUEUED") {
          return NextResponse.json({ error: "Job is not in QUEUED state" }, { status: 400 });
        }
        updatedJob = await prisma.printJob.update({
          where: { id: jobId },
          data: {
            printStatus: "SPOOLING",
            agentDeviceId: agentDeviceId || null,
            printerName: printerName || null,
          },
        });
        orderStatusUpdate = "PROCESSING";
        break;
      }

      case "MARK_PRINTED": {
        // Job completed successfully — trigger auto-purge
        if (!["SPOOLING", "QUEUED"].includes(job.printStatus)) {
          return NextResponse.json({ error: "Job cannot be marked as printed from current state" }, { status: 400 });
        }

        updatedJob = await prisma.printJob.update({
          where: { id: jobId },
          data: {
            printStatus: "PRINTED",
            printedAt: new Date(),
          },
        });
        orderStatusUpdate = "COMPLETED";

        // DPDP COMPLIANCE: Auto-purge all print documents immediately after printing
        try {
          const purgeResult = await purgeOrderInputDocuments(
            job.orderId,
            "AUTO_ON_COMPLETION",
            user.userId
          );
          await prisma.auditLog.create({
            data: {
              actorUserId: user.userId,
              action: "PRINT_POST_PURGE",
              resourceType: "ORDER",
              resourceId: job.orderId,
              metadata: JSON.stringify({
                orderNumber: job.order.orderNumber,
                purgedDocuments: purgeResult.purgedCount,
                trigger: "MARK_PRINTED",
              }),
            },
          });
        } catch (purgeErr: any) {
          console.error("Post-print purge failed:", purgeErr);
          // Don't fail the request — but log it
          await prisma.auditLog.create({
            data: {
              actorUserId: user.userId,
              action: "PURGE_FAILED",
              resourceType: "ORDER",
              resourceId: job.orderId,
              metadata: JSON.stringify({ error: purgeErr.message }),
            },
          });
        }
        break;
      }

      case "MARK_FAILED": {
        updatedJob = await prisma.printJob.update({
          where: { id: jobId },
          data: {
            printStatus: "FAILED",
            errorLog: errorLog || "Print job failed — no details provided",
          },
        });
        orderStatusUpdate = "REJECTED";
        break;
      }

      case "REQUEUE": {
        if (job.printStatus !== "FAILED") {
          return NextResponse.json({ error: "Only failed jobs can be requeued" }, { status: 400 });
        }
        updatedJob = await prisma.printJob.update({
          where: { id: jobId },
          data: {
            printStatus: "QUEUED",
            errorLog: null,
            agentDeviceId: null,
          },
        });
        orderStatusUpdate = "PROCESSING";
        break;
      }

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    // Update order status if needed
    if (orderStatusUpdate) {
      const currentHistory: any[] = JSON.parse(job.order.statusHistory || "[]");
      currentHistory.push({
        status: orderStatusUpdate,
        timestamp: new Date().toISOString(),
        updatedBy: user.userId,
        note: `Print job ${action}`,
      });

      await prisma.order.update({
        where: { id: job.orderId },
        data: {
          status: orderStatusUpdate,
          statusHistory: JSON.stringify(currentHistory),
          completedAt: orderStatusUpdate === "COMPLETED" ? new Date() : undefined,
        },
      });
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        actorUserId: user.userId,
        action: `PRINT_JOB_${action}`,
        resourceType: "PRINT_JOB",
        resourceId: jobId,
        metadata: JSON.stringify({
          orderNumber: job.order.orderNumber,
          oldStatus: job.printStatus,
          newStatus: updatedJob.printStatus,
        }),
      },
    });

    return NextResponse.json({ success: true, job: updatedJob });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
