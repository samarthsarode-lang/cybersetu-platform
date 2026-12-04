import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "OPERATOR")) {
      return NextResponse.json({ error: "Staff or Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const entryType = searchParams.get("entryType"); // INCOME | EXPENSE
    const category = searchParams.get("category");

    const where: any = {};
    if (entryType && ["INCOME", "EXPENSE"].includes(entryType)) {
      where.entryType = entryType;
    }
    if (category) {
      where.category = category;
    }

    const entries = await prisma.dailyCashBook.findMany({
      where,
      include: {
        payment: {
          select: {
            paymentMethod: true,
            gatewayTxnId: true,
            order: { select: { orderNumber: true } },
          },
        },
      },
      orderBy: { entryDate: "desc" },
      take: 100,
    });

    const totals = await prisma.dailyCashBook.groupBy({
      by: ["entryType"],
      _sum: { amount: true },
      _count: { _all: true },
    });

    const totalIncome =
      totals.find((t) => t.entryType === "INCOME")?._sum.amount || 0;
    const totalExpense =
      totals.find((t) => t.entryType === "EXPENSE")?._sum.amount || 0;

    return NextResponse.json({
      entries,
      summary: {
        totalIncome,
        totalExpense,
        netBalance: totalIncome - totalExpense,
        incomeCount: totals.find((t) => t.entryType === "INCOME")?._count._all || 0,
        expenseCount: totals.find((t) => t.entryType === "EXPENSE")?._count._all || 0,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch cashbook" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { entryType, category, amount, description } = body;

    if (!["INCOME", "EXPENSE"].includes(entryType)) {
      return NextResponse.json({ error: "entryType must be INCOME or EXPENSE" }, { status: 400 });
    }
    if (!category || typeof amount !== "number" || amount <= 0 || !description?.trim()) {
      return NextResponse.json(
        { error: "Valid category, positive amount, and description are required" },
        { status: 400 }
      );
    }

    const entry = await prisma.dailyCashBook.create({
      data: {
        entryType,
        category: category.trim(),
        amount,
        description: description.trim(),
        recordedById: session.userId,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: session.userId,
        action: "CASHBOOK_ENTRY_ADDED",
        resourceType: "CASHBOOK",
        resourceId: entry.id,
        metadata: JSON.stringify({
          entryType: entry.entryType,
          category: entry.category,
          amount: entry.amount,
        }),
      },
    });

    return NextResponse.json({ success: true, entry }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to add cashbook entry" }, { status: 500 });
  }
}
