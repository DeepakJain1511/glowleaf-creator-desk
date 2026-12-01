"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle, ArrowUpRight, Check, ChevronDown, Clock, Download, FileSpreadsheet, Inbox, Leaf,
  Loader2, Mail, MessageSquare, Send, Settings as SettingsIcon, Sparkles, UploadCloud, X,
} from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Batch = any;
type Inv = any;
type Msg = any;

const STATE: Record<string, { label: string; bg: string; fg: string; live?: boolean }> = {
  INVITED: { label: "Awaiting reply", bg: "var(--blue-soft)", fg: "var(--blue)", live: true },
  COUNTERED: { label: "Counter sent", bg: "var(--blue-soft)", fg: "var(--blue)", live: true },
  CLARIFYING: { label: "Clarifying", bg: "var(--blue-soft)", fg: "var(--blue)", live: true },
  CONFIRMED: { label: "Confirmed", bg: "var(--brand-soft)", fg: "var(--brand)" },
  DECLINED: { label: "Declined", bg: "var(--grey-soft)", fg: "var(--muted)" },
  NO_RESPONSE: { label: "No response", bg: "var(--amber-soft)", fg: "var(--amber)" },
  ESCALATED: { label: "Needs manager", bg: "var(--violet-soft)", fg: "var(--violet)" },
};
const inr = (n: number) => "₹" + Number(n).toLocaleString("en-IN");
const ago = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

function Pill({ state }: { state: string }) {
  const s = STATE[state] ?? STATE.INVITED;
  return (
    <span className="pill" style={{ background: s.bg, color: s.fg }}>
      {s.live && <span className="pulse-dot" />}
      {s.label}
    </span>
  );
}

