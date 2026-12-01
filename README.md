# Glowleaf Creator Desk

Automated creator outreach for Glowleaf Skincare. Upload one Excel roster; the system invites every creator by email, negotiates inside each creator's approved fee, follows up once, escalates anything the brief does not cover, and emails the brand manager one summary.

## How it works

1. **Upload** `POST /api/campaigns` (multipart field `file`, or use the dashboard). The workbook is validated first: missing sheet, invitation for an unknown creator, creator without email, invitation without manager email. On any problem **nothing is sent to creators** and the manager is emailed what is wrong.
2. **Outreach**: each creator gets `[INV-001] ...` at their standard fee.
3. **Replies** (`POST /api/inbound`, or the dashboard demo composer) are classified by Gemini (intent, stated amount, special requests). A deterministic policy engine, not the model, decides what happens:
   - yes at the offer, or a stated fee up to the approved max → **CONFIRMED** at that fee
   - ask above max → one counter at the max, then a polite no (**DECLINED**)
   - exclusivity / ad reuse / other asks outside the brief → **ESCALATED** (`ESCALATION [INV-004]` email to the manager; the system neither agrees nor refuses)
   - unclear → one clarification, then treated as a no
   - "stop emailing me" → never emailed again
4. **Timers** (`/api/tick`, run every minute by Supabase pg_cron): one reminder, then **NO_RESPONSE**.
5. **Summary**: once every invitation is resolved, one `Creator outreach summary` email with lines like `INV-001 | CONFIRMED | 12000`.

## Stack

Next.js 15 (App Router) on Vercel, Supabase Postgres, Resend (email), Gemini (classification).

## Configuration

Copy `.env.example` to `.env.local`. The sender address, reply-to, demo redirect and reminder timings are editable in the app under **Email settings**; no redeploy is needed.

Inbound replies: point your email provider's inbound webhook at `POST /api/inbound` with JSON `{ "from", "subject", "text" }`.
