import { NextRequest, NextResponse } from "next/server";
import { handleReply } from "@/lib/engine";
import { q } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const j = await req.json().catch(() => ({}));
  const id = String(j.invitation_id || "");
  const body = String(j.body || "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !body.trim()) {
    return NextResponse.json({ ok: false, error: "invitation_id and body are required" }, { status: 400 });
  }
  const [inv] = await q<{ invite_id: string; creator_email: string }>(
    "select invite_id, creator_email from invitations where id=$1",
    [id],
  );
  if (!inv) return NextResponse.json({ ok: false, error: "invitation not found" }, { status: 404 });
  const result = await handleReply({ fromEmail: inv.creator_email, subject: `Re: [${inv.invite_id}]`, body, inviteId: inv.invite_id });
  return NextResponse.json({ ok: true, ...result });
}
