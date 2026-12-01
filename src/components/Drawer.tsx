"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Clock, Info, Loader2, Send, Sparkles, X } from "lucide-react";
import { type Inv, type Msg, STATE, ago, inr, isLive } from "@/lib/brand";
import { FeeRuler, StatusPill, StoryRing } from "./ui";

/** A creator conversation, laid out like an Instagram Direct chat. */
export function Drawer({ inv, messages, onClose, onChanged, notify }: {
  inv: Inv; messages: Msg[]; onClose: () => void; onChanged: () => void; notify: (k: "ok" | "err", t: string) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const std = Number(inv.standard_fee), max = Number(inv.max_fee);
  const offer = inv.state === "CONFIRMED" ? Number(inv.agreed_fee) : inv.counter_used ? max : std;
  const mid = Math.round((std + max) / 2 / 500) * 500;
  const live = isLive(inv.state);
  const lastAi = [...messages].reverse().find((m) => m.analysis)?.analysis;
  const first = inv.creator_name.split(" ")[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length]);

  const presets = [
    { label: "Yes", text: "Yes, I'm in! Happy to do this." },
    { label: `Asks ${inr(mid)}`, text: `Thanks for the invite! Could you do ${mid} for this instead?` },
    { label: `Asks ${inr(max + 5000)}`, text: `My audience is growing fast and I have other offers. I'd need ${max + 5000} for this.` },
    { label: "Exclusivity", text: "Happy to do it, but I'd want exclusivity for the skincare category for 3 months." },
    { label: "Ad rights", text: "Yes from my side, as long as you can also use my video in your paid ads." },
    { label: "Unclear", text: "Hmm, let me think about it and see how my month looks." },
    { label: "No", text: "Thanks for thinking of me, but I'll have to pass this time." },
    { label: "Stop emails", text: "Please stop emailing me." },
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

  const lastOut = [...messages].reverse().find((m) => m.direction === "out");
  const seen = lastOut && messages.some((m) => m.direction === "in" && new Date(m.created_at) > new Date(lastOut.created_at));

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Chat with ${inv.creator_name}`}>
      <div className="fadein absolute inset-0 bg-[rgba(23,33,28,.45)]" onClick={onClose} />
      <aside className="slidein absolute right-0 top-0 flex h-full w-full max-w-[520px] flex-col bg-white shadow-2xl">
        {/* DM header */}
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <StoryRing name={inv.creator_name} state={inv.state} size={42} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15.5px] font-semibold leading-tight">{inv.creator_name}</div>
            <div className="muted truncate text-[12.5px]">{inv.invite_id} · {inv.creator_email}</div>
          </div>
          <StatusPill state={inv.state} />
          <button className={`btn btn-ghost btn-sm !px-2.5 ${info ? "!bg-[var(--mint)]" : ""}`} onClick={() => setInfo(!info)} aria-label="Conversation details" aria-pressed={info}><Info size={16} /></button>
          <button className="btn btn-ghost btn-sm !px-2.5" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        {info && (
          <div className="rise max-h-[46%] space-y-4 overflow-y-auto border-b p-4" style={{ background: "#fafaf7" }}>
            <section>
              <div className="mb-1.5 flex items-baseline justify-between">
                <h4 className="text-[11.5px] font-bold uppercase tracking-[.16em] muted">Fee guardrail</h4>
                <span className="serif text-[20px]" style={{ color: inv.state === "CONFIRMED" ? "var(--green)" : "var(--ink)" }}>{inr(offer)} <span className="muted text-[12px]">{inv.state === "CONFIRMED" ? "agreed" : "on the table"}</span></span>
              </div>
              <FeeRuler std={std} max={max} value={offer} label="Current offer" />
            </section>
            {(inv.escalation_reason || inv.note) && (
              <div className="flex gap-2.5 rounded-xl p-3 text-[13.5px] leading-relaxed" style={{ background: inv.state === "ESCALATED" ? "var(--st-esc-bg)" : "#fff", color: inv.state === "ESCALATED" ? "var(--st-esc-fg)" : "var(--ink)", border: "1px solid var(--line)" }}>
                <AlertTriangle size={16} className="mt-0.5 shrink-0" /><div>{inv.escalation_reason || inv.note}</div>
              </div>
            )}
            {lastAi && (
              <section className="rounded-xl p-3" style={{ background: "var(--mint)" }}>
                <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[.16em]" style={{ color: "var(--green)" }}><Sparkles size={13} /> What Gemini understood</div>
                <div className="mt-2 flex flex-wrap gap-2 text-[12.5px] font-semibold">
                  <span className="pill bg-white">Intent: {lastAi.intent}</span>
                  {lastAi.amount ? <span className="pill bg-white">Fee: {inr(lastAi.amount)}</span> : null}
                  {(lastAi.special_requests ?? []).map((s: string) => <span key={s} className="pill" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}>{s === "ad_usage" ? "Ad usage" : s}</span>)}
                </div>
                {lastAi.summary && <p className="mt-2 text-[13px] leading-snug">{lastAi.summary}</p>}
                <p className="muted mt-1.5 text-[11.5px]">The AI only reads. Fee rules in code decide.</p>
              </section>
            )}
            <div className="flex flex-wrap gap-2 text-[12px]">
              {inv.reminder_sent && live && <span className="pill" style={{ background: "var(--cream)", color: "var(--st-nego-fg)" }}><Clock size={12} /> Reminder sent</span>}
              {inv.do_not_contact && <span className="pill" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}>Do not contact</span>}
              <span className="muted">{STATE[inv.state]?.hint}</span>
            </div>
          </div>
        )}

        {/* chat */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-5" style={{ background: "#fff" }}>
          <div className="mb-3 text-center">
            <div className="mx-auto w-fit"><StoryRing name={inv.creator_name} state={inv.state} size={70} /></div>
            <div className="mt-2 text-[16px] font-semibold">{inv.creator_name}</div>
            <div className="muted text-[12.5px]">Invite {inv.invite_id} · {inv.campaign}</div>
          </div>
          {messages.map((m) => {
            const mine = m.direction === "out";
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className="max-w-[82%]">
                  <div className="whitespace-pre-wrap rounded-[22px] px-4 py-2.5 text-[14px] leading-relaxed"
                    style={mine
                      ? { background: "linear-gradient(135deg,#2f8a66,#1e5b45)", color: "#fff", borderBottomRightRadius: 6 }
                      : { background: "#efefea", color: "var(--ink)", borderBottomLeftRadius: 6 }}>
                    {mine && <div className="mb-1 text-[12px] font-bold opacity-90">{m.subject}</div>}
                    {m.body}
                  </div>
                  <div className={`muted mt-1 flex items-center gap-1.5 px-2 text-[11px] ${mine ? "justify-end" : ""}`}>
                    {mine ? `${m.kind}` : "Creator"} · {ago(m.created_at)}
                    {m.analysis && <span className="pill !py-0.5" style={{ background: "var(--mint)", color: "var(--green)" }}><Sparkles size={10} /> {m.analysis.intent}{m.analysis.amount ? ` ${inr(m.analysis.amount)}` : ""}</span>}
                    {m.delivery && m.delivery !== "sent" && <span style={{ color: "var(--st-esc-fg)" }} title={m.delivery}>not delivered</span>}
                  </div>
                </div>
              </div>
            );
          })}
          {seen && <div className="muted pr-2 text-right text-[11px]">Seen</div>}
          <div ref={end} />
        </div>

        {/* composer */}
        {live ? (
          <div className="border-t p-3">
            <div className="muted mb-1.5 px-1 text-[11px] font-bold uppercase tracking-[.14em]">Demo · reply as {first}</div>
            <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto pb-1">
              {presets.map((p) => <button key={p.label} className="chip shrink-0" onClick={() => setText(p.text)}>{p.label}</button>)}
            </div>
            <div className="flex items-end gap-2">
              <textarea className="gl-input !rounded-[22px] min-h-[46px] max-h-[110px] resize-none" rows={1} placeholder={`Message as ${first}…`} value={text}
                onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
              <button className="btn btn-primary !h-[46px] !w-[46px] !rounded-full !p-0" disabled={busy || !text.trim()} onClick={send} aria-label="Send reply">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>
          </div>
        ) : (
          <div className="muted border-t px-4 py-3.5 text-center text-[13px]">This conversation is closed. {STATE[inv.state]?.hint}.</div>
        )}
      </aside>
    </div>
  );
}
