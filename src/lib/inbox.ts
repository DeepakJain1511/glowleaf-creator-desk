import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { handleReply } from "./engine";
import { gmailConfigured } from "./mail";

/**
 * Reads new creator replies from the Gmail inbox (IMAP) and feeds them to the negotiation engine.
 * Only unread mails whose subject carries an invite ID like [INV-001] are processed, then marked read.
 */
export async function pollInbox(): Promise<{ checked: number; processed: number; error?: string }> {
  if (!gmailConfigured()) return { checked: 0, processed: 0 };
  const me = String(process.env.GMAIL_USER).toLowerCase();
  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: me, pass: String(process.env.GMAIL_APP_PASSWORD).replace(/\s/g, "") },
    logger: false,
  });
  let checked = 0, processed = 0;
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    try {
      const uids = (await client.search({ seen: false, subject: "INV-" }, { uid: true })) || [];
      for (const uid of uids) {
        checked++;
        const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
        if (!msg || !msg.source) continue;
        const mail = await simpleParser(msg.source);
        const from = mail.from?.value?.[0]?.address?.toLowerCase() ?? "";
        const subject = mail.subject ?? "";
        await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true });
        // ignore our own outgoing copies and the manager-facing mails
        if (!from || from === me || /^escalation/i.test(subject) || /creator outreach summary/i.test(subject)) continue;
        const body = (mail.text || "").trim();
        if (!body) continue;
        const r = await handleReply({ fromEmail: from, subject, body });
        if (r.matched) processed++;
      }
    } finally {
      lock.release();
    }
    await client.logout();
    return { checked, processed };
  } catch (e) {
    try { await client.close(); } catch { /* ignore */ }
    return { checked, processed, error: e instanceof Error ? e.message : String(e) };
  }
}
