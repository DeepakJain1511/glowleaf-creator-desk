import { NextResponse } from "next/server";
import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await q(
    `select b.*,
       count(i.id)::int as total,
       count(*) filter (where i.state in ('CONFIRMED','DECLINED','NO_RESPONSE','ESCALATED'))::int as resolved,
       count(*) filter (where i.state='CONFIRMED')::int as confirmed,
       coalesce(sum(i.agreed_fee) filter (where i.state='CONFIRMED'),0)::float as committed
     from batches b left join invitations i on i.batch_id=b.id
     group by b.id order by b.created_at desc limit 30`,
  );
  return NextResponse.json({ batches: rows });
}
