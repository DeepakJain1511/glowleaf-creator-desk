import { NextRequest, NextResponse } from "next/server";
import { parseWorkbook } from "@/lib/parse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dry run of an upload: validates the workbook and returns what would be sent.
 * Has no side effects: nothing is stored and no email is sent.
 */
export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const f = (form.get("file") ?? [...form.values()].find((v) => typeof v !== "string")) as File | null;
    if (!f || typeof f === "string") return NextResponse.json({ ok: false, errors: ["No file received."] }, { status: 400 });
    const r = parseWorkbook(Buffer.from(await f.arrayBuffer()));
    if (!r.ok) return NextResponse.json({ ok: false, errors: r.errors, managerEmails: r.managerEmails }, { status: 422 });

    const byId = new Map(r.creators.map((c) => [c.creator_id, c]));
    const rows = r.invitations.map((i) => {
      const c = byId.get(i.creator_id)!;
      return { invite_id: i.invite_id, name: c.name, email: c.email, niche: c.niche, standard_fee: c.standard_fee, max_fee: c.max_fee };
    });
    const first = r.invitations[0];
    return NextResponse.json({
      ok: true,
      campaign: first.campaign,
      deliverables: first.deliverables,
      post_deadline: first.post_deadline,
      managers: [...new Set(r.invitations.map((i) => i.manager_email))],
      count: rows.length,
      standard_total: rows.reduce((a, x) => a + x.standard_fee, 0),
      max_total: rows.reduce((a, x) => a + x.max_fee, 0),
      creators: rows,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, errors: [e instanceof Error ? e.message : "Unexpected error"] }, { status: 500 });
  }
}
