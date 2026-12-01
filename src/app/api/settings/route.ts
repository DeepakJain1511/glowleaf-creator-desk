import { NextRequest, NextResponse } from "next/server";
import { getSettings, saveSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  return NextResponse.json(await getSettings());
}

export async function PUT(req: NextRequest) {
  const j = await req.json().catch(() => ({}));
  for (const k of ["from_address", "reply_to", "redirect_to"]) {
    if (j[k] && !EMAIL.test(String(j[k]))) {
      return NextResponse.json({ error: `${k} is not a valid email address` }, { status: 400 });
    }
  }
  for (const k of ["reminder_after_minutes", "final_after_minutes"]) {
    if (j[k] !== undefined && !(Number(j[k]) >= 1)) {
      return NextResponse.json({ error: `${k} must be at least 1 minute` }, { status: 400 });
    }
  }
  await saveSettings(j);
  return NextResponse.json(await getSettings());
}
