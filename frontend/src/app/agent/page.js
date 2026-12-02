"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Check, CheckCircle2, Clock3, FileCheck2, FileText, Search, Send, ShieldCheck, UserRound, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import StepTracker from "../../components/StepTracker";
import { getApplications, updateApplicationStatus, verifyDocument } from "../../lib/api";

export default function AgentPage() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [applications, setApplications] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("REVIEW");
  const [toast, setToast] = useState("");
  const [approvedVisaPdfUrl, setApprovedVisaPdfUrl] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const all = await getApplications();
    const queue = all.filter((application) => ["PAID", "ACTION_REQUIRED", "EMBASSY_SUBMITTED"].includes(application.status));
    setApplications(queue);
    if (!selectedId || !queue.some((application) => application.id === selectedId)) {
      setSelectedId(queue[0]?.id || "");
      setSelectedDocumentId(queue[0]?.documents[0]?.id || "");
    }
  }, [selectedId]);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
    if (ready && user && user.role !== "AGENT") router.replace(user.role === "USER" ? "/dashboard" : "/admin");
  }, [ready, user, router]);
  useEffect(() => { refresh().catch((reason) => setError(reason.message || "Could not load the review queue.")); }, [refresh]);

  if (!ready || !user || user.role !== "AGENT") return <div className="mx-auto max-w-6xl px-4 py-24 text-center text-sm text-muted">Opening operations workspace…</div>;

  const filtered = applications.filter((application) => {
    const matchesText = `${application.applicantName} ${application.country}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === "REVIEW" ? ["PAID", "ACTION_REQUIRED"].includes(application.status) : application.status === statusFilter;
    return matchesText && matchesStatus;
  });
  const selected = applications.find((application) => application.id === selectedId);
  const document = selected?.documents.find((item) => item.id === selectedDocumentId) || selected?.documents[0];
  const pendingCount = applications.reduce((sum, application) => sum + application.documents.filter((item) => item.status === "PENDING" || item.status === "REJECTED").length, 0);

  async function reviewDocument(decision) {
    if (decision === "REJECTED" && !rejectionReason.trim()) {
      setRejecting(true);
      return;
    }
    if (!selected || !document) return;
    try {
      await verifyDocument(selected.id, document.id, decision, rejectionReason);
      setRejecting(false);
      setRejectionReason("");
      setToast(decision === "APPROVED" ? `${document.type} approved.` : `${document.type} sent back for an update.`);
      await refresh();
    } catch (reason) {
      setError(reason.message || "Document review could not be saved.");
    }
  }

  async function sendToEmbassy() {
    try {
      await updateApplicationStatus(selected.id, "EMBASSY_SUBMITTED");
      setToast("Application marked as submitted to the embassy.");
      await refresh();
    } catch (reason) {
      setError(reason.message || "Application could not be submitted to the embassy.");
    }
  }

  async function markApproved() {
    try {
      const url = new URL(approvedVisaPdfUrl);
      if (url.protocol !== "https:") throw new Error("Provide an HTTPS URL for the approved visa document.");
      await updateApplicationStatus(selected.id, "APPROVED", url.toString());
      setToast("Visa marked as approved.");
      setApprovedVisaPdfUrl("");
      await refresh();
    } catch (reason) {
      setError(reason.message || "Visa approval could not be saved.");
    }
  }

  return (
    <div className="min-h-[76vh] bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-700"><ShieldCheck size={21} /></span><div><p className="text-xs font-bold uppercase tracking-[.15em] text-amber-700">Wayfare operations</p><h1 className="text-2xl font-black tracking-tight text-ink">Review desk</h1></div></div>
          <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-2.5"><span className="grid h-8 w-8 place-items-center rounded-full bg-white text-xs font-extrabold text-ink shadow-sm">{user.avatar}</span><div><p className="text-xs font-bold text-ink">{user.name}</p><p className="text-[10px] text-muted">Visa operations agent</p></div></div>
        </div>
      </div>

      <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        {toast && <div role="status" className="mb-4 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"><span className="flex items-center gap-2"><Check size={16} />{toast}</span><button aria-label="Dismiss" onClick={() => setToast("")}><X size={15} /></button></div>}
        {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <aside className="overflow-hidden rounded-[24px] border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-4">
              <div className="flex items-center justify-between"><div><h2 className="font-extrabold text-ink">Review queue</h2><p className="mt-1 text-xs text-muted">{pendingCount} documents need attention</p></div><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-sm font-black text-brand-700">{applications.length}</span></div>
              <label className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5"><Search size={15} className="text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Traveler or country" className="w-full bg-transparent text-xs outline-none" /></label>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 outline-none">
                <option value="REVIEW">Needs review</option><option value="EMBASSY_SUBMITTED">Embassy submitted</option><option value="ACTION_REQUIRED">Action required</option>
              </select>
            </div>
            <div className="max-h-[650px] overflow-y-auto p-2">
              {filtered.map((application) => (
                <button key={application.id} onClick={() => { setSelectedId(application.id); setSelectedDocumentId(application.documents[0]?.id || ""); setRejecting(false); }} className={`mb-1 w-full rounded-2xl p-3 text-left transition ${selectedId === application.id ? "bg-blue-50 ring-1 ring-blue-100" : "hover:bg-slate-50"}`}>
                  <div className="flex items-start gap-3"><span className="mt-0.5 text-2xl">{application.flag}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold text-ink">{application.applicantName}</span><span className="mt-0.5 block text-xs text-muted">{application.country} · {application.travelers} traveler{application.travelers === 1 ? "" : "s"}</span><span className="mt-2 flex items-center justify-between"><span className={`rounded-full px-2 py-1 text-[9px] font-extrabold ${application.status === "ACTION_REQUIRED" ? "bg-amber-100 text-amber-800" : application.status === "EMBASSY_SUBMITTED" ? "bg-violet-100 text-violet-800" : "bg-blue-100 text-blue-800"}`}>{application.status.replaceAll("_", " ")}</span><span className="text-[10px] text-slate-400">{application.id.slice(-6)}</span></span></span></div>
                </button>
              ))}
              {filtered.length === 0 && <p className="p-6 text-center text-xs text-muted">No applications in this queue.</p>}
            </div>
          </aside>

          {selected ? (
            <section className="min-w-0 overflow-hidden rounded-[24px] border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-4 sm:px-6 sm:py-5">
                <div className="flex items-center gap-3"><span className="text-3xl">{selected.flag}</span><div><h2 className="font-extrabold text-ink">{selected.applicantName}</h2><p className="mt-1 text-xs text-muted">{selected.country} · {selected.visaType} · {selected.travelDates?.departure} to {selected.travelDates?.return}</p></div></div>
                <div className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600"><UserRound size={14} /> {selected.travelers} traveler{selected.travelers === 1 ? "" : "s"}</div>
              </div>
              <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
                <StepTracker status={selected.status} compact />
              </div>
              <div className="grid min-h-[410px] lg:grid-cols-[1fr_1fr]">
                <div className="border-b border-slate-100 p-4 sm:p-6 lg:border-b-0 lg:border-r">
                  <div className="flex items-center justify-between"><div><h3 className="text-sm font-extrabold text-ink">Traveler documents</h3><p className="mt-1 text-xs text-muted">Select a document to review.</p></div><FileCheck2 size={18} className="text-brand-600" /></div>
                  <div className="mt-4 space-y-2">
                    {selected.documents.map((item) => <button key={item.id} onClick={() => { setSelectedDocumentId(item.id); setRejecting(false); }} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${document?.id === item.id ? "border-blue-200 bg-blue-50/60" : "border-slate-100 hover:border-slate-200"}`}>
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-slate-500"><FileText size={17} /></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-ink">{item.type}</span><span className="mt-0.5 block truncate text-[10px] text-muted">{item.traveler}{item.filename ? ` · ${item.filename}` : ""}</span></span><span className={`rounded-full px-2 py-1 text-[9px] font-extrabold ${item.status === "VERIFIED" ? "bg-emerald-50 text-emerald-700" : item.status === "REJECTED" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{item.status}</span>
                    </button>)}
                  </div>
                  {document && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-muted">
                    <p className="font-bold text-ink">Traveler note</p>
                    <p className="mt-1">{document.rejectionReason || "No previous review notes."}</p>
                  </div>}
                </div>
                <div className="flex flex-col p-4 sm:p-6">
                  <div className="flex items-center justify-between"><div><h3 className="text-sm font-extrabold text-ink">Document viewer</h3><p className="mt-1 text-xs text-muted">{document?.type || "Select a document"}</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">SECURE PREVIEW</span></div>
                  <div className="mt-4 flex min-h-[245px] flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-blue-50/60 p-5">
                    {document?.signedUrl && document.resourceType === "image" ? <img src={document.signedUrl} alt={`${document.type} for ${document.traveler}`} className="max-h-[420px] max-w-full rounded-xl object-contain shadow-card" /> : document?.signedUrl ? <div className="text-center"><FileText size={34} className="mx-auto text-brand-600" /><p className="mt-3 text-sm font-bold text-ink">{document.format?.toUpperCase() || "Document"} ready</p><a href={document.signedUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white">Open secure document</a></div> : <p className="text-sm text-muted">{document ? "Secure preview is unavailable for this document." : "No document selected"}</p>}
                  </div>
                  {rejecting && <label className="mt-4 block text-xs font-bold text-slate-600">Tell the traveler what to fix
                    <textarea rows={2} value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} placeholder="e.g. Please upload a sharper photo with all passport corners visible." className="mt-2 w-full resize-none rounded-xl border border-slate-200 p-3 text-xs font-normal outline-none focus:border-brand-400" />
                  </label>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selected.status !== "EMBASSY_SUBMITTED" && document && document.status !== "VERIFIED" && <>
                      <button onClick={() => reviewDocument("REJECTED")} className="flex-1 rounded-xl border border-rose-200 px-3 py-2.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-50">{rejecting ? "Send back" : "Request update"}</button>
                      <button onClick={() => reviewDocument("APPROVED")} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700"><Check size={14} /> Approve document</button>
                    </>}
                    {selected.status === "PAID" && selected.documents.length > 0 && selected.documents.every((item) => item.status === "VERIFIED") && <button onClick={sendToEmbassy} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"><Send size={14} /> Mark embassy submitted</button>}
                    {selected.status === "EMBASSY_SUBMITTED" && <>
                      <label className="w-full text-xs font-bold text-slate-600">Approved visa PDF HTTPS URL<input type="url" required value={approvedVisaPdfUrl} onChange={(event) => setApprovedVisaPdfUrl(event.target.value)} placeholder="https://secure.example/visa.pdf" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-brand-400" /></label>
                      <button onClick={markApproved} disabled={!approvedVisaPdfUrl} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-50"><CheckCircle2 size={15} /> Mark visa approved</button>
                    </>}
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-400"><Clock3 size={12} /> Promised by {selected.promisedDeliveryDate ? new Date(selected.promisedDeliveryDate).toLocaleDateString() : "not set"}</p>
                </div>
              </div>
            </section>
          ) : <div className="grid min-h-96 place-items-center rounded-[24px] border border-slate-200 bg-white p-8 text-center"><div><AlertCircle size={30} className="mx-auto text-slate-300" /><p className="mt-3 font-bold text-ink">Your queue is clear.</p><p className="mt-1 text-sm text-muted">No applications need review right now.</p></div></div>}
        </div>
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-xs leading-5 text-slate-600"><ShieldCheck size={16} className="shrink-0 text-brand-600" /><span><strong className="text-ink">Careful by design.</strong> Review documents against the traveler&apos;s checklist. Every decision is saved to the application timeline.</span><ArrowRight size={14} className="ml-auto shrink-0 text-brand-600" /></div>
      </div>
    </div>
  );
}
