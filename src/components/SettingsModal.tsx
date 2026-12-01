"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function SettingsModal({ onClose, notify }: { onClose: () => void; notify: (k: "ok" | "err", t: string) => void }) {
  const [s, setS] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { fetch("/api/settings").then((r) => r.json()).then(setS); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function save() {
    setSaving(true);
    const r = await fetch("/api/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(s) });
    const j = await r.json();
    setSaving(false);
    if (r.ok) { notify("ok", "Settings saved. New emails use them straight away."); onClose(); } else notify("err", j.error || "Could not save");
  }

  const field = (k: string, label: string, hint?: string, type = "text") => (
    <label className="block">
      <span className="mb-1.5 block text-[13.5px] font-semibold">{label}</span>
      <input className="gl-input" type={type} value={s?.[k] ?? ""} onChange={(e) => setS({ ...s, [k]: type === "number" ? Number(e.target.value) : e.target.value })} />
      {hint && <span className="muted mt-1 block text-[12px]">{hint}</span>}
    </label>
  );

  return (
    <div className="fadein fixed inset-0 z-50 grid place-items-center bg-[rgba(23,33,28,.45)] p-4" onClick={onClose}>
      <div className="gl-card rise w-full max-w-md p-7 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Email settings">
        <div className="mb-5 flex items-center justify-between">
          <div className="serif text-[28px]">Email <em>settings</em></div>
          <button className="btn btn-ghost btn-sm !px-2.5" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {!s ? <div className="skeleton h-56" /> : (
          <div className="space-y-4">
            {field("from_name", "Sender name")}
            {field("redirect_to", "Demo redirect (optional)", "If set, every outgoing email goes to this address instead. Handy for safe demos.")}
            <div className="grid grid-cols-2 gap-3">
              {field("reminder_after_minutes", "Remind after (min)", undefined, "number")}
              {field("final_after_minutes", "Give up after (min)", "Counted after the reminder.", "number")}
            </div>
            <p className="muted rounded-xl p-3 text-[12.5px] leading-relaxed" style={{ background: "var(--mint)" }}>
              Emails are sent from the connected Gmail account, and creator replies are read from the same inbox.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={save} disabled={saving}>{saving && <Loader2 size={15} className="animate-spin" />} Save</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