export default function Dashboard() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ batch: Batch; invitations: Inv[]; messages: Msg[] } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[] | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const loadList = useCallback(async () => {
    try {
      const r = await fetch("/api/batches", { cache: "no-store" });
      const j = await r.json();
      setBatches(j.batches ?? []);
      setActiveId((cur) => cur ?? j.batches?.[0]?.id ?? null);
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string | null) => {
    if (!id) return setDetail(null);
    const r = await fetch(`/api/batches/${id}`, { cache: "no-store" });
    if (r.ok) setDetail(await r.json());
  }, []);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadDetail(activeId); }, [activeId, loadDetail]);
  useEffect(() => {
    const t = setInterval(() => { loadList(); loadDetail(activeId); }, 4000);
    return () => clearInterval(t);
  }, [activeId, loadList, loadDetail]);
  useEffect(() => {
    // Keep timers moving while the dashboard is open (pg_cron does it when it's closed).
    const t = setInterval(() => fetch("/api/tick", { method: "POST", headers: { "x-dashboard": "1" } }).catch(() => {}), 30000);
    return () => clearInterval(t);
  }, []);

  async function upload(file: File) {
    setUploading(true);
    setUploadErrors(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/campaigns", { method: "POST", body: fd });
      const j = await r.json();
      if (j.ok) {
        notify("ok", `Outreach started: ${j.invitations} invitation${j.invitations === 1 ? "" : "s"} sent.`);
        setActiveId(j.batchId);
        await loadList();
        await loadDetail(j.batchId);
      } else {
        setUploadErrors(j.errors ?? ["Upload failed."]);
        if (j.batchId) { setActiveId(j.batchId); await loadList(); await loadDetail(j.batchId); }
        notify("err", "File rejected. Nothing was sent to creators.");
      }
    } catch {
      notify("err", "Could not reach the server. Please try again.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const stats = useMemo(() => {
    const inv = detail?.invitations ?? [];
    const c = (s: string) => inv.filter((i) => i.state === s).length;
    return {
      total: inv.length,
      confirmed: c("CONFIRMED"), declined: c("DECLINED"), escalated: c("ESCALATED"), none: c("NO_RESPONSE"),
      waiting: inv.filter((i) => ["INVITED", "COUNTERED", "CLARIFYING"].includes(i.state)).length,
      committed: inv.filter((i) => i.state === "CONFIRMED").reduce((a, i) => a + Number(i.agreed_fee), 0),
    };
  }, [detail]);
  const resolved = stats.total - stats.waiting;

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-24 sm:px-6">
      <header className="flex items-center justify-between py-5">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: "var(--brand)", color: "var(--bg)" }}>
            <Leaf size={18} />
          </div>
          <div>
            <div className="text-[15px] font-semibold leading-tight">Glowleaf Creator Desk</div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>Lock collaborations in a day, not nine</div>
          </div>
        </div>
        <button className="btn btn-ghost" onClick={() => setShowSettings(true)}>
          <SettingsIcon size={16} /> <span className="hidden sm:inline">Email settings</span>
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Left column */}
        <aside className="space-y-5">
          <div
            className="card p-5 transition-colors"
            style={dragOver ? { borderColor: "var(--brand)", background: "var(--brand-soft)" } : undefined}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) upload(f); }}
          >
            <div className="mb-1 text-sm font-semibold">Start a campaign</div>
            <p className="mb-4 text-[13px] leading-relaxed" style={{ color: "var(--muted)" }}>
              Upload the roster workbook. Every creator is invited, followed up, and accounted for automatically.
            </p>
            <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <button className="btn btn-primary w-full justify-center py-3" disabled={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? <><Loader2 size={16} className="animate-spin" /> Sending invitations…</> : <><UploadCloud size={16} /> Upload Excel file</>}
            </button>
            <div className="mt-3 flex items-center justify-between text-xs" style={{ color: "var(--muted)" }}>
              <span>or drag a .xlsx file here</span>
              <a className="inline-flex items-center gap-1 underline-offset-2 hover:underline" href="/Glowleaf_Input_Template.xlsx" download>
                <Download size={12} /> Template
              </a>
            </div>
          </div>

          {uploadErrors && (
            <div className="card pop p-4" style={{ background: "var(--red-soft)", borderColor: "transparent" }}>
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--red)" }}>
                  <AlertTriangle size={16} /> File rejected, nothing was sent
                </div>
                <button aria-label="Dismiss" onClick={() => setUploadErrors(null)}><X size={16} /></button>
              </div>
              <ul className="space-y-1 text-[13px]" style={{ color: "var(--red)" }}>
                {uploadErrors.map((e, i) => <li key={i}>• {e}</li>)}
              </ul>
            </div>
          )}

          <div className="card p-2">
            <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>Campaigns</div>
            {loadingList ? (
              <div className="space-y-2 p-3"><div className="skeleton h-12" /><div className="skeleton h-12" /></div>
            ) : batches.length === 0 ? (
              <div className="p-6 text-center text-[13px]" style={{ color: "var(--muted)" }}>
                <FileSpreadsheet className="mx-auto mb-2" size={22} />
                No campaigns yet. Upload a roster to begin.
              </div>
            ) : (
              <ul>
                {batches.map((b) => (
                  <li key={b.id}>
                    <button
                      onClick={() => { setActiveId(b.id); setUploadErrors(null); }}
                      className="w-full rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--grey-soft)]"
                      style={activeId === b.id ? { background: "var(--grey-soft)" } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium">{b.filename || "Upload"}</span>
                        <span className="pill" style={
                          b.status === "completed" ? { background: "var(--brand-soft)", color: "var(--brand)" }
                          : b.status === "rejected" ? { background: "var(--red-soft)", color: "var(--red)" }
                          : { background: "var(--blue-soft)", color: "var(--blue)" }}>
                          {b.status === "running" ? "In progress" : b.status === "completed" ? "Complete" : "Rejected"}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
                        {b.status === "rejected" ? "Validation failed" : `${b.resolved}/${b.total} resolved · ${b.confirmed} confirmed`} · {ago(b.created_at)}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0">
          {!detail ? (
            <Empty />
          ) : detail.batch.status === "rejected" ? (
            <Rejected batch={detail.batch} messages={detail.messages} />
          ) : (
            <div className="space-y-5">
              <div className="card p-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="text-lg font-semibold">{detail.invitations[0]?.campaign ?? "Campaign"}</div>
                    <div className="mt-0.5 text-[13px]" style={{ color: "var(--muted)" }}>
                      {resolved} of {stats.total} invitations resolved
                      {stats.waiting > 0 ? ` · ${stats.waiting} still being chased` : " · all accounted for"}
                    </div>
                  </div>
                  {detail.batch.status === "completed" ? (
                    <span className="pill" style={{ background: "var(--brand-soft)", color: "var(--brand)" }}><Check size={13} /> Summary emailed to manager</span>
                  ) : (
                    <span className="pill" style={{ background: "var(--blue-soft)", color: "var(--blue)" }}><span className="pulse-dot" /> Working on it</span>
                  )}
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full" style={{ background: "var(--grey-soft)" }}>
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${stats.total ? (resolved / stats.total) * 100 : 0}%`, background: "var(--brand)" }} />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <Stat label="Confirmed" value={stats.confirmed} tone="var(--brand)" />
                  <Stat label="Needs manager" value={stats.escalated} tone="var(--violet)" />
                  <Stat label="Declined" value={stats.declined} tone="var(--muted)" />
                  <Stat label="No response" value={stats.none} tone="var(--amber)" />
                  <Stat label="Committed" value={inr(stats.committed)} tone="var(--ink)" />
                </div>
              </div>

              <div className="card divide-y overflow-hidden" style={{ borderColor: "var(--line)" }}>
                {detail.invitations.map((i) => (
                  <InvitationRow key={i.id} inv={i} messages={detail.messages.filter((m) => m.invitation_id === i.id)}
                    onChanged={() => { loadDetail(activeId); loadList(); }} notify={notify} />
                ))}
              </div>

              <ManagerOutbox messages={detail.messages.filter((m) => m.kind === "escalation" || m.kind === "summary")} />
            </div>
          )}
        </main>
      </div>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} notify={notify} />}

      {toast && (
        <div className="pop fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg"
          style={{ background: toast.kind === "ok" ? "var(--brand)" : "var(--red)", color: "#fff" }} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number | string; tone: string }) {
  return (
    <div className="rounded-xl p-3" style={{ background: "var(--grey-soft)" }}>
      <div className="text-xl font-semibold tabular-nums" style={{ color: tone }}>{value}</div>
      <div className="text-xs" style={{ color: "var(--muted)" }}>{label}</div>
    </div>
  );
}

function Empty() {
  return (
    <div className="card grid place-items-center px-6 py-24 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl" style={{ background: "var(--brand-soft)", color: "var(--brand)" }}>
        <Sparkles size={24} />
      </div>
      <div className="text-lg font-semibold">Hear back once, with every creator accounted for</div>
      <p className="mt-2 max-w-md text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
        Upload your roster and Glowleaf Creator Desk invites each creator, negotiates inside your approved fees, nudges once,
        escalates anything unusual, and emails you a single summary.
      </p>
    </div>
  );
}

function Rejected({ batch, messages }: { batch: Batch; messages: Msg[] }) {
  const errs: string[] = batch.validation_errors ?? [];
  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 text-base font-semibold" style={{ color: "var(--red)" }}>
        <AlertTriangle size={18} /> This file was rejected, so nothing was sent to creators
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {errs.map((e, i) => <li key={i} className="rounded-lg px-3 py-2" style={{ background: "var(--red-soft)", color: "var(--red)" }}>{e}</li>)}
      </ul>
      <div className="mt-5 text-[13px]" style={{ color: "var(--muted)" }}>
        {messages.length
          ? `The manager (${batch.manager_email}) was emailed this list.`
          : "No manager email could be read from the file, so no email was sent. Fix the issues above and upload again."}
      </div>
    </div>
  );
}

function ManagerOutbox({ messages }: { messages: Msg[] }) {
  if (!messages.length) return null;
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Inbox size={16} /> Manager inbox</div>
      <ul className="space-y-3">
        {messages.map((m) => (
          <li key={m.id} className="rounded-xl p-3" style={{ background: "var(--grey-soft)" }}>
            <div className="flex items-center justify-between gap-2 text-sm font-medium">
              <span className="truncate">{m.subject}</span>
              <span className="shrink-0 text-xs" style={{ color: "var(--muted)" }}>{m.delivery === "sent" ? `to ${m.to_email}` : "delivery failed"}</span>
            </div>
            {m.kind === "summary" && <pre className="mt-2 whitespace-pre-wrap font-mono text-[13px]">{m.body}</pre>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function InvitationRow({ inv, messages, onChanged, notify }: { inv: Inv; messages: Msg[]; onChanged: () => void; notify: (k: "ok" | "err", t: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const live = ["INVITED", "COUNTERED", "CLARIFYING"].includes(inv.state);
  const std = Number(inv.standard_fee), max = Number(inv.max_fee);
  const mid = Math.round((std + max) / 2 / 500) * 500;
  const presets = [
    { label: "Yes", text: "Yes, I'm in! Happy to do this." },
    { label: `Asks ${inr(mid)}`, text: `Thanks! Could you do ${mid} for this instead?` },
    { label: `Asks ${inr(max + 5000)}`, text: `My audience is growing fast and I have other offers. I'd need ${max + 5000} for this.` },
    { label: "Exclusivity", text: "Happy to do it, but I'd want exclusivity for the skincare category for 3 months." },
    { label: "Ad rights", text: "Yes from my side, as long as you can also use my video in your paid ads." },
    { label: "Unclear", text: "Hmm, let me think about it and see how my month looks." },
    { label: "Decline", text: "Thanks for thinking of me, but I'll have to pass this time." },
    { label: "Opt out", text: "Please stop emailing me." },
  ];

  async function send(body: string) {
    if (!body.trim()) return;
    setBusy(true);
    try {
      const r = await fetch("/api/simulate-reply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ invitation_id: inv.id, body }) });
      const j = await r.json();
      if (j.ok) { notify("ok", j.action); setText(""); onChanged(); } else notify("err", j.error || "Failed");
    } catch { notify("err", "Network error"); }
    setBusy(false);
  }

  return (
    <div>
      <button className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-[var(--grey-soft)]" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div className="w-[72px] shrink-0 font-mono text-xs" style={{ color: "var(--muted)" }}>{inv.invite_id}</div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{inv.creator_name}</div>
          <div className="truncate text-xs" style={{ color: "var(--muted)" }}>{inv.deliverables} · due {inv.post_deadline}</div>
        </div>
        <div className="hidden w-28 text-right text-sm tabular-nums sm:block">
          {inv.state === "CONFIRMED" ? <b style={{ color: "var(--brand)" }}>{inr(inv.agreed_fee)}</b> : <span style={{ color: "var(--muted)" }}>{inr(inv.counter_used ? max : std)}</span>}
        </div>
        <Pill state={inv.state} />
        <ChevronDown size={16} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} style={{ color: "var(--muted)" }} />
      </button>

      {open && (
        <div className="pop space-y-4 px-5 pb-5">
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs" style={{ color: "var(--muted)" }}>
            <span>{inv.creator_email}</span>
            <span>Standard {inr(std)} · Max {inr(max)}</span>
            {inv.do_not_contact && <span style={{ color: "var(--red)" }}>Do not contact</span>}
            {inv.reminder_sent && <span className="inline-flex items-center gap-1"><Clock size={12} /> Reminder sent</span>}
          </div>
          {(inv.note || inv.escalation_reason) && (
            <div className="rounded-xl px-3 py-2 text-[13px]" style={{ background: inv.state === "ESCALATED" ? "var(--violet-soft)" : "var(--grey-soft)" }}>
              {inv.escalation_reason || inv.note}
            </div>
          )}

          <ul className="space-y-2">
            {messages.map((m) => (
              <li key={m.id} className={`rounded-xl p-3 text-[13px] ${m.direction === "in" ? "ml-8" : "mr-8"}`}
                style={{ background: m.direction === "in" ? "var(--brand-soft)" : "var(--grey-soft)" }}>
                <div className="mb-1 flex items-center gap-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>
                  {m.direction === "in" ? <MessageSquare size={12} /> : <Mail size={12} />}
                  {m.direction === "in" ? "Creator" : `Glowleaf · ${m.kind}`}
                  <span className="font-normal">{ago(m.created_at)}</span>
                  {m.delivery && m.delivery !== "sent" && <span style={{ color: "var(--red)" }} title={m.delivery}>not delivered</span>}
                  {m.analysis && (
                    <span className="pill ml-auto" style={{ background: "var(--surface)", color: "var(--ink)" }}>
                      <Sparkles size={11} /> {m.analysis.intent}{m.analysis.amount ? ` · ${inr(m.analysis.amount)}` : ""}
                    </span>
                  )}
                </div>
                {m.direction === "out" && <div className="mb-1 font-medium">{m.subject}</div>}
                <div className="whitespace-pre-wrap">{m.body}</div>
              </li>
            ))}
          </ul>

          {live && (
            <div className="rounded-xl border p-3" style={{ borderStyle: "dashed" }}>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--muted)" }}>
                <ArrowUpRight size={13} /> Demo: reply as {inv.creator_name.split(" ")[0]}
              </div>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {presets.map((p) => (
                  <button key={p.label} className="btn btn-ghost !px-2.5 !py-1 !text-xs" onClick={() => setText(p.text)}>{p.label}</button>
                ))}
              </div>
              <textarea className="input min-h-[72px]" placeholder="Type a creator reply…" value={text} onChange={(e) => setText(e.target.value)} />
              <div className="mt-2 flex justify-end">
                <button className="btn btn-primary" disabled={busy || !text.trim()} onClick={() => send(text)}>
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send reply
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SettingsModal({ onClose, notify }: { onClose: () => void; notify: (k: "ok" | "err", t: string) => void }) {
  const [s, setS] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { fetch("/api/settings").then((r) => r.json()).then(setS); }, []);

  async function save() {
    setSaving(true);
    const r = await fetch("/api/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(s) });
    const j = await r.json();
    setSaving(false);
    if (r.ok) { notify("ok", "Settings saved. New emails use them immediately."); onClose(); } else notify("err", j.error || "Could not save");
  }
  const field = (k: string, label: string, hint?: string, type = "text") => (
    <label className="block">
      <span className="mb-1 block text-[13px] font-medium">{label}</span>
      <input className="input" type={type} value={s?.[k] ?? ""} onChange={(e) => setS({ ...s, [k]: type === "number" ? Number(e.target.value) : e.target.value })} />
      {hint && <span className="mt-1 block text-xs" style={{ color: "var(--muted)" }}>{hint}</span>}
    </label>
  );

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div className="card pop w-full max-w-md p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Email settings">
        <div className="mb-4 flex items-center justify-between">
          <div className="text-base font-semibold">Email settings</div>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {!s ? <div className="skeleton h-40" /> : (
          <div className="space-y-4">
            {field("from_address", "Sender address", "Must belong to a domain verified in Resend.")}
            {field("from_name", "Sender name")}
            {field("reply_to", "Reply-to address (optional)", "Where creator replies should land.")}
            {field("redirect_to", "Demo redirect (optional)", "If set, every outgoing email goes to this address instead, so you can test safely.")}
            <div className="grid grid-cols-2 gap-3">
              {field("reminder_after_minutes", "Remind after (min)", undefined, "number")}
              {field("final_after_minutes", "Give up after (min)", "After the reminder.", "number")}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>{saving && <Loader2 size={15} className="animate-spin" />} Save</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
