"use client";

import { useEffect, useState } from "react";
import { Bell, ChevronRight, FileSpreadsheet, Mail, Scale, Send, Sparkles, UploadCloud, X } from "lucide-react";
import { FeeRuler } from "./ui";

type Slide = { key: string; tag: string; title: string; text: string; icon: React.ReactNode; bg: string; dark?: boolean; scene: React.ReactNode };

const Row = ({ w }: { w: string }) => <span className="block h-2 rounded-full bg-[var(--mint-deep)]" style={{ width: w }} />;

export const SLIDES: Slide[] = [
  {
    key: "upload", tag: "Step 1", title: "Post your roster", icon: <UploadCloud size={22} />,
    text: "Drop in one Excel file with your creators and invitations. We check it first, and send nothing if something is wrong.",
    bg: "linear-gradient(160deg,#eaf5ef,#fdf1ea)",
    scene: (
      <div className="gl-card mx-auto w-[220px] -rotate-3 p-4 shadow-xl">
        <div className="mb-3 flex items-center gap-2 text-[12px] font-bold" style={{ color: "var(--green)" }}><FileSpreadsheet size={16} /> roster.xlsx</div>
        <div className="space-y-2.5"><Row w="90%" /><Row w="70%" /><Row w="82%" /><Row w="60%" /></div>
        <div className="mt-4 grid place-items-center rounded-xl py-2 text-[12px] font-bold text-white" style={{ background: "linear-gradient(135deg,#2f8a66,#1e5b45)" }}>Share</div>
      </div>
    ),
  },
  {
    key: "invite", tag: "Step 2", title: "Everyone is invited", icon: <Mail size={22} />,
    text: "Each creator gets an email at their standard fee. Every subject starts with the invite ID, like [INV-001], so threads are easy to find.",
    bg: "linear-gradient(160deg,#fdf1ea,#fbe7ee)",
    scene: (
      <div className="mx-auto w-[250px] space-y-3">
        {["INV-001", "INV-002", "INV-003"].map((id, i) => (
          <div key={id} className="gl-card flex items-center gap-3 p-3 shadow-lg" style={{ transform: `translateX(${(i - 1) * 14}px)` }}>
            <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: "linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)" }}><Send size={15} /></span>
            <div className="text-[12.5px] leading-tight"><b>[{id}]</b> Collaboration invite<div className="muted text-[11px]">Standard fee offered</div></div>
          </div>
        ))}
      </div>
    ),
  },
  {
    key: "negotiate", tag: "Step 3", title: "Fees stay in range", icon: <Scale size={22} />,
    text: "A yes, or any ask up to the approved maximum, is a deal. Above it, we offer the maximum once, then say a polite no.",
    bg: "linear-gradient(160deg,#eaf5ef,#d3e9de)",
    scene: (
      <div className="mx-auto w-[260px] space-y-3">
        <div className="gl-card ml-8 p-3 text-[12.5px] shadow-lg">&ldquo;I&rsquo;d need ₹20,000.&rdquo;</div>
        <div className="gl-card mr-8 p-3 text-[12.5px] shadow-lg" style={{ background: "#f4f6f2" }}>&ldquo;Best we can do is ₹14,000.&rdquo;</div>
        <div className="gl-card p-4 shadow-lg"><FeeRuler std={10000} max={14000} value={14000} /></div>
      </div>
    ),
  },
  {
    key: "escalate", tag: "Step 4", title: "Unusual asks go to you", icon: <Bell size={22} />,
    text: "Exclusivity or ad-reuse rights? The system neither agrees nor refuses. It emails the manager an ESCALATION and waits.",
    bg: "linear-gradient(160deg,#fbe7ee,#f1e4f7)",
    scene: (
      <div className="mx-auto w-[250px] space-y-3">
        <div className="gl-card ml-6 p-3 text-[12.5px] shadow-lg">&ldquo;I&rsquo;d want exclusivity for 3 months.&rdquo;</div>
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full text-white shadow-lg" style={{ background: "linear-gradient(45deg,#b85c7e,#6228d7)" }}><Bell size={24} /></div>
        <div className="gl-card p-3 text-center text-[12.5px] font-bold shadow-lg" style={{ color: "var(--st-esc-fg)" }}>ESCALATION [INV-004]</div>
      </div>
    ),
  },
  {
    key: "summary", tag: "Step 5", title: "You hear back once", icon: <Sparkles size={22} />, dark: true,
    text: "When everyone is dealt with, one summary email arrives. One line per invitation. Nobody left to chase.",
    bg: "linear-gradient(160deg,#17332a,#1e5b45)",
    scene: (
      <div className="gl-card mx-auto w-[260px] p-4 shadow-xl">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-widest muted">Creator outreach summary</div>
        <pre className="font-mono text-[12px] leading-relaxed">{"INV-001 | CONFIRMED | 12000\nINV-002 | DECLINED | -\nINV-003 | NO_RESPONSE | -\nINV-004 | ESCALATED | -"}</pre>
      </div>
    ),
  },
];

