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
      const since = new Date(Date.now() - 3 * 24 * 3600 * 1000);
      const uids = (await client.search({ seen: false, subject: "INV-", since }, { uid: true })) || [];
      for (const uid of uids) {
        checked++;
        const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
        if (!msg || !msg.source) continue;
        const mail = await simpleParser(msg.source);
        const from = mail.from?.value?.[0]?.address?.toLowerCase() ?? "";
        const subject = mail.subject ?? "";
        // our own outgoing copies and manager-facing mails: just mark read
        if (from === me || /^escalation/i.test(subject) || /creator outreach summary/i.test(subject)) {
          await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true });
          continue;
        }
        const body = (mail.text || "").trim();
        if (!from || !body) continue;
        const r = await handleReply({ fromEmail: from, subject, body });
        // Only touch mail that really belongs to an invitation; leave everything else unread.
        if (r.matched) {
          processed++;
          await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true });
        }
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
