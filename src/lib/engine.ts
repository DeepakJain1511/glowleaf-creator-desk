import { q } from "./db";
import { sendMail } from "./mail";
import { analyzeReply, type Analysis } from "./ai";
import { getSettings } from "./settings";
import { parseWorkbook } from "./parse";
import * as T from "./templates";

export type State =
  | "INVITED" | "COUNTERED" | "CLARIFYING"
  | "CONFIRMED" | "DECLINED" | "NO_RESPONSE" | "ESCALATED";
const TERMINAL: State[] = ["CONFIRMED", "DECLINED", "NO_RESPONSE", "ESCALATED"];
const isTerminal = (s: string) => TERMINAL.includes(s as State);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

function asInv(r: Row): T.Inv {
  return {
    invite_id: r.invite_id, creator_name: r.creator_name, campaign: r.campaign,
    deliverables: r.deliverables, post_deadline: r.post_deadline,
    standard_fee: Number(r.standard_fee), max_fee: Number(r.max_fee),
    creator_email: r.creator_email, manager_email: r.manager_email,
  };
}
const currentOffer = (r: Row) => (r.counter_used ? Number(r.max_fee) : Number(r.standard_fee));

async function setState(id: string, state: State, extra: Row = {}) {
  const cols = Object.keys(extra);
  const sets = ["state=$2", "updated_at=now()", ...cols.map((c, i) => `${c}=$${i + 3}`)];
  await q(`update invitations set ${sets.join(",")} where id=$1`, [id, state, ...cols.map((c) => extra[c])]);
}

async function sendToCreator(r: Row, m: { subject: string; text: string }, kind: string) {
  if (r.do_not_contact) return false;
  const res = await sendMail({ to: r.creator_email, subject: m.subject, text: m.text, kind, invitationId: r.id, batchId: r.batch_id });
  // Always start the follow-up clock, even if the provider rejected the address, so the
  // invitation still reaches a final state and is never left "being chased" forever.
  await q(
    "update invitations set last_outbound_at=now(), updated_at=now(), note=case when $2::text <> '' then $2 else note end where id=$1",
    [r.id, res.ok ? "" : `Email could not be delivered: ${res.error}`.slice(0, 300)],
  );
  return res.ok;
}

async function escalate(r: Row, reason: string, creatorMessage: string) {
  const e = T.escalation(asInv(r), reason, creatorMessage);
  await sendMail({ to: r.manager_email, subject: e.subject, text: e.text, kind: "escalation", invitationId: r.id, batchId: r.batch_id });
}

/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */

export async function startBatch(buf: Buffer, filename: string) {
  const parsed = parseWorkbook(buf);
  if (!parsed.ok) {
    const [b] = await q<Row>(
      "insert into batches(filename,manager_email,status,validation_errors) values ($1,$2,'rejected',$3) returning id",
      [filename, parsed.managerEmails.join(", ") || null, JSON.stringify(parsed.errors)],
    );
    // Tell the manager (if we know who she is). Nothing is ever sent to creators.
    if (parsed.managerEmails.length) {
      const m = T.rejected(parsed.errors);
      await sendMail({ to: parsed.managerEmails, subject: m.subject, text: m.text, kind: "rejection", batchId: b.id });
    }
    return { ok: false as const, batchId: b.id as string, errors: parsed.errors, managerNotified: parsed.managerEmails };
  }

  const s = await getSettings();
  const managers = [...new Set(parsed.invitations.map((i) => i.manager_email))];
  const [b] = await q<Row>(
    "insert into batches(filename,manager_email,status) values ($1,$2,'running') returning id",
    [filename, managers.join(", ")],
  );
  const creators = new Map(parsed.creators.map((c) => [c.creator_id, c]));
  const created: Row[] = [];
  for (const inv of parsed.invitations) {
    const c = creators.get(inv.creator_id)!;
    const [row] = await q<Row>(
      `insert into invitations(batch_id,invite_id,creator_id,creator_name,creator_email,standard_fee,max_fee,campaign,deliverables,post_deadline,manager_email)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`,
      [b.id, inv.invite_id, inv.creator_id, c.name, c.email, c.standard_fee, c.max_fee, inv.campaign, inv.deliverables, inv.post_deadline, inv.manager_email],
    );
    created.push(row);
  }
  void s;
  for (const row of created) await sendToCreator(row, T.invite(asInv(row)), "invite");
  return { ok: true as const, batchId: b.id as string, invitations: created.length };
}

/* ------------------------------------------------------------------ */
/* Replies                                                             */
/* ------------------------------------------------------------------ */

