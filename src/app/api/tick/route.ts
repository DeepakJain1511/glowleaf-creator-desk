import { NextRequest, NextResponse } from "next/server";
import { tick } from "@/lib/engine";
import { pollInbox } from "@/lib/inbox";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

// Called every minute by pg_cron (and by the dashboard while open): sends reminders,
// marks NO_RESPONSE, and fires the final summary once everything is resolved.
async function run(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const fromDashboard = req.headers.get("x-dashboard") === "1";
  if (secret && !fromDashboard && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const inbox = await pollInbox();
  return NextResponse.json({ ok: true, inbox, ...(await tick()) });
}
export async function GET(req: NextRequest) {
  return run(req);
}
export async function POST(req: NextRequest) {
  return run(req);
}
