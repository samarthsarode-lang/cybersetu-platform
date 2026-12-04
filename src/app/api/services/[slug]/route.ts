import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const service = await prisma.serviceItem.findUnique({
      where: { slug: params.slug },
      include: {
        category: true,
      },
    });

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...service,
      requiredDocsList: JSON.parse(service.requiredDocsList || "[]"),
      formSchema: JSON.parse(service.formSchema || "[]"),
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch service detail" }, { status: 500 });
  }
}
