"use client";

import { ArrowRight, Bookmark, CheckCircle2, FileSpreadsheet, Heart, Loader2, Mail, MessageCircle, PlusSquare, Send, Settings as SettingsIcon, Sparkles, UploadCloud } from "lucide-react";
import { Logo, StoryRing } from "./ui";

export function TopBar() {
  return <div className="topbar">Creator Desk · Lock a campaign in a day, not nine · Fees never go past the approved maximum</div>;
}

export function Header({ onSettings, onCreate }: { onSettings: () => void; onCreate: () => void }) {
  const link = "text-sm font-medium transition-colors hover:text-[var(--green)]";
  return (
    <header className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-4">
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          <a className={link} style={{ color: "var(--green)", borderBottom: "2px solid var(--green)", paddingBottom: 2 }} href="#desk">Campaign Desk</a>
          <a className={link} href="#how">How it works</a>
          <a className={link} href="/Glowleaf_Input_Template.xlsx" download>Template</a>
        </nav>
        <Logo className="md:absolute md:left-1/2 md:-translate-x-1/2" />
        <div className="flex items-center gap-2">
          <button className="btn btn-primary btn-sm" onClick={onCreate} aria-label="Create new post"><PlusSquare size={16} /> <span className="hidden sm:inline">Create</span></button>
          <button className="btn btn-ghost btn-sm" onClick={onSettings} aria-label="Email settings"><SettingsIcon size={16} /> <span className="hidden lg:inline">Email settings</span></button>
        </div>
      </div>
    </header>
  );
}

/** A drawn phone showing the tool as an Instagram-style feed. No photography, only brand colours. */
function PhoneMock() {
  const stories = [
    { n: "Priya Sharma", s: "CONFIRMED" }, { n: "Arjun Mehta", s: "COUNTERED" }, { n: "Neha Iyer", s: "INVITED" },
    { n: "Rohan Desai", s: "ESCALATED" }, { n: "Ananya Rao", s: "DECLINED" },
  ];
  return (
    <div className="relative mx-auto w-[292px] rounded-[44px] border-[9px] bg-white shadow-[0_40px_70px_-30px_rgba(30,91,69,.55)] sm:w-[310px]" style={{ borderColor: "var(--ink)" }}>
      <div className="absolute left-1/2 top-0 z-10 h-5 w-24 -translate-x-1/2 rounded-b-2xl" style={{ background: "var(--ink)" }} />
      <div className="overflow-hidden rounded-[34px]">
        <div className="flex items-center justify-between px-4 pb-2 pt-7">
          <span className="gl-logo text-[20px]">Glow<span>leaf</span></span>
          <span className="flex gap-3"><Heart size={19} /><Send size={19} /></span>
        </div>
        <div className="no-scrollbar flex gap-2.5 overflow-hidden px-3 pb-3">
          {stories.map((x) => <StoryRing key={x.n} name={x.n} state={x.s} size={46} label={x.n.split(" ")[0]} />)}
        </div>
        <div className="flex items-center gap-2 px-3 pb-2 text-[12px] font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-full p-[2px]" style={{ background: "linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)" }}><span className="gl-logo grid h-full w-full place-items-center rounded-full bg-white text-[12px]">G</span></span>
          glowleaf.creatordesk
        </div>
        <div className="relative aspect-square overflow-hidden" style={{ background: "linear-gradient(150deg,#eaf5ef,#fdf1ea 60%,#fbe7ee)" }}>
          <span className="absolute -left-10 -top-8 h-44 w-44 rounded-full opacity-70 blur-2xl" style={{ background: "#d3e9de" }} />
          <span className="absolute -bottom-12 -right-8 h-48 w-48 rounded-full opacity-70 blur-2xl" style={{ background: "#f3c3d3" }} />
          <div className="relative grid h-full place-content-center px-6 text-center">
            <div className="eyebrow mx-auto" style={{ fontSize: 9.5, padding: "5px 11px" }}>Glow Serum Launch</div>
            <div className="serif mt-3 text-[30px] leading-[1.05]">Creator deals, locked <em>in a day.</em></div>
            <div className="mx-auto mt-4 flex gap-2 text-[10.5px] font-bold">
              <span className="pill" style={{ background: "var(--mint)", color: "var(--green)" }}>4 confirmed</span>
              <span className="pill" style={{ background: "var(--st-esc-bg)", color: "var(--st-esc-fg)" }}>1 needs you</span>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between px-3 pt-2.5">
          <span className="flex gap-3"><Heart size={20} /><MessageCircle size={20} /><Send size={20} /></span><Bookmark size={20} />
        </div>
        <div className="px-3 pb-4 pt-1.5 text-[12px] leading-snug"><b>6 of 6 resolved</b><br /><b>glowleaf.creatordesk</b> One summary email. Nothing to chase.</div>
      </div>
    </div>
  );
}

