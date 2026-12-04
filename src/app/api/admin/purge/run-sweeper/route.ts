import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { purgeExpiredOutputCertificates, runOrphanedUploadSweeper } from "@/lib/purgeEngine";

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can manually trigger sweeper" }, { status: 403 });
    }

    const [expiredCerts, orphanedDocs] = await Promise.all([
      purgeExpiredOutputCertificates(),
      runOrphanedUploadSweeper(24),
    ]);

    return NextResponse.json({
      success: true,
      summary: {
        expiredCertificatesPurged: expiredCerts.purgedCount,
        orphanedUploadsPurged: orphanedDocs.purgedCount,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: "Sweeper run failed: " + error.message }, { status: 500 });
  }
}