export function extractInviteId(subject: string): string | null {
  const m = subject.match(/INV-[A-Za-z0-9_-]+/i);
  return m ? m[0].toUpperCase() : null;
}

function cleanBody(body: string): string {
  // Drop quoted history so we classify only the creator's new words.
  const lines = body.replace(/\r/g, "").split("\n");
  const out: string[] = [];
  for (const ln of lines) {
    if (/^\s*>/.test(ln)) continue;
    if (/^\s*on .+wrote:\s*$/i.test(ln) || /^-{2,}\s*original message/i.test(ln) || /^from:\s/i.test(ln)) break;
    out.push(ln);
  }
  return out.join("\n").trim() || body.trim();
}

export async function findInvitation(opts: { fromEmail?: string; subject?: string; inviteId?: string }) {
  const inviteId = (opts.inviteId || extractInviteId(opts.subject || "") || "").toUpperCase();
  const from = (opts.fromEmail || "").toLowerCase().replace(/^.*<([^>]+)>.*$/, "$1").trim();
  const rows = await q<Row>(
    `select i.* from invitations i join batches b on b.id=i.batch_id
     where ($1 = '' or upper(i.invite_id)=$1) and ($2 = '' or lower(i.creator_email)=$2)
     order by b.created_at desc limit 1`,
    [inviteId, from],
  );
  return rows[0] ?? null;
}

export async function handleReply(opts: { fromEmail?: string; subject?: string; body: string; inviteId?: string }) {
  const r = await findInvitation(opts);
  if (!r) return { matched: false as const, action: "ignored: no matching invitation" };
  const body = cleanBody(opts.body || "");

  await q(
    `insert into messages(invitation_id,batch_id,direction,kind,to_email,from_email,subject,body)
     values ($1,$2,'in','reply',$3,$4,$5,$6)`,
    [r.id, r.batch_id, null, r.creator_email, opts.subject || `[${r.invite_id}]`, opts.body],
  );

  const offer = currentOffer(r);
  const a: Analysis = await analyzeReply({
    body, offer, standard: Number(r.standard_fee), max: Number(r.max_fee), deliverables: r.deliverables,
  });
  await q("update messages set analysis=$1 where id=(select id from messages where invitation_id=$2 and direction='in' order by created_at desc limit 1)", [JSON.stringify(a), r.id]);

  // Opt-out is honoured at any time, even after a final decision.
  if (a.intent === "opt_out") {
    await q("update invitations set do_not_contact=true where id=$1", [r.id]);
    if (!isTerminal(r.state)) {
      await setState(r.id, "DECLINED", { note: "Creator asked not to be emailed again." });
    }
    await checkComplete(r.batch_id);
    return { matched: true as const, action: "opt_out: no further emails will be sent", analysis: a, state: "DECLINED" };
  }

  if (isTerminal(r.state)) {
    return { matched: true as const, action: `ignored: invitation already ${r.state}`, analysis: a, state: r.state };
  }
  const fresh = { ...r, do_not_contact: false };

  // Requests the brief does not cover are the manager's call: neither agree nor refuse.
  const special = a.special_requests.filter((s) => s === "exclusivity" || s === "ad_usage" || s === "other");
  if (special.length) {
    const label = special.map((s) => (s === "ad_usage" ? "reuse of their content in ads" : s === "exclusivity" ? "exclusivity" : "a request outside the brief")).join(" and ");
    const reason = `The creator asked for ${label}, which the brief does not cover. ${a.summary}`;
    await setState(r.id, "ESCALATED", { escalation_reason: reason });
    await escalate(fresh, reason, body);
    await sendToCreator(fresh, T.holding(asInv(r)), "holding");
    await checkComplete(r.batch_id);
    return { matched: true as const, action: "escalated to manager", analysis: a, state: "ESCALATED" };
  }

  const std = Number(r.standard_fee), max = Number(r.max_fee);

  const confirm = async (fee: number) => {
    await setState(r.id, "CONFIRMED", { agreed_fee: fee });
    await sendToCreator(fresh, T.confirmed(asInv(r), fee), "confirmation");
    await checkComplete(r.batch_id);
    return { matched: true as const, action: `confirmed at ${fee}`, analysis: a, state: "CONFIRMED" };
  };
  const decline = async (note: string, mail?: { subject: string; text: string }) => {
    await setState(r.id, "DECLINED", { note });
    if (mail) await sendToCreator(fresh, mail, "decline");
    await checkComplete(r.batch_id);
    return { matched: true as const, action: note, analysis: a, state: "DECLINED" };
  };

  if (a.intent === "accept") {
    // A deal needs a specific fee. Use the fee they named (if within the cap) or the offer on the table.
    if (a.amount !== null && a.amount > max) return askAboveMax(a.amount);
    const fee = a.amount !== null && a.amount > 0 ? a.amount : offer;
    return confirm(fee);
  }
  if (a.intent === "decline") return decline("Creator declined.", T.declineAck(asInv(r)));
  if (a.intent === "negotiate" && a.amount !== null && a.amount > 0) {
    if (a.amount <= max) return confirm(a.amount);
    return askAboveMax(a.amount);
  }
  if (a.intent === "negotiate") {
    // wants more but gave no number: treat as unclear so we ask once
    return unclear();
  }
  return unclear();

  async function askAboveMax(amount: number) {
    void amount;
    if (!r.counter_used) {
      await q("update invitations set counter_used=true where id=$1", [r.id]);
      await setState(r.id, "COUNTERED");
      await sendToCreator(fresh, T.counter(asInv(r), max), "counter");
      return { matched: true as const, action: `countered at maximum ${max}`, analysis: a, state: "COUNTERED" };
    }
    return decline("Creator wanted more than the approved maximum.", T.politeNo(asInv(r)));
  }
  async function unclear() {
    if (!r.clarify_used) {
      await q("update invitations set clarify_used=true where id=$1", [r.id]);
      await setState(r.id, "CLARIFYING");
      await sendToCreator(fresh, T.clarify(asInv(r), offer), "clarify");
      return { matched: true as const, action: "asked for clarification", analysis: a, state: "CLARIFYING" };
    }
    return decline("Reply still unclear after clarification; treated as a no.", T.closeUnclear(asInv(r)));
  }
}

