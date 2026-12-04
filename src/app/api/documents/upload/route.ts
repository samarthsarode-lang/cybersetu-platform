import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { storeEncryptedFile } from "@/lib/storage";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const category = (formData.get("category") as string) || "CUSTOMER_INPUT";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
      return NextResponse.json(
        { error: "Invalid file type. Only PDF, JPG, and PNG documents are accepted." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds the 15MB limit. Please compress your document." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Encrypt and store in local private vault
    const stored = await storeEncryptedFile(buffer, file.name, file.type);

    return NextResponse.json({
      success: true,
      document: {
        fileName: stored.fileName,
        fileSize: stored.fileSize,
        mimeType: stored.mimeType,
        s3Key: stored.s3Key,
        sha256Hash: stored.sha256Hash,
        category,
      },
    });
  } catch (error: any) {
    console.error("Document upload failed:", error);
    return NextResponse.json(
      { error: "Document upload failed. Please try again." },
      { status: 500 }
    );
  }
}
