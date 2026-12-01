"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, ChevronRight, Download, FileSpreadsheet, Loader2, MapPin, Users, X, Mail } from "lucide-react";
import { initials, inr } from "@/lib/brand";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Preview = { ok: true; campaign: string; deliverables: string; post_deadline: string; managers: string[]; count: number; standard_total: number; max_total: number; creators: any[] } | { ok: false; errors: string[] };

const TILES = [
  "linear-gradient(135deg,#d3e9de,#eaf5ef)", "linear-gradient(135deg,#fdf1ea,#fbe7ee)", "linear-gradient(135deg,#fff4dc,#fdeadf)",
  "linear-gradient(135deg,#e6edfb,#eaf5ef)", "linear-gradient(135deg,#f1e4f7,#fbe7ee)", "linear-gradient(135deg,#eaf5ef,#fff4dc)",
];

function Tile({ c, i, big = false }: { c: any; i: number; big?: boolean }) {
  return (
    <div className="relative grid aspect-square place-items-center overflow-hidden" style={{ background: TILES[i % TILES.length] }}>
      <div className="text-center">
        <div className="serif leading-none" style={{ fontSize: big ? 44 : 34, color: "var(--green)" }}>{initials(c.name)}</div>
        <div className="mt-1.5 truncate px-2 text-[12px] font-semibold">{c.name}</div>
        {!big && <div className="muted text-[11px]">{inr(c.standard_fee)}</div>}
      </div>
    </div>
  );
}

