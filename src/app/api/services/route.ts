import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category");
    const query = searchParams.get("q")?.toLowerCase();

    // Fetch all active categories with order
    const categories = await prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      include: {
        _count: {
          select: { services: { where: { isActive: true } } },
        },
      },
    });

    // Fetch services matching filter
    const whereClause: any = { isActive: true };
    if (categorySlug && categorySlug !== "all") {
      whereClause.category = { slug: categorySlug };
    }

    if (query) {
      whereClause.OR = [
        { title: { contains: query } },
        { description: { contains: query } },
        { instructions: { contains: query } },
      ];
    }

    const services = await prisma.serviceItem.findMany({
      where: whereClause,
      include: {
        category: {
          select: { name: true, slug: true, icon: true },
        },
      },
      orderBy: { title: "asc" },
    });

    // Parse JSON strings for client convenience
    const formattedServices = services.map((s) => ({
      ...s,
      requiredDocsList: JSON.parse(s.requiredDocsList || "[]"),
      formSchema: JSON.parse(s.formSchema || "[]"),
    }));

    return NextResponse.json({
      categories,
      services: formattedServices,
    });
  } catch (error) {
    console.error("Error fetching services:", error);
    return NextResponse.json({ error: "Failed to fetch services" }, { status: 500 });
  }
}
