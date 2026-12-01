/* eslint-disable @typescript-eslint/no-explicit-any */
export type Inv = any;
export type Msg = any;
export type Batch = any;

export const inr = (n: number | string) => "₹" + Number(n).toLocaleString("en-IN");

export function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}

export function duration(ms: number) {
  const m = ms / 60000;
  if (m < 1) return "under a minute";
  if (m < 60) return `${Math.round(m)} min`;
  const h = m / 60;
  if (h < 24) return `${h.toFixed(1)} h`;
  return `${(h / 24).toFixed(1)} days`;
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

export type StateKey = "INVITED" | "COUNTERED" | "CLARIFYING" | "CONFIRMED" | "DECLINED" | "NO_RESPONSE" | "ESCALATED";

export const STATE: Record<string, { label: string; bg: string; fg: string; live?: boolean; hint: string }> = {
  INVITED: { label: "Awaiting reply", bg: "var(--st-wait-bg)", fg: "var(--st-wait-fg)", live: true, hint: "Invitation sent" },
  COUNTERED: { label: "Counter sent", bg: "var(--st-nego-bg)", fg: "var(--st-nego-fg)", live: true, hint: "Offered the approved maximum" },
  CLARIFYING: { label: "Clarifying", bg: "var(--st-nego-bg)", fg: "var(--st-nego-fg)", live: true, hint: "Asked once for a clear answer" },
  CONFIRMED: { label: "Confirmed", bg: "var(--st-ok-bg)", fg: "var(--st-ok-fg)", hint: "Deal agreed" },
  ESCALATED: { label: "Needs you", bg: "var(--st-esc-bg)", fg: "var(--st-esc-fg)", hint: "Waiting for the manager" },
  DECLINED: { label: "Declined", bg: "var(--st-no-bg)", fg: "var(--st-no-fg)", hint: "Closed politely" },
  NO_RESPONSE: { label: "No response", bg: "var(--st-none-bg)", fg: "var(--st-none-fg)", hint: "One reminder, then closed" },
};

export const COLUMNS: { key: string; title: string; sub: string; states: string[] }[] = [
  { key: "wait", title: "Awaiting reply", sub: "Invited, not answered yet", states: ["INVITED"] },
  { key: "nego", title: "Negotiating", sub: "Counter or clarification sent", states: ["COUNTERED", "CLARIFYING"] },
  { key: "ok", title: "Confirmed", sub: "Deals locked", states: ["CONFIRMED"] },
  { key: "esc", title: "Needs you", sub: "Manager decision required", states: ["ESCALATED"] },
  { key: "closed", title: "Closed", sub: "Declined or no response", states: ["DECLINED", "NO_RESPONSE"] },
];

export const LIVE = ["INVITED", "COUNTERED", "CLARIFYING"];
export const isLive = (s: string) => LIVE.includes(s);

/* Product imagery from glowleafcosmetic.com, used to give each campaign a face. */
export const IMG = {
  night: "/brand/night-hero.webp",
  nightOpen: "/brand/night-open.webp",
  serum: "/brand/serum-lifestyle.webp",
  facewash: "/brand/facewash-lifestyle.webp",
  day: "/brand/day-lifestyle.webp",
  banner: "/brand/brighter-glow.webp",
  serumPack: "/brand/serum-pack.webp",
  facewashPack: "/brand/facewash-pack.webp",
};

export function productFor(campaign: string): { name: string; img: string; blurb: string } {
  const c = (campaign || "").toLowerCase();
  if (/serum|vitamin|vit c/.test(c)) return { name: "Vitamin C 10% Face Serum", img: IMG.serum, blurb: "Real Vitamin C for a brighter you" };
  if (/face\s?wash|cleans/.test(c)) return { name: "Bridal Pearl Facewash", img: IMG.facewash, blurb: "Start fresh, stay soft" };
  if (/day|spf|miracle|sun/.test(c)) return { name: "Miracle Day Cream SPF 30", img: IMG.day, blurb: "Moisture and SPF 30, in one step" };
  return { name: "Bridal Pearl Night Repair Cream", img: IMG.night, blurb: "Bridal glow, every single night" };
}

/** Plain-English sentence for one email event, for the live activity feed. */
export function describe(m: Msg, nameOf: (id: string) => string): string {
  const who = m.invitation_id ? nameOf(m.invitation_id) : "";
  if (m.direction === "in") {
    const a = m.analysis;
    const what = a ? ({ accept: "said yes", decline: "said no", negotiate: "asked for a different fee", unclear: "sent an unclear reply", opt_out: "asked to stop emails" } as any)[a.intent] ?? "replied" : "replied";
    const extra = a?.special_requests?.length ? ` and mentioned ${a.special_requests.map((s: string) => (s === "ad_usage" ? "ad usage" : s)).join(", ")}` : "";
    return `${who} ${what}${a?.amount ? ` (${inr(a.amount)})` : ""}${extra}`;
  }
  switch (m.kind) {
    case "invite": return `Invitation sent to ${who}`;
    case "reminder": return `Reminder sent to ${who}`;
    case "counter": return `Offered ${who} the approved maximum`;
    case "clarify": return `Asked ${who} to clarify`;
    case "confirmation": return `Confirmed the deal with ${who}`;
    case "decline": return `Closed politely with ${who}`;
    case "holding": return `Told ${who} the manager will reply`;
    case "escalation": return `Escalated ${who} to the manager`;
    case "summary": return "Summary emailed to the manager";
    case "rejection": return "Rejection notice emailed to the manager";
    default: return `Email sent to ${who}`;
  }
}
