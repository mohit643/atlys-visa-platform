"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowDownToLine, ArrowRight, BadgeCheck, CalendarDays, Check, CircleHelp, Clock3, FileText, Plane, Plus, ShieldCheck, Sparkles, Upload, X } from "lucide-react";
import StepTracker from "../../components/StepTracker";
import { useAuth } from "../../context/AuthContext";
import { claimRefund, getApplications, updateApplication, uploadDocument } from "../../lib/api";

const statusStyles = {
  PAID: "bg-blue-50 text-brand-700",
  ACTION_REQUIRED: "bg-amber-50 text-amber-700",
  EMBASSY_SUBMITTED: "bg-violet-50 text-violet-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-rose-50 text-rose-700",
  REFUND_REQUESTED: "bg-orange-50 text-orange-700",
  REFUNDED: "bg-slate-100 text-slate-600",
  DRAFT: "bg-slate-100 text-slate-600"
};

export default function DashboardPage() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resubmitTarget, setResubmitTarget] = useState(null);
  const [replacementFile, setReplacementFile] = useState(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!user) return;
    setApplications(await getApplications(user.id, user.name));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
    if (ready && user && user.role !== "USER") router.replace(user.role === "AGENT" ? "/agent" : "/admin");
  }, [ready, user, router]);

  useEffect(() => { refresh().catch((reason) => { setError(reason.message || "Could not load applications."); setLoading(false); }); }, [refresh]);

  async function submitReplacement() {
    if (!replacementFile || !resubmitTarget) return;
    try {
      const uploaded = await uploadDocument(replacementFile);
      await updateApplication(resubmitTarget.id, {
        documents: [{
          travelerIndex: resubmitTarget.document.travelerIndex,
          type: resubmitTarget.document.type,
          publicId: uploaded.publicId
        }]
      });
      setResubmitTarget(null);
      setReplacementFile(null);
      setToast("Your document is back in review.");
      await refresh();
    } catch (reason) {
      setError(reason.message || "The replacement could not be uploaded.");
    }
  }

  async function requestRefund(application) {
    try {
      await claimRefund(application.id);
      setToast("Your 100% refund request has been submitted.");
      await refresh();
    } catch (reason) {
      setError(reason.message || "The refund request could not be submitted.");
    }
  }

  if (!ready || !user || user.role !== "USER") {
    return <div className="mx-auto max-w-5xl px-4 py-24 text-center text-sm font-semibold text-muted">Loading your dashboard…</div>;
  }

  const active = applications.filter((application) => !["APPROVED", "REFUNDED", "REJECTED"].includes(application.status));
  const past = applications.filter((application) => ["APPROVED", "REFUNDED", "REJECTED"].includes(application.status));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-600">Your Wayfare</p>
          <h1 className="mt-1 text-3xl font-black tracking-[-.05em] text-ink sm:text-4xl">Hey, {user.name.split(" ")[0]} <span aria-hidden="true">✈️</span></h1>
          <p className="mt-2 text-sm text-muted">Your next trip is getting closer. Here&apos;s where things stand.</p>
        </div>
        <Link href="/#destinations" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700"><Plus size={16} /> Start a new application</Link>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        {[
          [Plane, "Trips in progress", active.length],
          [BadgeCheck, "Visas approved", past.filter((app) => app.status === "APPROVED").length],
          [ShieldCheck, "On-time promise", "100%"]
        ].map(([Icon, label, value]) => <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand-600"><Icon size={18} /></span><div><p className="text-[11px] font-semibold text-muted">{label}</p><p className="mt-0.5 text-lg font-black text-ink">{value}</p></div></div>)}
      </div>

      {toast && <div role="status" className="mt-5 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"><span className="flex items-center gap-2"><Check size={16} /> {toast}</span><button aria-label="Dismiss" onClick={() => setToast("")}><X size={15} /></button></div>}
      {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}

      <section className="mt-9">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black tracking-tight text-ink">In progress</h2><span className="text-xs font-semibold text-muted">{active.length} application{active.length === 1 ? "" : "s"}</span></div>
        {loading ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-muted">Loading applications…</div> : active.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><p className="font-bold text-ink">All caught up.</p><p className="mt-1 text-sm text-muted">Your next trip is just around the corner.</p></div>
        ) : <div className="space-y-4">
          {active.map((application) => {
            const deadlinePassed = application.promisedDeliveryDate && Date.now() > new Date(application.promisedDeliveryDate).getTime();
            const refundEligible = deadlinePassed && !["APPROVED", "REFUNDED", "REFUND_REQUESTED"].includes(application.status);
            return (
              <article key={application.id} className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:px-6">
                  <div className="flex items-center gap-3"><span className="text-3xl">{application.flag}</span><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-extrabold text-ink">{application.country} visa</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${statusStyles[application.status] || statusStyles.DRAFT}`}>{application.status.replaceAll("_", " ")}</span></div><p className="mt-1 text-xs text-muted">{application.visaType} · {application.travelers} traveler{application.travelers === 1 ? "" : "s"} · {application.currency} {application.fee}</p></div></div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><CalendarDays size={14} /> {application.travelDates?.departure} — {application.travelDates?.return}</div>
                </div>
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_260px]">
                  <div>
                    <StepTracker status={application.status} compact />
                    {application.status === "ACTION_REQUIRED" && (
                      <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                        <p className="flex items-center gap-2 text-sm font-extrabold text-amber-900"><CircleHelp size={16} /> One quick update needed</p>
                        {application.documents.filter((doc) => doc.status === "REJECTED").map((doc) => <div key={doc.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/80 p-3"><div><p className="text-xs font-bold text-ink">{doc.type} · {doc.traveler}</p><p className="mt-1 text-xs text-amber-800">{doc.rejectionReason}</p></div><button onClick={() => setResubmitTarget({ ...application, document: doc })} className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700"><Upload size={13} /> Re-upload</button></div>)}
                      </div>
                    )}
                    <div className="mt-5 flex flex-wrap gap-2">
                      {application.documents.map((doc) => <span key={doc.id} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                        doc.status === "VERIFIED" ? "bg-emerald-50 text-emerald-700" : doc.status === "REJECTED" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
                      }`}><FileText size={12} /> {doc.type}: {doc.status.toLowerCase()}</span>)}
                    </div>
                  </div>
                  <div className="flex flex-col justify-center rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-bold text-slate-500">Estimated delivery</p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-extrabold text-ink"><Clock3 size={15} className="text-brand-600" /> {application.promisedDeliveryDate ? new Date(application.promisedDeliveryDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "After documents are ready"}</p>
                    {refundEligible ? (
                      <button onClick={() => requestRefund(application)} className="mt-4 rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-50">Claim 100% refund</button>
                    ) : application.status === "REFUND_REQUESTED" ? (
                      <p className="mt-4 rounded-xl bg-orange-50 px-3 py-2.5 text-center text-xs font-bold text-orange-700">Refund request under review</p>
                    ) : (
                      <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700"><ShieldCheck size={13} /> On time or money back</p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>}
      </section>

      {past.length > 0 && <section className="mt-10">
        <h2 className="mb-4 text-xl font-black tracking-tight text-ink">Past applications</h2>
        <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
          {past.map((application, index) => <div key={application.id} className={`flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5 ${index ? "border-t border-slate-100" : ""}`}>
            <div className="flex items-center gap-3"><span className="text-2xl">{application.flag}</span><div><p className="text-sm font-extrabold text-ink">{application.country}</p><p className="mt-0.5 text-xs text-muted">{application.visaType} · {new Date(application.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</p></div></div>
            <div className="flex items-center gap-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${statusStyles[application.status] || statusStyles.DRAFT}`}>{application.status.replaceAll("_", " ")}</span>{application.status === "APPROVED" && application.approvedVisaPdfUrl && <a href={application.approvedVisaPdfUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-700"><ArrowDownToLine size={14} /> Download e-Visa PDF</a>}</div>
          </div>)}
        </div>
      </section>}

      <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-xs leading-5 text-slate-600"><span className="font-extrabold text-ink">Need a hand?</span> Our visa team is here to help you keep moving. <button className="ml-1 font-bold text-brand-700 hover:underline">Talk to support <ArrowRight size={12} className="inline" /></button></div>

      {resubmitTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="resubmit-heading">
          <div className="w-full max-w-md rounded-[26px] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-amber-700">Document update</p><h2 id="resubmit-heading" className="mt-1 text-xl font-black text-ink">Let&apos;s get a clearer one.</h2></div><button onClick={() => setResubmitTarget(null)} aria-label="Close dialog" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>
            <p className="mt-3 text-sm leading-6 text-muted">Our review team said: “{resubmitTarget.document.rejectionReason}”</p>
            <label className="mt-5 block text-xs font-bold text-slate-600">Choose a replacement file
              <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={(event) => setReplacementFile(event.target.files?.[0] || null)} className="mt-2 block w-full rounded-xl border border-slate-200 p-3 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-brand-700" />
            </label>
            <div className="mt-5 flex justify-end gap-2"><button onClick={() => { setResubmitTarget(null); setReplacementFile(null); }} className="rounded-full px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100">Cancel</button><button disabled={!replacementFile} onClick={submitReplacement} className="rounded-full bg-brand-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-40">Submit for review</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
