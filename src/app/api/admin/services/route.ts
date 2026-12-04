import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const services = await prisma.serviceItem.findMany({
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  const categories = await prisma.serviceCategory.findMany({
    orderBy: { displayOrder: "asc" },
  });

  return NextResponse.json({
    services: services.map((s) => ({
      ...s,
      requiredDocsList: JSON.parse(s.requiredDocsList || "[]"),
      formSchema: JSON.parse(s.formSchema || "[]"),
    })),
    categories,
  });
}

export async function POST(request: Request) {
  const session = await getCurrentUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const data = await request.json();
    const {
      title,
      slug,
      categoryId,
      serviceType,
      description,
      officialFee,
      cafeCharge,
      estimatedDays,
      requiredDocsList,
      formSchema,
      instructions,
    } = data;

    if (!title || !slug || !categoryId) {
      return NextResponse.json(
        { error: "Title, slug, and category are required" },
        { status: 400 }
      );
    }

    const newService = await prisma.serviceItem.create({
      data: {
        title,
        slug: slug.toLowerCase().replace(/\s+/g, "-"),
        categoryId,
        serviceType: serviceType || "GOVERNMENT_SERVICE",
        description: description || "",
        officialFee: parseFloat(officialFee) || 0.0,
        cafeCharge: parseFloat(cafeCharge) || 50.0,
        estimatedDays: parseInt(estimatedDays, 10) || 3,
        requiredDocsList: JSON.stringify(requiredDocsList || []),
        formSchema: JSON.stringify(formSchema || []),
        instructions: instructions || null,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, service: newService });
  } catch (error: any) {
    console.error("Error creating service:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create service" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const session = await getCurrentUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const data = await request.json();
    const { id, ...updates } = data;

    if (!id) {
      return NextResponse.json({ error: "Service ID is required" }, { status: 400 });
    }

    const payload: any = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.officialFee !== undefined) payload.officialFee = parseFloat(updates.officialFee);
    if (updates.cafeCharge !== undefined) payload.cafeCharge = parseFloat(updates.cafeCharge);
    if (updates.estimatedDays !== undefined) payload.estimatedDays = parseInt(updates.estimatedDays, 10);
    if (updates.isActive !== undefined) payload.isActive = updates.isActive;
    if (updates.instructions !== undefined) payload.instructions = updates.instructions;
    if (updates.requiredDocsList !== undefined)
      payload.requiredDocsList = JSON.stringify(updates.requiredDocsList);
    if (updates.formSchema !== undefined)
      payload.formSchema = JSON.stringify(updates.formSchema);

    const updated = await prisma.serviceItem.update({
      where: { id },
      data: payload,
    });

    return NextResponse.json({ success: true, service: updated });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to update service" }, { status: 500 });
  }
}
