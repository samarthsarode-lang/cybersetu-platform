import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentUser();
  if (!session || (session.role !== "ADMIN" && session.role !== "OPERATOR")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const [totalServices, totalUsers, totalStaff, totalOrders, recentOrders] =
    await Promise.all([
      prisma.serviceItem.count({ where: { isActive: true } }),
      prisma.user.count(),
      prisma.user.count({ where: { role: { in: ["OPERATOR", "ADMIN"] } } }),
      prisma.order.count(),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { fullName: true, phone: true } },
          service: { select: { title: true } },
        },
      }),
    ]);

  return NextResponse.json({
    stats: {
      totalServices,
      totalUsers,
      totalStaff,
      totalOrders,
      activeJobs: 0,
      todayRevenue: 0,
    },
    recentOrders,
  });
}