/** The row of story circles; tapping one opens the full-screen viewer. */
export function StoriesRow() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="how" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-14">
      <span className="eyebrow">How it works</span>
      <h2 className="serif mt-5 text-[36px] leading-tight sm:text-[44px]">Tap through the <em>five steps.</em></h2>
      <p className="muted mt-3 max-w-xl text-[16px]">Just like Stories. Tap a circle, then tap the screen to move on.</p>
      <div className="no-scrollbar mt-8 flex gap-5 overflow-x-auto pb-2">
        {SLIDES.map((s, i) => (
          <button key={s.key} onClick={() => setOpen(i)} className="group shrink-0 text-center focus-visible:outline-none" aria-label={`Open ${s.title}`}>
            <span className="grid h-[92px] w-[92px] place-items-center rounded-full p-[3px] transition-transform group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-[var(--mint-deep)]"
              style={{ background: "linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)" }}>
              <span className="grid h-full w-full place-items-center rounded-full border-[3px] border-white" style={{ background: s.bg, color: "var(--green)" }}>{s.icon}</span>
            </span>
            <span className="mt-2 block w-[96px] text-[12.5px] font-semibold leading-tight">{s.title}</span>
          </button>
        ))}
      </div>
      {open !== null && <StoryViewer start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

const DURATION = 5500;

export function StoryViewer({ start = 0, onClose }: { start?: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [paused, setPaused] = useState(false);
  const s = SLIDES[i];

  const next = () => (i < SLIDES.length - 1 ? setI(i + 1) : onClose());
  const prev = () => setI(Math.max(0, i - 1));

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") prev(); };
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  const fg = s.dark ? "#fff" : "var(--ink)";
  return (
    <div className="fadein fixed inset-0 z-[80] grid place-items-center bg-[rgba(10,16,13,.88)] p-3" role="dialog" aria-modal="true" aria-label="How it works stories">
      <button className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25" onClick={onClose} aria-label="Close"><X size={20} /></button>
      <div className="relative flex w-full max-w-[400px] flex-col overflow-hidden rounded-[28px] shadow-2xl" style={{ aspectRatio: "9 / 16", maxHeight: "92vh", background: s.bg, color: fg }}
        onMouseDown={() => setPaused(true)} onMouseUp={() => setPaused(false)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)}>
        {/* progress bars */}
        <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5">
          {SLIDES.map((_, n) => (
            <span key={n} className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: s.dark ? "rgba(255,255,255,.3)" : "rgba(23,33,28,.18)" }}>
              <span key={`${i}-${n}`} className="block h-full rounded-full" style={{ background: s.dark ? "#fff" : "var(--green)", width: n < i ? "100%" : n === i ? undefined : "0%", animation: n === i ? `fill ${DURATION}ms linear forwards` : undefined, animationPlayState: paused ? "paused" : "running" }} />
            </span>
          ))}
        </div>
        <div className="absolute inset-x-4 top-7 z-20 flex items-center gap-2.5">
          <span className="gl-logo grid h-9 w-9 place-items-center rounded-full bg-white text-[18px]" style={{ background: "#fff" }}>G</span>
          <div className="text-[13px] font-semibold leading-tight">glowleaf.creatordesk<div className="text-[11px] font-normal opacity-70">{s.tag} of {SLIDES.length}</div></div>
        </div>

        <div className="relative z-10 flex flex-1 flex-col justify-center px-6 pb-4 pt-16"><div key={s.key} className="rise">{s.scene}</div></div>
        <div className="relative z-10 px-6 pb-8">
          <h3 className="serif text-[30px] leading-tight" style={{ color: fg }}>{s.title}</h3>
          <p className="mt-2 text-[14.5px] leading-relaxed opacity-85">{s.text}</p>
          <div className="mt-4 flex items-center gap-1 text-[12px] font-semibold opacity-70">Tap right to continue <ChevronRight size={14} /></div>
        </div>

        {/* tap zones */}
        <button className="absolute inset-y-16 left-0 z-10 w-1/3" onClick={prev} aria-label="Previous" />
        <button className="absolute inset-y-16 right-0 z-10 w-2/3" onClick={next} aria-label="Next" />
      </div>
    </div>
  );
}
