import { NextRequest, NextResponse } from "next/server";
import { startBatch } from "@/lib/engine";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    let buf: Buffer | null = null;
    let filename = "upload.xlsx";
    const ct = req.headers.get("content-type") || "";
    if (ct.includes("multipart/form-data")) {
      const form = await req.formData();
      const f = (form.get("file") ?? [...form.values()].find((v) => typeof v !== "string")) as File | null;
      if (f && typeof f !== "string") {
        buf = Buffer.from(await f.arrayBuffer());
        filename = f.name || filename;
      }
    } else if (ct.includes("application/json")) {
      const j = await req.json();
      const b64 = j.file_base64 || j.file;
      if (typeof b64 === "string") buf = Buffer.from(b64, "base64");
      if (j.filename) filename = String(j.filename);
    } else {
      const ab = await req.arrayBuffer();
      if (ab.byteLength) buf = Buffer.from(ab);
    }
    if (!buf || buf.length === 0) {
      return NextResponse.json(
        { ok: false, errors: ["No file received. Send the Excel workbook as multipart field 'file'."] },
        { status: 400 },
      );
    }
    const result = await startBatch(buf, filename);
    return NextResponse.json(result, { status: result.ok ? 201 : 422 });
  } catch (e) {
    return NextResponse.json({ ok: false, errors: [e instanceof Error ? e.message : "Unexpected error"] }, { status: 500 });
  }
}
