import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

// ============================================================
// GET /api/admin/print-queue  — List all print jobs
// POST /api/admin/print-queue — Register a new print agent device
// ============================================================

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OPERATOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status"); // QUEUED, SPOOLING, PRINTED, FAILED
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = 20;

    const whereClause: any = {};
    if (statusFilter) whereClause.printStatus = statusFilter;

    const [printJobs, total] = await Promise.all([
      prisma.printJob.findMany({
        where: whereClause,
        include: {
          order: {
            select: {
              orderNumber: true,
              status: true,
              totalAmount: true,
              customerNotes: true,
              printConfig: true,
              createdAt: true,
              customer: {
                select: { phone: true, fullName: true },
              },
              documents: {
                where: { category: "PRINT_JOB_PAYLOAD" },
                select: { id: true, fileName: true, fileSize: true, purgeStatus: true },
              },
            },
          },
          agentDevice: {
            select: { deviceName: true, isOnline: true, lastSeenAt: true },
          },
        },
        orderBy: { queuedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.printJob.count({ where: whereClause }),
    ]);

    // Also get agent devices for the queue panel
    const agentDevices = await prisma.printAgentDevice.findMany({
      select: {
        id: true,
        deviceName: true,
        isOnline: true,
        lastSeenAt: true,
        registeredAt: true,
        _count: { select: { printJobs: true } },
      },
      orderBy: { lastSeenAt: "desc" },
    });

    // Queue stats
    const stats = await prisma.printJob.groupBy({
      by: ["printStatus"],
      _count: { _all: true },
    });

    return NextResponse.json({
      printJobs: printJobs.map((job) => ({
        ...job,
        order: {
          ...job.order,
          printConfig: job.order.printConfig ? JSON.parse(job.order.printConfig) : null,
        },
      })),
      agentDevices,
      stats: stats.reduce((acc, s) => ({ ...acc, [s.printStatus]: s._count._all }), {}),
      pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { deviceName } = body;

    if (!deviceName || deviceName.trim().length < 3) {
      return NextResponse.json({ error: "Device name must be at least 3 characters" }, { status: 400 });
    }

    // Generate a secure device token (256 bits)
    const deviceToken = crypto.randomBytes(32).toString("hex");

    const device = await prisma.printAgentDevice.create({
      data: {
        ownerId: user.userId,
        deviceName: deviceName.trim(),
        deviceToken,
        isOnline: false,
      },
    });

    // Audit
    await prisma.auditLog.create({
      data: {
        actorUserId: user.userId,
        action: "PRINT_AGENT_REGISTERED",
        resourceType: "PRINT_AGENT",
        resourceId: device.id,
        metadata: JSON.stringify({ deviceName: device.deviceName }),
      },
    });

    return NextResponse.json({
      success: true,
      device: {
        id: device.id,
        deviceName: device.deviceName,
        deviceToken, // Only shown once!
        registeredAt: device.registeredAt,
      },
      instructions:
        "Save the deviceToken securely. It will not be shown again. Run the print agent with: node agent.js --token <deviceToken>",
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
