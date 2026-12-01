import * as XLSX from "xlsx";

export type Creator = {
  creator_id: string; name: string; email: string; niche: string;
  standard_fee: number; max_fee: number;
};
export type Invitation = {
  invite_id: string; creator_id: string; campaign: string; deliverables: string;
  post_deadline: string; manager_email: string;
};
export type ParseResult =
  | { ok: true; creators: Creator[]; invitations: Invitation[] }
  | { ok: false; errors: string[]; managerEmails: string[] };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const norm = (s: unknown) => String(s ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

function fmtDate(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return str(v);
}

function sheetRows(wb: XLSX.WorkBook, wanted: string) {
  const name = wb.SheetNames.find((n) => norm(n) === wanted);
  if (!name) return null;
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[name], { defval: "", raw: true });
  return rows.map((r) => {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(r)) o[norm(k)] = r[k];
    return o;
  });
}

export function parseWorkbook(buf: Buffer): ParseResult {
  const errors: string[] = [];
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buf, { type: "buffer", cellDates: true });
  } catch {
    return { ok: false, errors: ["The uploaded file is not a readable Excel (.xlsx) workbook."], managerEmails: [] };
  }

  const cRows = sheetRows(wb, "creators");
  const iRows = sheetRows(wb, "invitations");
  if (!cRows) errors.push('Missing sheet: "Creators". The workbook must contain a sheet named Creators.');
  if (!iRows) errors.push('Missing sheet: "Invitations". The workbook must contain a sheet named Invitations.');

  const managerEmails = new Set<string>();
  if (iRows) for (const r of iRows) { const m = str(r.manager_email); if (EMAIL.test(m)) managerEmails.add(m); }
  if (!cRows || !iRows) return { ok: false, errors, managerEmails: [...managerEmails] };

  const needC = ["creator_id", "name", "email", "niche", "standard_fee", "max_fee"];
  const needI = ["invite_id", "creator_id", "campaign", "deliverables", "post_deadline", "manager_email"];
  const hasC = cRows[0] ? Object.keys(cRows[0]) : needC;
  const hasI = iRows[0] ? Object.keys(iRows[0]) : needI;
  const missC = needC.filter((c) => !hasC.includes(c));
  const missI = needI.filter((c) => !hasI.includes(c));
  if (missC.length) errors.push(`Creators sheet is missing column(s): ${missC.join(", ")}.`);
  if (missI.length) errors.push(`Invitations sheet is missing column(s): ${missI.join(", ")}.`);
  if (cRows.length === 0) errors.push("Creators sheet has no rows.");
  if (iRows.length === 0) errors.push("Invitations sheet has no rows.");
  if (errors.length) return { ok: false, errors, managerEmails: [...managerEmails] };

  const creators: Creator[] = [];
  const seenC = new Set<string>();
  cRows.forEach((r, i) => {
    const row = i + 2;
    const id = str(r.creator_id);
    if (!id) { errors.push(`Creators row ${row}: creator_id is empty.`); return; }
    if (seenC.has(id)) errors.push(`Creators row ${row}: duplicate creator_id ${id}.`);
    seenC.add(id);
    const email = str(r.email);
    if (!email) errors.push(`Creators row ${row} (${id}): creator has no email address.`);
    else if (!EMAIL.test(email)) errors.push(`Creators row ${row} (${id}): "${email}" is not a valid email address.`);
    const std = Number(r.standard_fee), max = Number(r.max_fee);
    if (!isFinite(std) || std <= 0 || str(r.standard_fee) === "") errors.push(`Creators row ${row} (${id}): standard_fee must be a positive number.`);
    if (!isFinite(max) || max <= 0 || str(r.max_fee) === "") errors.push(`Creators row ${row} (${id}): max_fee must be a positive number.`);
    if (isFinite(std) && isFinite(max) && max < std) errors.push(`Creators row ${row} (${id}): max_fee (${max}) is lower than standard_fee (${std}).`);
    creators.push({ creator_id: id, name: str(r.name) || id, email, niche: str(r.niche), standard_fee: std, max_fee: max });
  });

  const invitations: Invitation[] = [];
  const seenI = new Set<string>();
  iRows.forEach((r, i) => {
    const row = i + 2;
    const id = str(r.invite_id);
    if (!id) { errors.push(`Invitations row ${row}: invite_id is empty.`); return; }
    if (seenI.has(id)) errors.push(`Invitations row ${row}: duplicate invite_id ${id}.`);
    seenI.add(id);
    const cid = str(r.creator_id);
    if (!cid) errors.push(`Invitations row ${row} (${id}): creator_id is empty.`);
    else if (!seenC.has(cid)) errors.push(`Invitations row ${row} (${id}): creator ${cid} is not on the Creators list.`);
    const mgr = str(r.manager_email);
    if (!mgr) errors.push(`Invitations row ${row} (${id}): no manager email.`);
    else if (!EMAIL.test(mgr)) errors.push(`Invitations row ${row} (${id}): manager email "${mgr}" is not valid.`);
    if (!str(r.campaign)) errors.push(`Invitations row ${row} (${id}): campaign is empty.`);
    invitations.push({
      invite_id: id, creator_id: cid, campaign: str(r.campaign), deliverables: str(r.deliverables),
      post_deadline: fmtDate(r.post_deadline), manager_email: mgr,
    });
  });

  if (errors.length) return { ok: false, errors, managerEmails: [...managerEmails] };
  return { ok: true, creators, invitations };
}
