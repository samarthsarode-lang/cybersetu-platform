import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";

// Local storage vault directory (uses writable /tmp on Vercel serverless)
const VAULT_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "cybersetu_vault")
  : path.join(process.cwd(), "vault_storage");

function ensureVaultDir() {
  if (!fs.existsSync(VAULT_DIR)) {
    fs.mkdirSync(VAULT_DIR, { recursive: true });
  }
}

// Master encryption key (derived from JWT_SECRET or specific storage key)
const STORAGE_KEY = crypto
  .createHash("sha256")
  .update(process.env.JWT_SECRET || "cybersetu_vault_master_key_default_32")
  .digest();

const ALGORITHM = "aes-256-gcm";

export interface StoredFileMetadata {
  s3Key: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  sha256Hash: string;
}

/**
 * Stores a file encrypted at rest with AES-256-GCM.
 * Computes tamper-proof SHA-256 checksum of original content.
 */
export async function storeEncryptedFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<StoredFileMetadata> {
  ensureVaultDir();
  // 1. Calculate SHA-256 of original content
  const sha256Hash = crypto.createHash("sha256").update(buffer).digest("hex");

  // 2. Generate unique storage key
  const fileExt = path.extname(originalName) || "";
  const s3Key = `${Date.now()}-${crypto.randomBytes(12).toString("hex")}${fileExt}`;
  const filePath = path.join(VAULT_DIR, s3Key);

  // 3. Encrypt buffer using AES-256-GCM
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, STORAGE_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // File structure on disk: [12 bytes IV] + [16 bytes AuthTag] + [Encrypted Content]
  const payload = Buffer.concat([iv, authTag, encrypted]);
  await fs.promises.writeFile(filePath, payload);

  return {
    s3Key,
    fileName: originalName.replace(/[^a-zA-Z0-9._-]/g, "_"),
    fileSize: buffer.length,
    mimeType,
    sha256Hash,
  };
}

/**
 * Decrypts and reads file from vault storage into memory.
 */
export async function readDecryptedFile(s3Key: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const filePath = path.join(VAULT_DIR, s3Key);
  if (!fs.existsSync(filePath)) {
    throw new Error("File not found in vault");
  }

  const rawData = await fs.promises.readFile(filePath);

  // Extract IV (12 bytes), AuthTag (16 bytes), and ciphertext
  const iv = rawData.subarray(0, 12);
  const authTag = rawData.subarray(12, 28);
  const ciphertext = rawData.subarray(28);

  const decipher = crypto.createDecipheriv(ALGORITHM, STORAGE_KEY, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

  // Determine mime type from extension
  const ext = path.extname(s3Key).toLowerCase();
  let mimeType = "application/octet-stream";
  if (ext === ".pdf") mimeType = "application/pdf";
  else if (ext === ".jpg" || ext === ".jpeg") mimeType = "image/jpeg";
  else if (ext === ".png") mimeType = "image/png";

  return { buffer: decrypted, mimeType };
}

/**
 * Permanently deletes file and verifies its physical deletion from disk.
 */
export async function deleteEncryptedFile(s3Key: string): Promise<boolean> {
  const filePath = path.join(VAULT_DIR, s3Key);
  if (fs.existsSync(filePath)) {
    await fs.promises.unlink(filePath);
  }

  // Verification check: ensure file no longer exists
  const stillExists = fs.existsSync(filePath);
  if (stillExists) {
    throw new Error(`CRITICAL: File ${s3Key} failed to delete from disk!`);
  }
  return true;
}
