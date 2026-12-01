import { NextRequest, NextResponse } from "next/server";
import { handleReply } from "@/lib/engine";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Inbound creator replies. Accepts:
 *  - generic JSON: { from, subject, text }  (also: body/plain/html fields)
 *  - Resend inbound webhook: { type: "email.received", data: { from, subject, text, ... } }
 */
export async function POST(req: NextRequest) {
  const secret = process.env.INBOUND_SECRET;
  if (secret && req.headers.get("x-inbound-secret") !== secret && req.nextUrl.searchParams.get("secret") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let j: Record<string, unknown> = {};
  try {
    j = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }
  const d = (j.data && typeof j.data === "object" ? j.data : j) as Record<string, unknown>;
  const from = String(d.from ?? d.sender ?? d.from_email ?? "");
  const subject = String(d.subject ?? "");
  let body = String(d.text ?? d.body ?? d.plain ?? d.content ?? "");
  if (!body && typeof d.html === "string") body = d.html.replace(/<[^>]+>/g, " ");
  if (!body.trim()) {
    return NextResponse.json({ ok: false, error: "empty body (inbound provider sent no text)" }, { status: 422 });
  }
  const result = await handleReply({ fromEmail: from, subject, body, inviteId: d.invite_id ? String(d.invite_id) : undefined });
  return NextResponse.json({ ok: true, ...result });
}
