import { Resend } from "resend";
import { q } from "./db";
import { getSettings } from "./settings";

export type SendArgs = {
  to: string | string[];
  subject: string;
  text: string;
  kind: string;
  invitationId?: string | null;
  batchId?: string | null;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let lastSend = 0;

/** Sends one email through Resend and records it. Never throws: failures are stored in `delivery`. */
export async function sendMail(a: SendArgs): Promise<{ ok: boolean; error?: string }> {
  const s = await getSettings();
  const toList = Array.isArray(a.to) ? a.to : [a.to];
  const actualTo = s.redirect_to ? [s.redirect_to] : toList;
  const text = s.redirect_to
    ? `[DEMO MODE - intended recipient: ${toList.join(", ")}]\n\n${a.text}`
    : a.text;
  const from = `${s.from_name} <${s.from_address}>`;

  let delivery = "sent";
  let providerId: string | null = null;
  let error: string | undefined;

  // Resend free tier allows ~2 requests/second.
  const wait = 600 - (Date.now() - lastSend);
  if (wait > 0) await sleep(wait);
  lastSend = Date.now();

  try {
    if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not configured");
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data, error: err } = await resend.emails.send({
      from,
      to: actualTo,
      subject: a.subject,
      text,
      ...(s.reply_to ? { replyTo: s.reply_to } : {}),
    });
    if (err) throw new Error(err.message);
    providerId = data?.id ?? null;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    delivery = `failed: ${error}`.slice(0, 300);
  }

  await q(
    `insert into messages(invitation_id,batch_id,direction,kind,to_email,from_email,subject,body,provider_id,delivery)
     values ($1,$2,'out',$3,$4,$5,$6,$7,$8,$9)`,
    [a.invitationId ?? null, a.batchId ?? null, a.kind, toList.join(", "), s.from_address, a.subject, a.text, providerId, delivery],
  );
  return error ? { ok: false, error } : { ok: true };
}
