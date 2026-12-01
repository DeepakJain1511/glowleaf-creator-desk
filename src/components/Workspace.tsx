"use client";

import { useMemo } from "react";
import { AlertTriangle, Bell, Check, Clock, Inbox, Mail, PiggyBank, Sparkles, UploadCloud } from "lucide-react";
import { type Batch, type Inv, type Msg, COLUMNS, STATE, ago, describe, duration, inr, productFor } from "@/lib/brand";
import { Avatar, FeeRuler, Ring } from "./ui";

/* ------------------------------------------------------------------ campaign switcher */
export function CampaignBar({ batches, activeId, onSelect, onUpload, uploading }: {
  batches: Batch[]; activeId: string | null; onSelect: (id: string) => void; onUpload: () => void; uploading: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Campaigns">
        {batches.map((b) => (
          <button key={b.id} role="tab" aria-selected={activeId === b.id} className="chip flex items-center gap-2" onClick={() => onSelect(b.id)}>
            <span className="max-w-[170px] truncate">{(b.filename || "Upload").replace(/\.xlsx?$/i, "")}</span>
            <span className="rounded-full px-2 py-[1px] text-[10.5px] font-bold"
              style={b.status === "rejected" ? { background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" } : b.status === "completed" ? { background: "var(--mint)", color: "var(--green)" } : { background: "var(--st-wait-bg)", color: "var(--st-wait-fg)" }}>
              {b.status === "rejected" ? "Rejected" : b.status === "completed" ? "Done" : `${b.resolved}/${b.total}`}
            </span>
          </button>
        ))}
      </div>
      <button className="btn btn-primary btn-sm" onClick={onUpload} disabled={uploading}>
        <UploadCloud size={15} /> {uploading ? "Sending…" : "New roster"}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ summary */
export function Summary({ batch, invs }: { batch: Batch; invs: Inv[] }) {
  const product = productFor(invs[0]?.campaign ?? "");
  const total = invs.length;
  const live = invs.filter((i) => ["INVITED", "COUNTERED", "CLARIFYING"].includes(i.state)).length;
  const resolved = total - live;
  const count = (s: string) => invs.filter((i) => i.state === s).length;
  const confirmed = invs.filter((i) => i.state === "CONFIRMED");
  const committed = confirmed.reduce((a, i) => a + Number(i.agreed_fee), 0);
  const saved = confirmed.reduce((a, i) => a + (Number(i.max_fee) - Number(i.agreed_fee)), 0);
  const end = batch.summary_sent_at ? new Date(batch.summary_sent_at).getTime() : Date.now();
  const took = duration(end - new Date(batch.created_at).getTime());
  const done = batch.status === "completed";

  const tile = (icon: React.ReactNode, label: string, value: React.ReactNode, tint: string) => (
    <div className="rounded-2xl p-4" style={{ background: tint }}>
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.14em] muted">{icon}{label}</div>
      <div className="serif mt-1.5 text-[28px] leading-none">{value}</div>
    </div>
  );

  return (
    <section className="gl-card rise overflow-hidden" aria-label="Campaign summary">
      <div className="grid gap-0 lg:grid-cols-[250px_1fr]">
        <div className="relative min-h-[200px] lg:min-h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.img} alt={product.name} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 p-4 text-white" style={{ background: "linear-gradient(transparent, rgba(23,33,28,.78))" }}>
            <div className="text-[10.5px] font-bold uppercase tracking-[.2em] opacity-80">Campaign product</div>
            <div className="serif text-[19px] leading-tight" style={{ color: "#fff" }}>{product.name}</div>
          </div>
        </div>
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="eyebrow" style={{ fontSize: 11, padding: "6px 12px" }}>Campaign</span>
              <h2 className="serif mt-3 text-[32px] leading-tight sm:text-[38px]">{invs[0]?.campaign ?? "Campaign"}</h2>
              <div className="muted mt-1 text-[14px]">
                {total} creators · uploaded {ago(batch.created_at)} · manager {String(batch.manager_email).split(",")[0]}
              </div>
            </div>
            {done ? (
              <span className="pill" style={{ background: "var(--mint)", color: "var(--green)" }}><Check size={14} /> Summary emailed</span>
            ) : (
              <span className="pill" style={{ background: "var(--st-wait-bg)", color: "var(--st-wait-fg)" }}><span className="dot-live" /> {live} still being chased</span>
            )}
          </div>

          <div className="mt-6 grid items-center gap-6 sm:grid-cols-[116px_1fr]">
            <Ring value={resolved} total={total} />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {tile(<Check size={13} />, "Confirmed", count("CONFIRMED"), "var(--mint)")}
              {tile(<Bell size={13} />, "Needs you", count("ESCALATED"), "var(--st-esc-bg)")}
              {tile(<Clock size={13} />, done ? "Closed in" : "So far", <span className="text-[22px]">{took}</span>, "var(--cream)")}
              {tile(<PiggyBank size={13} />, "Under max", <span className="text-[22px]">{inr(saved)}</span>, "#f4f6f2")}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-baseline gap-x-6 gap-y-1 border-t pt-4 text-[14px]">
            <span><span className="muted">Committed </span><b className="serif text-[20px]">{inr(committed)}</b></span>
            <span className="muted">{count("DECLINED")} declined · {count("NO_RESPONSE")} no response · before this, closing took about 9 days</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ kanban */
function InvCard({ inv, onOpen }: { inv: Inv; onOpen: () => void }) {
  const std = Number(inv.standard_fee), max = Number(inv.max_fee);
  const offer = inv.state === "CONFIRMED" ? Number(inv.agreed_fee) : inv.counter_used ? max : std;
  return (
    <button className="card-btn rise" onClick={onOpen} aria-label={`Open ${inv.creator_name}, ${STATE[inv.state]?.label}`}>
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatar name={inv.creator_name} state={inv.state} size={36} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14.5px] font-semibold">{inv.creator_name}</div>
          <div className="muted font-mono text-[11px]">{inv.invite_id}</div>
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="serif text-[21px] leading-none" style={{ color: inv.state === "CONFIRMED" ? "var(--green)" : "var(--ink)" }}>{inr(offer)}</span>
        <span className="muted text-[10.5px] font-bold uppercase tracking-wider">{inv.state === "CONFIRMED" ? "agreed" : "offer"}</span>
      </div>
      <div className="mt-2.5"><FeeRuler std={std} max={max} value={offer} compact /></div>
      <div className="mt-2.5 flex items-center justify-between gap-2 text-[12px]">
        <span className="muted truncate">{inv.do_not_contact ? "Do not contact" : inv.reminder_sent && STATE[inv.state]?.live ? "Reminder sent" : STATE[inv.state]?.hint}</span>
        {inv.note && /could not be delivered/i.test(inv.note) && <span title={inv.note} style={{ color: "var(--st-esc-fg)" }}><AlertTriangle size={13} /></span>}
      </div>
    </button>
  );
}

export function Board({ invs, onOpen }: { invs: Inv[]; onOpen: (i: Inv) => void }) {
  return (
    <section aria-label="Creator board">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h3 className="serif text-[28px]">The board</h3>
          <p className="muted text-[14px]">Every creator, always in exactly one place. Click a card for the conversation.</p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {COLUMNS.map((col) => {
          const items = invs.filter((i) => col.states.includes(i.state));
          const st = STATE[col.states[0]];
          return (
            <div key={col.key} className="col min-w-0">
              <div className="mb-3 flex items-center justify-between px-1">
                <div>
                  <div className="text-[13.5px] font-bold" style={{ color: st.fg }}>{col.title}</div>
                  <div className="muted text-[11.5px]">{col.sub}</div>
                </div>
                <span className="pill" style={{ background: st.bg, color: st.fg }}>{items.length}</span>
              </div>
              <div className="grid gap-3">
                {items.map((i) => <InvCard key={i.id} inv={i} onOpen={() => onOpen(i)} />)}
                {items.length === 0 && <div className="muted rounded-2xl border border-dashed px-3 py-6 text-center text-[12.5px]">Nobody here</div>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ feed + manager inbox */
export function Feed({ messages, invs }: { messages: Msg[]; invs: Inv[] }) {
  const names = useMemo(() => new Map(invs.map((i) => [i.id, i.creator_name])), [invs]);
  const rows = [...messages].reverse().slice(0, 9);
  return (
    <div className="gl-card p-6">
      <div className="mb-4 flex items-center gap-2"><Sparkles size={17} style={{ color: "var(--green)" }} /><h3 className="serif text-[22px]">Live activity</h3></div>
      {rows.length === 0 ? <div className="muted text-sm">Nothing yet.</div> : (
        <ol className="relative space-y-3.5 border-l pl-5" style={{ borderColor: "var(--mint-deep)" }}>
          {rows.map((m) => (
            <li key={m.id} className="relative text-[14px] leading-snug">
              <span className="absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white" style={{ background: m.direction === "in" ? "var(--rose)" : "var(--green-bright)" }} />
              {describe(m, (id) => names.get(id) ?? "creator")}
              <div className="muted mt-0.5 text-[11.5px]">{ago(m.created_at)}{m.delivery && m.delivery !== "sent" && <span style={{ color: "var(--st-esc-fg)" }}> · not delivered</span>}</div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function ManagerInbox({ messages }: { messages: Msg[] }) {
  const rows = messages.filter((m) => ["escalation", "summary", "rejection"].includes(m.kind));
  return (
    <div className="gl-card p-6">
      <div className="mb-4 flex items-center gap-2"><Inbox size={17} style={{ color: "var(--green)" }} /><h3 className="serif text-[22px]">Manager&rsquo;s inbox</h3></div>
      {rows.length === 0 ? (
        <div className="muted rounded-2xl border border-dashed p-6 text-center text-[13.5px]">Escalations and the final summary will land here.</div>
      ) : (
        <ul className="space-y-3">
          {rows.map((m) => (
            <li key={m.id} className="rounded-2xl p-4" style={{ background: m.kind === "escalation" ? "var(--st-esc-bg)" : "var(--mint)" }}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-[14px] font-semibold"><Mail size={14} />{m.subject}</div>
                <span className="muted shrink-0 text-[11.5px]">{ago(m.created_at)}</span>
              </div>
              <div className="muted mt-0.5 text-[12px]">to {m.to_email}{m.delivery !== "sent" && <span style={{ color: "var(--st-esc-fg)" }}> · not delivered</span>}</div>
              {m.kind === "summary" && <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-white/80 p-3 font-mono text-[13px] leading-relaxed">{m.body}</pre>}
              {m.kind === "escalation" && <p className="mt-2 line-clamp-3 whitespace-pre-line text-[13px] leading-relaxed">{String(m.body).split("Why this needs you:")[1]?.split("The system has NOT")[0]?.trim()}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function RejectedView({ batch, messages }: { batch: Batch; messages: Msg[] }) {
  const errs: string[] = batch.validation_errors ?? [];
  return (
    <section className="gl-card rise p-8">
      <span className="pill" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}><AlertTriangle size={14} /> Nothing was sent</span>
      <h2 className="serif mt-4 text-[34px] leading-tight">This file needs a fix <em>before we begin.</em></h2>
      <p className="muted mt-2 max-w-xl text-[15px]">No creator has been emailed. Here is exactly what to correct, then upload again.</p>
      <ul className="mt-6 grid gap-2.5">
        {errs.map((e, i) => (
          <li key={i} className="flex items-start gap-3 rounded-2xl px-4 py-3 text-[14.5px]" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}>
            <span className="font-mono text-[12px] font-bold">{String(i + 1).padStart(2, "0")}</span>{e}
          </li>
        ))}
      </ul>
      <p className="muted mt-6 text-[13.5px]">
        {messages.length ? `The manager (${batch.manager_email}) was emailed this same list.` : "No manager email could be read from the file, so no email was sent."}
      </p>
    </section>
  );
}
