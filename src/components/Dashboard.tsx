"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import type { Batch, Inv, Msg } from "@/lib/brand";
import { DropBanner, Footer, Header, Hero, Marquee, TopBar } from "./Brandshell";
import { DeskTabs, Profile, RejectedView, StoriesBar } from "./Workspace";
import { StoriesRow } from "./Stories";
import { Composer } from "./Composer";
import { Drawer } from "./Drawer";
import { SettingsModal } from "./SettingsModal";

type Detail = { batch: Batch; invitations: Inv[]; messages: Msg[] };

export default function Dashboard() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [composer, setComposer] = useState<{ file: File | null } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const dragDepth = useRef(0);

  const notify = useCallback((kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadList = useCallback(async () => {
    try {
      const r = await fetch("/api/batches", { cache: "no-store" });
      const j = await r.json();
      setBatches(j.batches ?? []);
      setActiveId((cur) => (cur && j.batches?.some((b: Batch) => b.id === cur) ? cur : j.batches?.[0]?.id ?? null));
    } catch { /* keep what we have */ } finally { setLoadingList(false); }
  }, []);

  const loadDetail = useCallback(async (id: string | null) => {
    if (!id) return setDetail(null);
    try {
      const r = await fetch(`/api/batches/${id}`, { cache: "no-store" });
      if (r.ok) setDetail(await r.json());
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadDetail(activeId); }, [activeId, loadDetail]);
  useEffect(() => {
    const t = setInterval(() => { loadList(); loadDetail(activeId); }, 4000);
    return () => clearInterval(t);
  }, [activeId, loadList, loadDetail]);
  useEffect(() => {
    // Keeps timers moving while the page is open (the Supabase scheduler does it when it is closed).
    const t = setInterval(() => fetch("/api/tick", { method: "POST", headers: { "x-dashboard": "1" } }).catch(() => {}), 30000);
    return () => clearInterval(t);
  }, []);

  /** Sends the roster for real. Resolves true when invitations went out. */
  const upload = useCallback(async (file: File): Promise<boolean> => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/campaigns", { method: "POST", body: fd });
      const j = await r.json();
      if (j.batchId) { setActiveId(j.batchId); setOpenId(null); }
      await loadList();
      if (j.batchId) await loadDetail(j.batchId);
      if (j.ok) notify("ok", `Posted. ${j.invitations} invitation${j.invitations === 1 ? "" : "s"} sent.`);
      else notify("err", "File rejected. Nothing was sent to creators.");
      setTimeout(() => document.getElementById("desk")?.scrollIntoView({ behavior: "smooth" }), 250);
      return !!j.ok;
    } catch {
      notify("err", "Could not reach the server. Please try again.");
      return false;
    } finally {
      setUploading(false);
    }
  }, [loadDetail, loadList, notify]);

  // whole-page drag and drop opens the "new post" flow with the file already chosen
  useEffect(() => {
    const enter = (e: DragEvent) => { if (e.dataTransfer?.types?.includes("Files")) { dragDepth.current++; setDragging(true); } };
    const leave = () => { dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false); };
    const over = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => { e.preventDefault(); dragDepth.current = 0; setDragging(false); const f = e.dataTransfer?.files?.[0]; if (f) setComposer({ file: f }); };
    window.addEventListener("dragenter", enter); window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over); window.addEventListener("drop", drop);
    return () => { window.removeEventListener("dragenter", enter); window.removeEventListener("dragleave", leave); window.removeEventListener("dragover", over); window.removeEventListener("drop", drop); };
  }, []);

  const create = () => setComposer({ file: null });
  const hasCampaigns = batches.length > 0;
  const openInv = detail?.invitations.find((i) => i.id === openId) ?? null;
  const rejected = detail?.batch.status === "rejected";

  return (
    <div>
      <TopBar />
      <Header onSettings={() => setShowSettings(true)} onCreate={create} />

      {loadingList ? (
        <div className="mx-auto max-w-[1240px] space-y-5 px-5 py-16"><div className="skeleton h-[360px]" /><div className="skeleton h-[220px]" /></div>
      ) : !hasCampaigns ? (
        <>
          <Hero uploading={uploading} onCreate={create} />
          <Marquee />
        </>
      ) : (
        <section id="desk" className="mx-auto max-w-[1240px] scroll-mt-24 space-y-6 px-5 py-8">
          <Profile batch={detail?.batch ?? null} invs={detail?.invitations ?? []} batches={batches} activeId={activeId}
            onSelect={(id) => { setActiveId(id); setOpenId(null); }} onCreate={create} />
          {!detail ? (
            <div className="space-y-5"><div className="skeleton h-[120px]" /><div className="skeleton h-[300px]" /></div>
          ) : rejected ? (
            <RejectedView batch={detail.batch} messages={detail.messages} />
          ) : (
            <>
              <StoriesBar invs={detail.invitations} onOpen={(i) => setOpenId(i.id)} />
              <DeskTabs invs={detail.invitations} messages={detail.messages} onOpen={(i) => setOpenId(i.id)} />
            </>
          )}
        </section>
      )}

      {hasCampaigns && <DropBanner uploading={uploading} onCreate={create} />}
      <StoriesRow />
      <Footer />

      {composer && <Composer initialFile={composer.file} onClose={() => setComposer(null)} onShare={upload} />}
      {openInv && detail && (
        <Drawer inv={openInv} messages={detail.messages.filter((m) => m.invitation_id === openInv.id)}
          onClose={() => setOpenId(null)} onChanged={() => { loadDetail(activeId); loadList(); }} notify={notify} />
      )}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} notify={notify} />}

      {dragging && !composer && (
        <div className="fadein pointer-events-none fixed inset-0 z-[60] grid place-items-center p-6" style={{ background: "rgba(234,245,239,.92)" }}>
          <div className="gl-card rise flex flex-col items-center px-14 py-12 text-center" style={{ borderStyle: "dashed", borderWidth: 2, borderColor: "var(--green-bright)" }}>
            <FileSpreadsheet size={40} style={{ color: "var(--green)" }} />
            <div className="serif mt-4 text-[30px]">Drop to create a new post</div>
            <div className="muted mt-1 text-[14px]">You&rsquo;ll see a preview before anything is sent.</div>
          </div>
        </div>
      )}

      {toast && (
        <div className="rise fixed bottom-6 left-1/2 z-[90] max-w-[92vw] -translate-x-1/2 rounded-full px-6 py-3.5 text-[14.5px] font-semibold text-white shadow-xl"
          style={{ background: toast.kind === "ok" ? "linear-gradient(135deg,#2f8a66,#1e5b45)" : "linear-gradient(135deg,#c06285,#a2365e)" }} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
