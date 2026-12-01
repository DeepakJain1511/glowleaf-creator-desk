"use client";

import Link from "next/link";
import { STATE, initials, inr } from "@/lib/brand";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link className={`gl-logo ${className}`} href="/" aria-label="Glowleaf Creator Desk home">
      Glow<span>leaf</span>
    </Link>
  );
}

export function StatusPill({ state }: { state: string }) {
  const s = STATE[state] ?? STATE.INVITED;
  return (
    <span className="pill" style={{ background: s.bg, color: s.fg }}>
      {s.live && <span className="dot-live" />}
      {s.label}
    </span>
  );
}

export function Avatar({ name, state, size = 40 }: { name: string; state: string; size?: number }) {
  const s = STATE[state] ?? STATE.INVITED;
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full font-semibold"
      style={{ width: size, height: size, background: s.bg, color: s.fg, fontSize: size * 0.36 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/** Circular progress ring: how many invitations are dealt with. */
export function Ring({ value, total }: { value: number; total: number }) {
  const r = 46, c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <div className="relative grid h-[116px] w-[116px] place-items-center" role="img" aria-label={`${value} of ${total} resolved`}>
      <svg viewBox="0 0 116 116" className="absolute inset-0 -rotate-90">
        <circle cx="58" cy="58" r={r} fill="none" stroke="var(--mint)" strokeWidth="10" />
        <circle cx="58" cy="58" r={r} fill="none" stroke="url(#g)" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset .8s ease" }} />
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2f8a66" />
            <stop offset="100%" stopColor="#1e5b45" />
          </linearGradient>
        </defs>
      </svg>
      <div className="text-center">
        <div className="serif text-[28px] leading-none">{value}<span className="muted text-base">/{total}</span></div>
        <div className="muted mt-1 text-[11px] font-semibold uppercase tracking-widest">resolved</div>
      </div>
    </div>
  );
}

/**
 * The fee guardrail: a ruler from the standard fee to the approved maximum.
 * A marker shows the current offer or the agreed fee, so it is obvious nothing goes past the cap.
 */
export function FeeRuler({ std, max, value, label, compact = false }: { std: number; max: number; value?: number | null; label?: string; compact?: boolean }) {
  const lo = Math.min(std, value ?? std) * 0.9;
  const hi = Math.max(max, value ?? max) * 1.08;
  const pos = (n: number) => `${Math.min(100, Math.max(0, ((n - lo) / (hi - lo)) * 100))}%`;
  const over = value != null && value > max;
  return (
    <div className={compact ? "" : "py-1"}>
      <div className="relative h-2.5 rounded-full" style={{ background: "var(--line)" }}>
        <div className="absolute inset-y-0 rounded-full" style={{ left: pos(std), width: `calc(${pos(max)} - ${pos(std)})`, background: "linear-gradient(90deg,var(--mint-deep),var(--green-bright))" }} />
        <span className="absolute -top-1 h-[18px] w-[3px] rounded" style={{ left: pos(max), background: "var(--rose)" }} title="Approved maximum" />
        {value != null && (
          <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow"
            style={{ left: pos(value), background: over ? "var(--rose)" : "var(--green)", transition: "left .5s ease" }} title={label} />
        )}
      </div>
      {!compact && (
        <div className="mt-2 flex justify-between text-[11.5px] font-semibold muted">
          <span>Standard {inr(std)}</span>
          <span style={{ color: "var(--rose)" }}>Approved max {inr(max)}</span>
        </div>
      )}
    </div>
  );
}