export function Composer({ initialFile, onClose, onShare }: {
  initialFile?: File | null; onClose: () => void; onShare: (file: File) => Promise<boolean>;
}) {
  const [step, setStep] = useState<"pick" | "loading" | "preview" | "share" | "done">("pick");
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const read = useCallback(async (f: File) => {
    if (!/\.xlsx?$/i.test(f.name)) { setData({ ok: false, errors: ["Please choose an Excel file (.xlsx)."] }); setFile(f); setStep("preview"); return; }
    setFile(f);
    setStep("loading");
    try {
      const fd = new FormData();
      fd.append("file", f);
      const r = await fetch("/api/preview", { method: "POST", body: fd });
      setData(await r.json());
    } catch {
      setData({ ok: false, errors: ["Could not read the file. Please try again."] });
    }
    setStep("preview");
  }, []);

  useEffect(() => { if (initialFile) read(initialFile); }, [initialFile, read]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && step !== "done" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose, step]);

  const back = () => { if (step === "share") setStep("preview"); else { setStep("pick"); setFile(null); setData(null); } };
  const ok = data?.ok === true ? data : null;

  async function share() {
    if (!file) return;
    setBusy(true);
    const good = await onShare(file);
    setBusy(false);
    if (good) { setStep("done"); setTimeout(onClose, 1900); } else onClose();
  }

  const title = { pick: "Create new post", loading: "Reading roster", preview: ok ? "Preview" : "Needs a fix", share: "New campaign post", done: "Post shared" }[step];

  return (
    <div className="fadein fixed inset-0 z-[75] grid place-items-center bg-[rgba(23,33,28,.55)] p-4" onClick={() => step !== "done" && onClose()}>
      <button className="absolute right-5 top-5 hidden h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:grid" onClick={onClose} aria-label="Close"><X size={20} /></button>
      <div className="rise flex max-h-[92vh] w-full flex-col overflow-hidden rounded-[22px] bg-white shadow-2xl transition-[max-width] duration-300"
        style={{ maxWidth: step === "share" ? 860 : 560 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Create new post">
        <input ref={input} type="file" accept=".xlsx,.xls" hidden onChange={(e) => e.target.files?.[0] && read(e.target.files[0])} />

        {/* header, like Instagram's create dialog */}
        <div className="grid grid-cols-[72px_1fr_72px] items-center border-b px-4 py-3">
          <div>{(step === "preview" || step === "share") && <button onClick={back} aria-label="Back" className="p-1"><ArrowLeft size={22} /></button>}</div>
          <div className="text-center text-[16px] font-semibold">{title}</div>
          <div className="text-right">
            {step === "preview" && ok && <button className="text-[15px] font-semibold" style={{ color: "var(--green)" }} onClick={() => setStep("share")}>Next</button>}
            {step === "share" && <button className="text-[15px] font-semibold disabled:opacity-50" style={{ color: "var(--green)" }} onClick={share} disabled={busy}>{busy ? <Loader2 size={18} className="ml-auto animate-spin" /> : "Share"}</button>}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {step === "pick" && (
            <div className="grid min-h-[420px] place-items-center p-8 text-center transition-colors"
              style={over ? { background: "var(--mint)" } : undefined}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) read(f); }}>
              <div>
                <div className="relative mx-auto mb-6 h-[92px] w-[110px]">
                  <span className="absolute left-0 top-3 grid h-[70px] w-[70px] -rotate-12 place-items-center rounded-2xl text-white shadow-lg" style={{ background: "linear-gradient(45deg,#f9ce34,#ee2a7b)" }}><Users size={30} /></span>
                  <span className="absolute right-0 top-0 grid h-[78px] w-[78px] rotate-6 place-items-center rounded-2xl bg-white shadow-xl" style={{ color: "var(--green)", border: "1px solid var(--line)" }}><FileSpreadsheet size={36} /></span>
                </div>
                <div className="serif text-[26px]">Drag your creator roster here</div>
                <p className="muted mx-auto mt-2 max-w-[22rem] text-[14.5px]">One Excel file with a Creators sheet and an Invitations sheet. We&rsquo;ll preview it before anything is sent.</p>
                <button className="btn btn-primary mt-6" onClick={() => input.current?.click()}>Select from computer</button>
                <div className="mt-4"><a className="muted inline-flex items-center gap-1.5 text-[13px] underline-offset-2 hover:underline" href="/Glowleaf_Input_Template.xlsx" download><Download size={13} /> Download the template</a></div>
              </div>
            </div>
          )}

          {step === "loading" && (
            <div className="grid min-h-[420px] place-items-center"><div className="text-center"><Loader2 size={34} className="mx-auto animate-spin" style={{ color: "var(--green)" }} /><div className="muted mt-3 text-[14px]">Reading {file?.name}…</div></div></div>
          )}

          {step === "preview" && data && !data.ok && (
            <div className="p-6">
              <div className="flex items-center gap-2 text-[17px] font-semibold" style={{ color: "var(--st-esc-fg)" }}><AlertTriangle size={20} /> Nothing will be sent until this is fixed</div>
              <ul className="mt-4 grid gap-2">
                {data.errors.map((e, i) => <li key={i} className="rounded-xl px-4 py-2.5 text-[14px]" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}>{e}</li>)}
              </ul>
              <div className="mt-6 flex flex-wrap gap-2">
                <button className="btn btn-ghost btn-sm" onClick={() => { setStep("pick"); setData(null); }}>Choose another file</button>
                <button className="btn btn-ghost btn-sm" disabled={busy} onClick={async () => { if (!file) return; setBusy(true); await onShare(file); setBusy(false); onClose(); }}>
                  {busy ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />} Tell the manager what&rsquo;s wrong
                </button>
              </div>
            </div>
          )}

          {step === "preview" && ok && (
            <div>
              <div className="flex items-center justify-between px-5 py-3 text-[13.5px]"><span><b>{ok.count} {ok.count === 1 ? "creator" : "creators"}</b> ready to invite</span><span className="muted">{ok.campaign}</span></div>
              <div className="grid grid-cols-3 gap-[3px] bg-white p-[3px]">
                {ok.creators.map((c, i) => <Tile key={c.invite_id} c={c} i={i} />)}
              </div>
            </div>
          )}

          {step === "share" && ok && (
            <div className="grid sm:grid-cols-[1.1fr_1fr]">
              <div className="grid grid-cols-2 gap-[3px] p-[3px]" style={{ alignContent: "start" }}>
                {ok.creators.slice(0, 4).map((c, i) => (
                  <div key={c.invite_id} className="relative">
                    <Tile c={c} i={i} big />
                    {i === 3 && ok.count > 4 && <div className="absolute inset-0 grid place-items-center bg-[rgba(23,33,28,.5)] text-[22px] font-semibold text-white">+{ok.count - 4}</div>}
                  </div>
                ))}
              </div>
              <div className="border-t sm:border-l sm:border-t-0">
                <div className="flex items-center gap-2.5 p-4">
                  <span className="grid h-9 w-9 place-items-center rounded-full p-[2px]" style={{ background: "linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)" }}><span className="gl-logo grid h-full w-full place-items-center rounded-full bg-white text-[17px]">G</span></span>
                  <span className="text-[14px] font-semibold">glowleaf.creatordesk</span>
                </div>
                <div className="space-y-1 px-4 pb-4 text-[14px] leading-relaxed">
                  <div><b>{ok.campaign}</b> ✨</div>
                  <div>{ok.count} {ok.count === 1 ? "creator" : "creators"} · {ok.deliverables}</div>
                  <div>Post by {ok.post_deadline}</div>
                  <div className="muted">Standard budget {inr(ok.standard_total)} · never above {inr(ok.max_total)}</div>
                </div>
                {[
                  { icon: <Users size={17} />, label: "Tag creators", value: `${ok.count} ${ok.count === 1 ? "person" : "people"}` },
                  { icon: <Mail size={17} />, label: "Report to", value: ok.managers[0] + (ok.managers.length > 1 ? ` +${ok.managers.length - 1}` : "") },
                  { icon: <MapPin size={17} />, label: "Location", value: "Mumbai" },
                ].map((r) => (
                  <div key={r.label} className="flex items-center justify-between gap-3 border-t px-4 py-3 text-[14px]">
                    <span className="flex items-center gap-2.5">{r.icon}{r.label}</span>
                    <span className="muted flex min-w-0 items-center gap-1"><span className="truncate">{r.value}</span><ChevronRight size={15} /></span>
                  </div>
                ))}
                <p className="muted border-t px-4 py-3 text-[12px] leading-relaxed">Sharing sends every creator an invitation at their standard fee. Nothing goes past their approved maximum.</p>
              </div>
            </div>
          )}

          {step === "done" && (
            <div className="grid min-h-[420px] place-items-center p-8 text-center">
              <div>
                <span className="rise mx-auto grid h-[84px] w-[84px] place-items-center rounded-full p-[3px]" style={{ background: "linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)" }}>
                  <span className="grid h-full w-full place-items-center rounded-full bg-white" style={{ color: "var(--green)" }}><Check size={40} strokeWidth={3} /></span>
                </span>
                <div className="serif mt-5 text-[28px]">Your campaign is live</div>
                <p className="muted mt-1 text-[14.5px]">Invitations are on their way.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
