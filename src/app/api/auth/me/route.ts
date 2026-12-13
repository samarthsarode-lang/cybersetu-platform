import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    let user = null;
    try {
      user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: {
          id: true,
          phone: true,
          fullName: true,
          email: true,
          role: true,
          language: true,
          createdAt: true,
        },
      });
    } catch {
      user = {
        id: session.userId,
        phone: session.phone || null,
        fullName: session.fullName || null,
        email: session.email || null,
        role: session.role,
        language: "en",
      };
    }

    if (!user) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    return NextResponse.json({
      authenticated: true,
      user,
    });
  } catch (error) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 500 });
  }
}
