import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "items");
const MAX_BYTES = 2 * 1024 * 1024;

type Dimensions = { width: number; height: number };

function imageDimensions(bytes: Buffer, extension: "png" | "webp"): Dimensions | null {
  if (extension === "png") {
    if (bytes.length < 24 || bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") return null;
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }

  if (bytes.length < 30 || bytes.subarray(0, 4).toString() !== "RIFF" || bytes.subarray(8, 12).toString() !== "WEBP") {
    return null;
  }
  const format = bytes.subarray(12, 16).toString();
  if (format === "VP8X") {
    return {
      width: (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)) + 1,
      height: (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)) + 1,
    };
  }
  if (format === "VP8 ") {
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (format === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

/** Admin-only artwork upload. PNG/WebP with transparency, validated server-side. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const slot = form?.get("slot") === "cardArt" ? "card-art" : "icon";
  if (!(file instanceof File)) return NextResponse.json({ error: "file is required" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "file exceeds 2 MB" }, { status: 400 });

  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : null;
  if (!extension) return NextResponse.json({ error: "only PNG and WebP are allowed" }, { status: 400 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const dimensions = imageDimensions(bytes, extension);
  if (!dimensions) return NextResponse.json({ error: "invalid or unreadable image" }, { status: 400 });
  if (dimensions.width < 128 || dimensions.height < 128 || dimensions.width > 2048 || dimensions.height > 2048) {
    return NextResponse.json({ error: "image must be between 128px and 2048px" }, { status: 400 });
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${slot}-${Date.now()}-${randomUUID()}.${extension}`;
  await writeFile(path.join(UPLOAD_DIR, filename), bytes);

  return NextResponse.json({
    key: filename,
    url: `/uploads/items/${filename}`,
    ...dimensions,
  });
}