export function Hero({ uploading, onCreate }: { uploading: boolean; onCreate: () => void }) {
  return (
    <section className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
      <div className="rise">
        <span className="eyebrow">Creator Desk</span>
        <h1 className="serif mt-6 text-[44px] leading-[1.05] sm:text-[58px]">Creator deals,<br />locked <em>in a day.</em></h1>
        <p className="muted mt-5 max-w-[30rem] text-[17px] leading-relaxed">
          Post one Excel roster like you&rsquo;d post a photo. Every creator is invited, followed up and accounted for, with fees held inside the limits you approved. You hear back once.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" onClick={onCreate} disabled={uploading}>
            {uploading ? <><Loader2 size={18} className="animate-spin" /> Sending invitations…</> : <><PlusSquare size={18} /> Create new post</>}
          </button>
          <a className="btn btn-ghost" href="#how">See the 5 steps</a>
        </div>
        <ul className="mt-9 grid max-w-[30rem] gap-3 text-[14.5px]">
          {["Gemini reads replies written in the creator's own words", "Fee rules live in code, so the AI can never overspend", "Anything unusual goes straight to the brand manager"].map((t) => (
            <li key={t} className="flex items-start gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0" style={{ color: "var(--green-bright)" }} />{t}</li>
          ))}
        </ul>
      </div>

      <div className="relative mx-auto w-full max-w-[520px]">
        <PhoneMock />
        <div className="glass float-a absolute -left-2 top-[54%] hidden w-[210px] p-3.5 sm:block lg:-left-10">
          <div className="muted text-[10.5px] font-bold uppercase tracking-widest">Example · a reply</div>
          <div className="mt-1.5 text-[13px] leading-snug">&ldquo;I&rsquo;d need ₹20,000, I have other offers.&rdquo;</div>
          <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: "var(--st-nego-fg)" }}><Sparkles size={13} /> Max offered once, then a kind no</div>
        </div>
        <div className="glass float-b absolute -right-2 top-[30%] hidden w-[200px] p-3.5 sm:block lg:-right-10">
          <div className="muted text-[10.5px] font-bold uppercase tracking-widest">Example · summary</div>
          <div className="mt-1.5 font-mono text-[11.5px] leading-relaxed">INV-001 | CONFIRMED | 12000<br />INV-002 | DECLINED | -</div>
        </div>
        <div className="glass absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap px-4 py-2.5 text-[13px] font-semibold">
          <Mail size={15} style={{ color: "var(--green)" }} /> One summary email. Nothing to chase.
        </div>
      </div>
    </section>
  );
}

const MARQUEE = ["12 to 15 creators per campaign", "Standard fee offered first", "Never above the approved maximum", "One reminder, never spam", "Opt-outs always respected", "Exclusivity and ad rights go to the manager", "Every email tagged [INV-001]", "Summary within two hours"];

export function Marquee() {
  const items = [...MARQUEE, ...MARQUEE];
  return (
    <div className="marquee" aria-hidden>
      <div className="marquee-track">{items.map((t, i) => (<span key={i} className="flex items-center gap-7">{t}<span className="star">✦</span></span>))}</div>
    </div>
  );
}

export function DropBanner({ uploading, onCreate }: { uploading: boolean; onCreate: () => void }) {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-6">
      <div className="relative overflow-hidden rounded-[28px] p-8 sm:p-10" style={{ background: "var(--cream)" }}>
        <div className="absolute inset-0" style={{ background: "radial-gradient(60% 80% at 15% 20%, var(--mint) 0%, transparent 70%)" }} />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white" style={{ color: "var(--green)" }}><FileSpreadsheet size={26} /></span>
            <div>
              <div className="serif text-[26px]">Ready for the next campaign?</div>
              <div className="muted text-[15px]">Create a new post, or drop an .xlsx anywhere on this page.</div>
            </div>
          </div>
          <button className="btn btn-primary" onClick={onCreate} disabled={uploading}>
            {uploading ? <><Loader2 size={18} className="animate-spin" /> Sending…</> : <><UploadCloud size={17} /> Create new post <ArrowRight size={16} /></>}
          </button>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t" style={{ background: "var(--ink)", color: "#e8efe9" }}>
      <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <div className="gl-logo" style={{ color: "#fff" }}>Glow<span style={{ color: "#7fd1ac" }}>leaf</span></div>
          <p className="serif mt-4 max-w-md text-[24px] leading-snug" style={{ color: "#fff" }}>&ldquo;Good skin comes from gentle care. So does good outreach.&rdquo;</p>
        </div>
        <div className="text-[13.5px] leading-relaxed" style={{ color: "#a9b8af" }}>
          <div className="font-semibold" style={{ color: "#fff" }}>Glowleaf Creator Desk</div>
          Built for Glowleaf Skincare, Mumbai. Next.js, Supabase, Gemini, Gmail and Vercel.
          <div className="mt-3">Styling inspired by glowleafcosmetic.com.</div>
        </div>
      </div>
    </footer>
  );
}
