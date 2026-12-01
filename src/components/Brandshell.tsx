"use client";

import { ArrowRight, CheckCircle2, Download, FileSpreadsheet, Loader2, Mail, Settings as SettingsIcon, Sparkles, UploadCloud } from "lucide-react";
import { IMG } from "@/lib/brand";
import { Logo } from "./ui";

export function TopBar() {
  return (
    <div className="topbar">
      Creator Desk · Lock a campaign in a day, not nine · Fees never go past the approved maximum
    </div>
  );
}

export function Header({ onSettings, hasCampaigns }: { onSettings: () => void; hasCampaigns: boolean }) {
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
          {hasCampaigns && (
            <a className="btn btn-ghost btn-sm hidden sm:inline-flex" href="#desk">Open desk</a>
          )}
          <button className="btn btn-ghost btn-sm" onClick={onSettings} aria-label="Email settings">
            <SettingsIcon size={16} /> <span className="hidden sm:inline">Email settings</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function Hero({ uploading, onPick }: { uploading: boolean; onPick: () => void }) {
  return (
    <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
      <div className="rise">
        <span className="eyebrow">Creator Desk</span>
        <h1 className="serif mt-6 text-[44px] leading-[1.05] sm:text-[58px]">
          Creator deals,<br />locked <em>in a day.</em>
        </h1>
        <p className="muted mt-5 max-w-[30rem] text-[17px] leading-relaxed">
          Upload one Excel roster. Every creator is invited, followed up and accounted for, with fees held inside the limits you approved.
          You hear back once.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" onClick={onPick} disabled={uploading}>
            {uploading ? <><Loader2 size={18} className="animate-spin" /> Sending invitations…</> : <><UploadCloud size={18} /> Upload creator roster</>}
          </button>
          <a className="btn btn-ghost" href="/Glowleaf_Input_Template.xlsx" download><Download size={16} /> Get the template</a>
        </div>
        <ul className="mt-9 grid max-w-[30rem] gap-3 text-[14.5px]">
          {["Gemini reads replies written in the creator's own words", "Fee rules live in code, so the AI can never overspend", "Anything unusual goes straight to the brand manager"].map((t) => (
            <li key={t} className="flex items-start gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0" style={{ color: "var(--green-bright)" }} />{t}</li>
          ))}
        </ul>
      </div>

      <div className="relative mx-auto w-full max-w-[520px] lg:max-w-none">
        <div className="img-card rise" style={{ aspectRatio: "4 / 4.6" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG.night} alt="Glowleaf Bridal Pearl Night Repair Cream on marble with pearls" className="h-full w-full object-cover" />
        </div>
        <div className="glass float-a absolute -left-3 top-10 w-[230px] p-3.5 sm:-left-8">
          <div className="muted text-[10.5px] font-bold uppercase tracking-widest">Example · reply read by Gemini</div>
          <div className="mt-1.5 text-[13px] leading-snug">&ldquo;I&rsquo;d need ₹20,000, I have other offers.&rdquo;</div>
          <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: "var(--st-nego-fg)" }}><Sparkles size={13} /> Offered the max once, then a polite no</div>
        </div>
        <div className="glass float-b absolute -right-2 bottom-24 w-[210px] p-3.5 sm:-right-6">
          <div className="muted text-[10.5px] font-bold uppercase tracking-widest">Example · summary</div>
          <div className="mt-1.5 font-mono text-[12px] leading-relaxed">INV-001 | CONFIRMED | 12000<br />INV-002 | DECLINED | -</div>
        </div>
        <div className="glass absolute bottom-6 left-4 flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold">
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
      <div className="marquee-track">
        {items.map((t, i) => (<span key={i} className="flex items-center gap-7">{t}<span className="star">✦</span></span>))}
      </div>
    </div>
  );
}

const STEPS = [
  { tag: "Upload", title: "Drop in the roster", text: "One Excel file with creators and invitations. We check it first, and send nothing if it is wrong.", img: IMG.facewash },
  { tag: "Invite", title: "Everyone is emailed", text: "Each creator gets the standard fee and the deliverables. Replies are read the moment they arrive.", img: IMG.serum },
  { tag: "Negotiate", title: "Fees stay in range", text: "Up to the approved maximum is fine. Above it, one counter, then a kind no.", img: IMG.day },
  { tag: "Summarise", title: "You hear back once", text: "One summary email, one line per invitation. Escalations arrive on their own.", img: IMG.night },
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-[1240px] px-5 py-16">
      <span className="eyebrow">The routine</span>
      <h2 className="serif mt-5 text-[38px] leading-tight sm:text-[46px]">Four steps. <em>Zero chasing.</em></h2>
      <p className="muted mt-3 max-w-xl text-[16px]">From upload to a clear answer for every creator, without the manager reading a single thread.</p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <div key={s.tag} className="gl-card group overflow-hidden transition-shadow hover:shadow-[0_24px_50px_-28px_rgba(30,91,69,.5)]">
            <div className="relative aspect-[4/3] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <span className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white text-sm font-bold" style={{ color: "var(--green)" }}>{i + 1}</span>
            </div>
            <div className="p-5">
              <div className="text-[11.5px] font-bold uppercase tracking-[.2em]" style={{ color: "var(--rose)" }}>{s.tag}</div>
              <h3 className="serif mt-1.5 text-[22px]">{s.title}</h3>
              <p className="muted mt-2 text-[14.5px] leading-relaxed">{s.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DropBanner({ uploading, onPick }: { uploading: boolean; onPick: () => void }) {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-6">
      <div className="relative overflow-hidden rounded-[28px] p-8 sm:p-10" style={{ background: "var(--cream)" }}>
        <div className="absolute inset-0 -z-0" style={{ background: "radial-gradient(60% 80% at 15% 20%, var(--mint) 0%, transparent 70%)" }} />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white" style={{ color: "var(--green)" }}><FileSpreadsheet size={26} /></span>
            <div>
              <div className="serif text-[26px]">Ready for the next campaign?</div>
              <div className="muted text-[15px]">Drop an .xlsx anywhere on this page, or choose a file.</div>
            </div>
          </div>
          <button className="btn btn-primary" onClick={onPick} disabled={uploading}>
            {uploading ? <><Loader2 size={18} className="animate-spin" /> Sending…</> : <>Upload roster <ArrowRight size={16} /></>}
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
          <p className="serif mt-4 max-w-md text-[24px] leading-snug" style={{ color: "#fff" }}>
            &ldquo;Good skin comes from gentle care. So does good outreach.&rdquo;
          </p>
        </div>
        <div className="text-[13.5px] leading-relaxed" style={{ color: "#a9b8af" }}>
          <div className="font-semibold" style={{ color: "#fff" }}>Glowleaf Creator Desk</div>
          Built for Glowleaf Skincare, Mumbai. Next.js, Supabase, Gemini, Gmail and Vercel.
          <div className="mt-3">Product photography and brand styling from glowleafcosmetic.com.</div>
        </div>
      </div>
    </footer>
  );
}
