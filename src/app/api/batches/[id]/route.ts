import { NextResponse } from "next/server";
import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const [batch] = await q("select * from batches where id=$1", [id]);
  if (!batch) return NextResponse.json({ error: "not found" }, { status: 404 });
  const invitations = await q("select * from invitations where batch_id=$1 order by invite_id", [id]);
  const messages = await q("select * from messages where batch_id=$1 order by created_at", [id]);
  return NextResponse.json({ batch, invitations, messages });
}
