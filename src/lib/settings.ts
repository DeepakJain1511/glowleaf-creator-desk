import { q } from "./db";

export type Settings = {
  from_address: string;
  from_name: string;
  reply_to: string;
  redirect_to: string;
  reminder_after_minutes: number;
  final_after_minutes: number;
};

const DEFAULTS: Settings = {
  from_address: "onboarding@resend.dev",
  from_name: "Glowleaf Creator Team",
  reply_to: "",
  redirect_to: "",
  reminder_after_minutes: 30,
  final_after_minutes: 60,
};

export async function getSettings(): Promise<Settings> {
  const rows = await q<{ key: string; value: string }>("select key, value from settings");
  const m: Record<string, string> = {};
  rows.forEach((r) => (m[r.key] = r.value));
  return {
    from_address: m.from_address || DEFAULTS.from_address,
    from_name: m.from_name || DEFAULTS.from_name,
    reply_to: m.reply_to ?? "",
    redirect_to: m.redirect_to ?? "",
    reminder_after_minutes: Number(m.reminder_after_minutes) || DEFAULTS.reminder_after_minutes,
    final_after_minutes: Number(m.final_after_minutes) || DEFAULTS.final_after_minutes,
  };
}

export async function saveSettings(patch: Record<string, string | number | undefined>) {
  for (const [k, v] of Object.entries(patch)) {
    if (!(k in DEFAULTS) || v === undefined) continue;
    await q(
      "insert into settings(key,value,updated_at) values ($1,$2,now()) on conflict (key) do update set value=excluded.value, updated_at=now()",
      [k, String(v)],
    );
  }
}
