import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readDecryptedFile, deleteEncryptedFile } from "@/lib/storage";

// ============================================================
// Print Agent Device API — used by the local hardware agent
// Authentication via Bearer token (not user JWT)
// ============================================================

async function verifyAgentToken(req: NextRequest) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7);
  const device = await prisma.printAgentDevice.findFirst({
    where: { deviceToken: token },
  });

  return device;
}

// GET /api/agent/poll — Agent polls for new print jobs assigned to it
export async function GET(req: NextRequest) {
  try {
    const device = await verifyAgentToken(req);
    if (!device) {
      return NextResponse.json({ error: "Invalid agent token" }, { status: 401 });
    }

    // Update last seen + mark online
    await prisma.printAgentDevice.update({
      where: { id: device.id },
      data: { isOnline: true, lastSeenAt: new Date() },
    });

    // Find jobs assigned to this device (or unassigned QUEUED jobs)
    const pendingJobs = await prisma.printJob.findMany({
      where: {
        OR: [
          { agentDeviceId: device.id, printStatus: "SPOOLING" },
          { agentDeviceId: null, printStatus: "QUEUED" },
        ],
      },
      include: {
        order: {
          select: {
            orderNumber: true,
            printConfig: true,
            customerNotes: true,
            documents: {
              where: {
                category: "PRINT_JOB_PAYLOAD",
                purgeStatus: "ACTIVE",
              },
              select: { id: true, fileName: true, fileSize: true, mimeType: true },
            },
          },
        },
      },
      orderBy: { queuedAt: "asc" },
      take: 1, // Process one at a time
    });

    if (pendingJobs.length === 0) {
      return NextResponse.json({ status: "idle", jobs: [] });
    }

    const job = pendingJobs[0];

    return NextResponse.json({
      status: "job_available",
      job: {
        id: job.id,
        orderId: job.orderId,
        orderNumber: job.order.orderNumber,
        totalPages: job.totalPages,
        totalCopies: job.totalCopies,
        colorMode: job.colorMode,
        paperSize: job.paperSize,
        duplexMode: job.duplexMode,
        printConfig: job.order.printConfig ? JSON.parse(job.order.printConfig) : null,
        customerNotes: job.order.customerNotes,
        documents: job.order.documents,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/agent/poll — Agent actions: claim job, fetch file, report result
export async function POST(req: NextRequest) {
  try {
    const device = await verifyAgentToken(req);
    if (!device) {
      return NextResponse.json({ error: "Invalid agent token" }, { status: 401 });
    }

    // Update heartbeat
    await prisma.printAgentDevice.update({
      where: { id: device.id },
      data: { isOnline: true, lastSeenAt: new Date() },
    });

    const body = await req.json();
    const { action, jobId, docId, printerName, errorLog } = body;

    switch (action) {
      case "CLAIM": {
        // Agent claims a job
        const job = await prisma.printJob.findUnique({ where: { id: jobId } });
        if (!job || job.printStatus !== "QUEUED") {
          return NextResponse.json({ error: "Job not available for claiming" }, { status: 400 });
        }

        await prisma.printJob.update({
          where: { id: jobId },
          data: {
            printStatus: "SPOOLING",
            agentDeviceId: device.id,
            printerName: printerName || device.deviceName,
          },
        });

        // Also update order status
        const orderJob = await prisma.printJob.findUnique({
          where: { id: jobId },
          include: { order: true },
        });
        if (orderJob) {
          const history = JSON.parse(orderJob.order.statusHistory || "[]");
          history.push({
            status: "PROCESSING",
            timestamp: new Date().toISOString(),
            updatedBy: `agent:${device.deviceName}`,
            note: "Print job claimed by hardware agent",
          });
          await prisma.order.update({
            where: { id: orderJob.orderId },
            data: { status: "PROCESSING", statusHistory: JSON.stringify(history) },
          });
        }

        return NextResponse.json({ success: true, message: "Job claimed" });
      }

      case "FETCH_DOC": {
        // Agent requests encrypted file content (streamed as base64)
        const doc = await prisma.orderDocument.findFirst({
          where: {
            id: docId,
            purgeStatus: "ACTIVE",
            order: { printJob: { id: jobId, agentDeviceId: device.id } },
          },
          include: { order: { select: { orderNumber: true } } },
        });

        if (!doc) {
          return NextResponse.json({ error: "Document not found or not authorized" }, { status: 404 });
        }

        const { buffer, mimeType } = await readDecryptedFile(doc.s3Key);

        // Audit: agent document fetch
        await prisma.auditLog.create({
          data: {
            actorUserId: null,
            action: "AGENT_FETCH_DOCUMENT",
            resourceType: "DOCUMENT",
            resourceId: doc.id,
            metadata: JSON.stringify({
              deviceName: device.deviceName,
              orderNumber: doc.order.orderNumber,
              sha256: doc.sha256Hash,
            }),
          },
        });

        return NextResponse.json({
          success: true,
          document: {
            id: doc.id,
            fileName: doc.fileName,
            mimeType,
            content: buffer.toString("base64"),
            sha256Hash: doc.sha256Hash,
          },
        });
      }

      case "REPORT_PRINTED": {
        // Agent reports successful print
        const job = await prisma.printJob.findUnique({
          where: { id: jobId, agentDeviceId: device.id },
          include: { order: true },
        });
        if (!job) {
          return NextResponse.json({ error: "Job not found or not assigned to this device" }, { status: 404 });
        }

        await prisma.printJob.update({
          where: { id: jobId },
          data: { printStatus: "PRINTED", printedAt: new Date() },
        });

        // Update order to COMPLETED
        const history = JSON.parse(job.order.statusHistory || "[]");
        history.push({
          status: "COMPLETED",
          timestamp: new Date().toISOString(),
          updatedBy: `agent:${device.deviceName}`,
          note: "Print completed by hardware agent — documents will be purged",
        });

        await prisma.order.update({
          where: { id: job.orderId },
          data: {
            status: "COMPLETED",
            statusHistory: JSON.stringify(history),
            completedAt: new Date(),
          },
        });

        // DPDP: Queue all documents for immediate purge
        await prisma.orderDocument.updateMany({
          where: { orderId: job.orderId, category: "PRINT_JOB_PAYLOAD", purgeStatus: "ACTIVE" },
          data: { purgeStatus: "QUEUED_FOR_PURGE" },
        });

        // Audit
        await prisma.auditLog.create({
          data: {
            actorUserId: null,
            action: "AGENT_PRINT_COMPLETE",
            resourceType: "ORDER",
            resourceId: job.orderId,
            metadata: JSON.stringify({
              deviceName: device.deviceName,
              orderNumber: job.order.orderNumber,
            }),
          },
        });

        return NextResponse.json({ success: true, message: "Print reported. Documents queued for purge." });
      }

      case "REPORT_FAILED": {
        // Agent reports print failure
        const job = await prisma.printJob.findUnique({
          where: { id: jobId, agentDeviceId: device.id },
          include: { order: true },
        });
        if (!job) {
          return NextResponse.json({ error: "Job not found" }, { status: 404 });
        }

        await prisma.printJob.update({
          where: { id: jobId },
          data: {
            printStatus: "FAILED",
            errorLog: errorLog || "Agent reported failure — no details",
          },
        });

        await prisma.auditLog.create({
          data: {
            actorUserId: null,
            action: "AGENT_PRINT_FAILED",
            resourceType: "ORDER",
            resourceId: job.orderId,
            metadata: JSON.stringify({
              deviceName: device.deviceName,
              orderNumber: job.order.orderNumber,
              error: errorLog,
            }),
          },
        });

        return NextResponse.json({ success: true, message: "Failure recorded" });
      }

      case "HEARTBEAT": {
        // Simple keep-alive
        return NextResponse.json({
          success: true,
          deviceName: device.deviceName,
          serverTime: new Date().toISOString(),
        });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
