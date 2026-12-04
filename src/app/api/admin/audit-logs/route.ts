import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "OPERATOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const actionFilter = searchParams.get("action");

    const where: any = {};
    if (actionFilter && actionFilter !== "ALL") {
      where.action = actionFilter;
    }

    const logs = await prisma.auditLog.findMany({
      where,
      include: {
        actor: { select: { fullName: true, role: true, phone: true } },
      },
      orderBy: { timestamp: "desc" },
      take: 100,
    });

    const parsedLogs = logs.map((l) => ({
      ...l,
      metadata: JSON.parse(l.metadata || "{}"),
    }));

    return NextResponse.json({ logs: parsedLogs });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch audit logs" }, { status: 500 });
  }
}
