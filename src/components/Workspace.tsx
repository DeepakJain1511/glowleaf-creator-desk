"use client";

import { useMemo, useState } from "react";
import { Activity, AlertTriangle, Check, Grid3x3, Inbox, LayoutGrid, Mail, Plus, Sparkles } from "lucide-react";
import { type Batch, type Inv, type Msg, COLUMNS, STATE, ago, describe, duration, inr } from "@/lib/brand";
import { Avatar, FeeRuler, Ring, StoryRing } from "./ui";

/* ------------------------------------------------------------------ profile header */
export function Profile({ batch, invs, batches, activeId, onSelect, onCreate }: {
  batch: Batch | null; invs: Inv[]; batches: Batch[]; activeId: string | null; onSelect: (id: string) => void; onCreate: () => void;
}) {
  const total = invs.length;
  const live = invs.filter((i) => ["INVITED", "COUNTERED", "CLARIFYING"].includes(i.state)).length;
  const confirmed = invs.filter((i) => i.state === "CONFIRMED");
  const committed = confirmed.reduce((a, i) => a + Number(i.agreed_fee), 0);
  const saved = confirmed.reduce((a, i) => a + (Number(i.max_fee) - Number(i.agreed_fee)), 0);
  const done = batch?.status === "completed";
  const took = batch ? duration((batch.summary_sent_at ? new Date(batch.summary_sent_at).getTime() : Date.now()) - new Date(batch.created_at).getTime()) : "";

  const stat = (v: React.ReactNode, l: string) => (
    <div className="text-center sm:text-left"><div className="serif text-[22px] leading-none sm:text-[24px]">{v}</div><div className="muted mt-1 text-[12.5px]">{l}</div></div>
  );

  return (
    <section className="gl-card rise p-5 sm:p-8" aria-label="Campaign profile">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-10">
        <div className="mx-auto shrink-0 sm:mx-0">
          <span className="grid h-[104px] w-[104px] place-items-center rounded-full p-[3px]" style={{ background: "linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)" }}>
            <span className="gl-logo grid h-full w-full place-items-center rounded-full border-[4px] border-white bg-white text-[46px]" style={{ background: "var(--mint)" }}>G</span>
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <h2 className="text-[20px] font-semibold">glowleaf.creatordesk</h2>
            <button className="btn btn-primary btn-sm" onClick={onCreate}><Plus size={15} /> New roster</button>
            {done
              ? <span className="pill" style={{ background: "var(--mint)", color: "var(--green)" }}><Check size={13} /> Summary emailed</span>
              : batch && batch.status !== "rejected" && <span className="pill" style={{ background: "var(--st-wait-bg)", color: "var(--st-wait-fg)" }}><span className="dot-live" /> {live} still being chased</span>}
          </div>
          {batch && batch.status !== "rejected" && (
            <>
              <div className="mt-5 grid grid-cols-3 gap-4 sm:max-w-md">
                {stat(total, "creators")}
                {stat(confirmed.length, "confirmed")}
                {stat(inr(committed), "committed")}
              </div>
              <div className="mt-5 text-[14.5px] leading-relaxed">
                <div className="serif text-[24px] leading-tight">{invs[0]?.campaign}</div>
                <div>{invs[0]?.deliverables} · post by {invs[0]?.post_deadline}</div>
                <div className="muted">{done ? "Closed in" : "Running for"} {took} (it used to take about 9 days) · {inr(saved)} under the approved maximums</div>
              </div>
            </>
          )}
        </div>
        {batch && batch.status !== "rejected" && <div className="hidden shrink-0 lg:block"><Ring value={total - live} total={total} /></div>}
      </div>

      {/* campaigns as Highlights */}
      <div className="no-scrollbar mt-7 flex gap-5 overflow-x-auto border-t px-1 pb-1 pt-5" role="tablist" aria-label="Campaigns">
        {batches.map((b) => {
          const sel = activeId === b.id;
          const grad = b.status === "rejected" ? "linear-gradient(45deg,#b85c7e,#6228d7)" : b.status === "completed" ? "linear-gradient(45deg,#2f8a66,#7fd1ac)" : "linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)";
          return (
            <button key={b.id} role="tab" aria-selected={sel} onClick={() => onSelect(b.id)} className="shrink-0 text-center focus-visible:outline-none">
              <span className="grid h-[68px] w-[68px] place-items-center rounded-full p-[3px] transition-transform hover:scale-105" style={{ background: sel ? grad : "var(--line)" }}>
                <span className="grid h-full w-full place-items-center rounded-full border-[3px] border-white text-[13px] font-bold" style={{ background: "var(--mint)", color: "var(--green)" }}>
                  {b.status === "rejected" ? "!" : `${b.resolved}/${b.total}`}
                </span>
              </span>
              <span className="mt-1.5 block w-[78px] truncate text-[12px] font-medium" style={{ opacity: sel ? 1 : 0.7 }}>{(b.filename || "Upload").replace(/\.xlsx?$/i, "")}</span>
            </button>
          );
        })}
        <button onClick={onCreate} className="shrink-0 text-center focus-visible:outline-none" aria-label="New campaign">
          <span className="grid h-[68px] w-[68px] place-items-center rounded-full border-2 border-dashed transition-colors hover:bg-[var(--mint)]" style={{ borderColor: "var(--mint-deep)", color: "var(--green)" }}><Plus size={24} /></span>
          <span className="mt-1.5 block text-[12px] font-medium opacity-70">New</span>
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ creators as stories */
export function StoriesBar({ invs, onOpen }: { invs: Inv[]; onOpen: (i: Inv) => void }) {
  return (
    <section aria-label="Creator stories">
      <div className="muted mb-3 text-[12px] font-bold uppercase tracking-[.18em]">Creators · tap to open the chat</div>
      <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
        {invs.map((i) => (
          <StoryRing key={i.id} name={i.creator_name} state={i.state} size={66} onClick={() => onOpen(i)}
            label={i.creator_name.split(" ")[0]} sub={STATE[i.state]?.label} />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ tabs */
export function DeskTabs({ invs, messages, onOpen }: { invs: Inv[]; messages: Msg[]; onOpen: (i: Inv) => void }) {
  const [tab, setTab] = useState<"board" | "grid" | "activity">("board");
  const tabs = [
    { k: "board" as const, label: "Board", icon: <LayoutGrid size={16} /> },
    { k: "grid" as const, label: "Grid", icon: <Grid3x3 size={16} /> },
    { k: "activity" as const, label: "Activity", icon: <Activity size={16} /> },
  ];
  return (
    <section aria-label="Creator views">
      <div className="flex justify-center gap-10 border-t" role="tablist">
        {tabs.map((t) => (
          <button key={t.k} role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)}
            className="-mt-px flex items-center gap-2 border-t-2 py-3.5 text-[12.5px] font-bold uppercase tracking-[.16em] transition-colors"
            style={{ borderColor: tab === t.k ? "var(--ink)" : "transparent", color: tab === t.k ? "var(--ink)" : "var(--ink-soft)" }}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>
      <div className="pt-5">
        {tab === "board" && <Board invs={invs} onOpen={onOpen} />}
        {tab === "grid" && <GridView invs={invs} onOpen={onOpen} />}
        {tab === "activity" && (
          <div className="grid gap-6 lg:grid-cols-2"><Feed messages={messages} invs={invs} /><ManagerInbox messages={messages} /></div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ board */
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

function Board({ invs, onOpen }: { invs: Inv[]; onOpen: (i: Inv) => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
      {COLUMNS.map((col) => {
        const items = invs.filter((i) => col.states.includes(i.state));
        const st = STATE[col.states[0]];
        return (
          <div key={col.key} className="col min-w-0">
            <div className="mb-3 flex items-center justify-between px-1">
              <div><div className="text-[13.5px] font-bold" style={{ color: st.fg }}>{col.title}</div><div className="muted text-[11.5px]">{col.sub}</div></div>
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
  );
}

/* ------------------------------------------------------------------ profile grid */
const TILE_BG: Record<string, string> = {
  INVITED: "linear-gradient(135deg,#fff4dc,#fdf1ea)", COUNTERED: "linear-gradient(135deg,#fdeadf,#fff4dc)", CLARIFYING: "linear-gradient(135deg,#fdeadf,#fff4dc)",
  CONFIRMED: "linear-gradient(135deg,#d3e9de,#eaf5ef)", ESCALATED: "linear-gradient(135deg,#fbe7ee,#f1e4f7)",
  DECLINED: "linear-gradient(135deg,#eeeeea,#f6f6f3)", NO_RESPONSE: "linear-gradient(135deg,#eef0f3,#f6f7f9)",
};

function GridView({ invs, onOpen }: { invs: Inv[]; onOpen: (i: Inv) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 sm:gap-1.5 lg:grid-cols-4">
      {invs.map((i) => {
        const s = STATE[i.state] ?? STATE.INVITED;
        const offer = i.state === "CONFIRMED" ? Number(i.agreed_fee) : i.counter_used ? Number(i.max_fee) : Number(i.standard_fee);
        return (
          <button key={i.id} onClick={() => onOpen(i)} className="group relative aspect-square overflow-hidden text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--mint-deep)]" style={{ background: TILE_BG[i.state] }} aria-label={`Open ${i.creator_name}`}>
            <span className="absolute left-3 top-3 pill" style={{ background: "rgba(255,255,255,.85)", color: s.fg }}>{s.live && <span className="dot-live" />}{s.label}</span>
            <span className="absolute inset-0 grid place-content-center text-center">
              <span className="serif block text-[clamp(34px,5vw,54px)] leading-none" style={{ color: s.fg }}>{i.creator_name.split(/\s+/).map((p: string) => p[0]).slice(0, 2).join("")}</span>
              <span className="mt-2 block px-3 text-[14px] font-semibold">{i.creator_name}</span>
              <span className="muted block font-mono text-[11px]">{i.invite_id}</span>
            </span>
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-between p-3 text-[13px] font-semibold">
              <span className="serif text-[18px]">{inr(offer)}</span>
              <span className="muted text-[11px] font-bold uppercase tracking-wider">{i.state === "CONFIRMED" ? "agreed" : "offer"}</span>
            </span>
            <span className="absolute inset-0 grid place-items-center bg-[rgba(23,33,28,.45)] text-[14px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">Open chat</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ feed + manager inbox */
function Feed({ messages, invs }: { messages: Msg[]; invs: Inv[] }) {
  const names = useMemo(() => new Map(invs.map((i) => [i.id, i.creator_name])), [invs]);
  const rows = [...messages].reverse().slice(0, 10);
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

function ManagerInbox({ messages }: { messages: Msg[] }) {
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
      <p className="muted mt-2 max-w-xl text-[15px]">No creator has been emailed. Here is exactly what to correct, then post it again.</p>
      <ul className="mt-6 grid gap-2.5">
        {errs.map((e, i) => (
          <li key={i} className="flex items-start gap-3 rounded-2xl px-4 py-3 text-[14.5px]" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}>
            <span className="font-mono text-[12px] font-bold">{String(i + 1).padStart(2, "0")}</span>{e}
          </li>
        ))}
      </ul>
      <p className="muted mt-6 text-[13.5px]">{messages.length ? `The manager (${batch.manager_email}) was emailed this same list.` : "No manager email could be read from the file, so no email was sent."}</p>
    </section>
  );
}