/* ------------------------------------------------------------------ */
/* Timers + completion                                                 */
/* ------------------------------------------------------------------ */

export async function tick() {
  const s = await getSettings();
  const rows = await q<Row>(
    `select i.*, extract(epoch from (now() - coalesce(i.last_outbound_at, i.created_at)))/60 as mins
     from invitations i join batches b on b.id=i.batch_id
     where b.status='running' and i.state in ('INVITED','COUNTERED','CLARIFYING')`,
  );
  let reminders = 0, noResponse = 0, retried = 0;
  const batches = new Set<string>();
  for (const r of rows) {
    batches.add(r.batch_id);
    if (!r.last_outbound_at) {
      // initial invite never went out (e.g. provider error): retry
      if (await sendToCreator(r, T.invite(asInv(r)), "invite")) retried++;
      continue;
    }
    const mins = Number(r.mins);
    if (!r.reminder_sent && mins >= s.reminder_after_minutes) {
      if (!r.do_not_contact) {
        await q("update invitations set reminder_sent=true where id=$1", [r.id]);
        await sendToCreator(r, T.reminder(asInv(r), currentOffer(r)), "reminder");
        reminders++;
      }
    } else if (r.reminder_sent && mins >= s.final_after_minutes) {
      await setState(r.id, "NO_RESPONSE", { note: "No reply after one reminder." });
      noResponse++;
    }
  }
  // also retry any summary that failed to send, and re-check completion
  const open = await q<Row>("select id from batches where status='running'");
  open.forEach((b) => batches.add(b.id));
  for (const id of batches) await checkComplete(id);
  return { checked: rows.length, reminders, noResponse, retried };
}

export async function checkComplete(batchId: string) {
  const rows = await q<Row>("select * from invitations where batch_id=$1 order by invite_id", [batchId]);
  if (!rows.length || !rows.every((r) => isTerminal(r.state))) return false;
  const claimed = await q(
    "update batches set summary_sent_at=now(), status='completed' where id=$1 and summary_sent_at is null returning id",
    [batchId],
  );
  if (!claimed.length) return false;
  const lines = rows.map((r) => `${r.invite_id} | ${r.state} | ${r.state === "CONFIRMED" ? Number(r.agreed_fee) : "-"}`);
  const [b] = await q<Row>("select manager_email from batches where id=$1", [batchId]);
  const to = String(b.manager_email).split(",").map((x) => x.trim()).filter(Boolean);
  const m = T.summary(lines);
  const res = await sendMail({ to, subject: m.subject, text: m.text, kind: "summary", batchId });
  if (!res.ok) {
    // Retry transient failures on later ticks, but give up after 3 attempts so a permanently
    // bad address cannot loop forever. The failure stays visible in the manager inbox panel.
    const [{ n }] = await q<{ n: number }>("select count(*)::int as n from messages where batch_id=$1 and kind='summary'", [batchId]);
    if (n < 3) await q("update batches set summary_sent_at=null, status='running' where id=$1", [batchId]);
  }
  return res.ok;
}
