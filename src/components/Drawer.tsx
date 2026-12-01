"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowUpRight, Clock, Loader2, Mail, MessageSquare, Send, Sparkles, X } from "lucide-react";
import { type Inv, type Msg, STATE, ago, inr, isLive } from "@/lib/brand";
import { Avatar, FeeRuler, StatusPill } from "./ui";
// StatusPill is used in the header below

export function Drawer({ inv, messages, onClose, onChanged, notify }: {
  inv: Inv; messages: Msg[]; onClose: () => void; onChanged: () => void; notify: (k: "ok" | "err", t: string) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const std = Number(inv.standard_fee), max = Number(inv.max_fee);
  const offer = inv.state === "CONFIRMED" ? Number(inv.agreed_fee) : inv.counter_used ? max : std;
  const mid = Math.round((std + max) / 2 / 500) * 500;
  const live = isLive(inv.state);
  const lastAi = [...messages].reverse().find((m) => m.analysis)?.analysis;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  const presets = [
    { label: "Says yes", text: "Yes, I'm in! Happy to do this." },
    { label: `Asks ${inr(mid)}`, text: `Thanks for the invite! Could you do ${mid} for this instead?` },
    { label: `Asks ${inr(max + 5000)}`, text: `My audience is growing fast and I have other offers. I'd need ${max + 5000} for this.` },
    { label: "Wants exclusivity", text: "Happy to do it, but I'd want exclusivity for the skincare category for 3 months." },
    { label: "Wants ad rights", text: "Yes from my side, as long as you can also use my video in your paid ads." },
    { label: "Unclear", text: "Hmm, let me think about it and see how my month looks." },
    { label: "Says no", text: "Thanks for thinking of me, but I'll have to pass this time." },
    { label: "Opts out", text: "Please stop emailing me." },
  ];

  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const r = await fetch("/api/simulate-reply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ invitation_id: inv.id, body: text }) });
      const j = await r.json();
      if (j.ok) { notify("ok", j.action); setText(""); onChanged(); } else notify("err", j.error || "Could not send");
    } catch { notify("err", "Network error"); }
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${inv.creator_name} conversation`}>
      <div className="fadein absolute inset-0 bg-[rgba(23,33,28,.45)]" onClick={onClose} />
      <aside className="slidein absolute right-0 top-0 flex h-full w-full max-w-[540px] flex-col bg-white shadow-2xl">
        <div className="border-b p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <Avatar name={inv.creator_name} state={inv.state} size={52} />
              <div>
                <div className="serif text-[26px] leading-tight">{inv.creator_name}</div>
                <div className="muted text-[13px]">{inv.invite_id} · {inv.creator_email}</div>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm !px-2.5" onClick={onClose} aria-label="Close"><X size={16} /></button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <StatusPill state={inv.state} />
            <span className="muted text-[13px]">{STATE[inv.state]?.hint}</span>
            {inv.reminder_sent && live && <span className="pill" style={{ background: "var(--cream)", color: "var(--st-nego-fg)" }}><Clock size={12} /> Reminder sent</span>}
            {inv.do_not_contact && <span className="pill" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}>Do not contact</span>}
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <section>
            <div className="mb-2 flex items-baseline justify-between">
              <h4 className="text-[12px] font-bold uppercase tracking-[.16em] muted">Fee guardrail</h4>
              <span className="serif text-[22px]" style={{ color: inv.state === "CONFIRMED" ? "var(--green)" : "var(--ink)" }}>
                {inr(offer)} <span className="muted text-[12px]">{inv.state === "CONFIRMED" ? "agreed" : "on the table"}</span>
              </span>
            </div>
            <FeeRuler std={std} max={max} value={offer} label="Current offer" />
          </section>

          {(inv.escalation_reason || inv.note) && (
            <div className="flex gap-3 rounded-2xl p-4 text-[14px] leading-relaxed" style={{ background: inv.state === "ESCALATED" ? "var(--st-esc-bg)" : "#f4f6f2", color: inv.state === "ESCALATED" ? "var(--st-esc-fg)" : "var(--ink)" }}>
              <AlertTriangle size={17} className="mt-0.5 shrink-0" />
              <div>{inv.escalation_reason || inv.note}</div>
            </div>
          )}

          {lastAi && (
            <section className="rounded-2xl p-4" style={{ background: "var(--mint)" }}>
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[.16em]" style={{ color: "var(--green)" }}><Sparkles size={13} /> What Gemini understood</div>
              <div className="mt-2 flex flex-wrap gap-2 text-[13px] font-semibold">
                <span className="pill bg-white">Intent: {lastAi.intent}</span>
                {lastAi.amount ? <span className="pill bg-white">Fee mentioned: {inr(lastAi.amount)}</span> : null}
                {(lastAi.special_requests ?? []).map((s: string) => <span key={s} className="pill" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}>{s === "ad_usage" ? "Ad usage" : s}</span>)}
              </div>
              {lastAi.summary && <p className="mt-2 text-[13.5px] leading-snug">{lastAi.summary}</p>}
              <p className="muted mt-2 text-[12px]">The AI only reads. Fee rules in code make every decision.</p>
            </section>
          )}

          <section>
            <h4 className="mb-3 text-[12px] font-bold uppercase tracking-[.16em] muted">Conversation</h4>
            <ul className="space-y-3">
              {messages.map((m) => (
                <li key={m.id} className={m.direction === "in" ? "ml-8" : "mr-8"}>
                  <div className="rounded-2xl p-4 text-[13.5px] leading-relaxed" style={{ background: m.direction === "in" ? "var(--cream)" : "#f4f6f2" }}>
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider muted">
                      {m.direction === "in" ? <MessageSquare size={12} /> : <Mail size={12} />}
                      {m.direction === "in" ? inv.creator_name.split(" ")[0] : `Glowleaf · ${m.kind}`}
                      <span className="font-medium normal-case tracking-normal">{ago(m.created_at)}</span>
                      {m.delivery && m.delivery !== "sent" && <span className="normal-case" style={{ color: "var(--st-esc-fg)" }} title={m.delivery}>not delivered</span>}
                    </div>
                    {m.direction === "out" && <div className="mb-1 font-semibold">{m.subject}</div>}
                    <div className="whitespace-pre-wrap">{m.body}</div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {live && (
            <section className="rounded-2xl border border-dashed p-4">
              <div className="mb-2 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[.16em] muted"><ArrowUpRight size={13} /> Demo: reply as {inv.creator_name.split(" ")[0]}</div>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {presets.map((p) => <button key={p.label} className="chip" onClick={() => setText(p.text)}>{p.label}</button>)}
              </div>
              <textarea className="gl-input min-h-[84px]" placeholder="Type what the creator would write back…" value={text} onChange={(e) => setText(e.target.value)} />
              <div className="mt-3 flex justify-end">
                <button className="btn btn-primary btn-sm" disabled={busy || !text.trim()} onClick={send}>
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send reply
                </button>
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
