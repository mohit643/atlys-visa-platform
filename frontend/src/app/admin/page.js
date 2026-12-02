"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowUpRight, BadgeDollarSign, BarChart3, Check, CircleDollarSign, Globe2, Plus, Search, ShieldCheck, Users, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { approveRefund, createAgent, getAgents, getAnalytics, getApplications, getRefundRequests, getVisas, saveVisa, formatMoney } from "../../lib/api";

const emptyVisa = {
  countryName: "",
  countryCode: "",
  slug: "",
  shortName: "",
  flag: "🌍",
  visaType: "e-Visa",
  visaFee: "4000",
  serviceFee: "1000",
  taxes: "500",
  processingHours: "48",
  validityDays: "90",
  maxStayDays: "30",
  requiredDocs: "Passport,Recent photo"
};

function MetricCard({ icon: Icon, label, value, note, tint = "blue" }) {
  const styles = {
    blue: "bg-blue-50 text-brand-700",
    green: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-50 text-violet-700",
    amber: "bg-amber-50 text-amber-700"
  };
  return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 text-2xl font-black tracking-tight text-ink">{value}</p></div><span className={`grid h-10 w-10 place-items-center rounded-xl ${styles[tint]}`}><Icon size={19} /></span></div><p className="mt-3 text-[10px] font-semibold text-slate-400">{note}</p></div>;
}

export default function AdminPage() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState("Overview");
  const [analytics, setAnalytics] = useState({ revenue: 0, totalApplications: 0, statusBreakdown: {} });
  const [applications, setApplications] = useState([]);
  const [visas, setVisas] = useState([]);
  const [agents, setAgents] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [visaModal, setVisaModal] = useState(false);
  const [agentModal, setAgentModal] = useState(false);
  const [visaForm, setVisaForm] = useState(emptyVisa);
  const [agentForm, setAgentForm] = useState({ name: "", email: "", password: "" });
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const [statsResult, applicationsResult, visasResult, agentsResult, refundsResult] = await Promise.allSettled([
      getAnalytics(), getApplications(), getVisas(), getAgents(), getRefundRequests()
    ]);
    for (const result of [statsResult, applicationsResult, visasResult]) {
      if (result.status === "rejected") throw result.reason;
    }
    setAnalytics(statsResult.value);
    setApplications(applicationsResult.value);
    setVisas(visasResult.value);
    setAgents(agentsResult.status === "fulfilled" ? agentsResult.value : []);
    setRefunds(refundsResult.status === "fulfilled" ? refundsResult.value : []);
    const unavailable = [agentsResult, refundsResult].find((result) => result.status === "rejected");
    setError(unavailable ? `Some admin features are unavailable: ${unavailable.reason.message}. Restart the backend to load agents and refund requests.` : "");
  }, []);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
    if (ready && user && user.role !== "ADMIN") router.replace(user.role === "USER" ? "/dashboard" : "/agent");
  }, [ready, user, router]);
  useEffect(() => { refresh().catch((reason) => setError(reason.message || "Could not load admin data.")); }, [refresh]);

  if (!ready || !user || user.role !== "ADMIN") return <div className="mx-auto max-w-6xl px-4 py-24 text-center text-sm text-muted">Loading admin workspace…</div>;

  const filteredVisas = visas.filter((visa) => `${visa.countryName} ${visa.visaType}`.toLowerCase().includes(search.toLowerCase()));
  const maxStatusCount = Math.max(1, ...Object.values(analytics.statusBreakdown));

  async function submitVisa(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await saveVisa({
        id: visaForm.id,
        countryName: visaForm.countryName.trim(),
        countryCode: visaForm.countryCode.trim().toUpperCase(),
        slug: visaForm.slug.trim().toLowerCase(),
        visaType: visaForm.visaType,
        description: visaForm.description,
        validityDays: Number(visaForm.validityDays),
        maxStayDays: Number(visaForm.maxStayDays),
        processingHours: Number(visaForm.processingHours),
        fees: {
          visaFee: Number(visaForm.visaFee),
          serviceFee: Number(visaForm.serviceFee),
          taxes: Number(visaForm.taxes),
          currency: "INR"
        },
        requiredDocs: visaForm.requiredDocs.split(",").map((item) => item.trim()).filter(Boolean)
      });
      setVisaModal(false);
      setVisaForm(emptyVisa);
      setToast(visaForm.id ? "Visa details updated." : "New visa configuration added.");
      await refresh();
    } catch (reason) {
      setError(reason.message || "Visa configuration could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function submitAgent(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await createAgent(agentForm);
      setAgentModal(false);
      setAgentForm({ name: "", email: "", password: "" });
      setToast("New agent account added.");
      await refresh();
    } catch (reason) {
      setError(reason.message || "Agent account could not be created.");
    } finally {
      setSaving(false);
    }
  }

  async function refundPayment(refund) {
    try {
      await approveRefund(refund.transactionId);
      setToast(`Refund approved for ${refund.applicantName}.`);
      await refresh();
    } catch (reason) {
      setError(reason.message || "Refund could not be processed.");
    }
  }

  function editVisa(visa) {
    setVisaForm({
      id: visa.id,
      countryName: visa.countryName,
      countryCode: visa.countryCode,
      shortName: visa.shortName,
      slug: visa.slug,
      flag: visa.flag,
      visaType: visa.visaType,
      description: visa.description,
      validityDays: String(visa.validityDays),
      maxStayDays: String(visa.maxStayDays),
      processingHours: String(visa.processingHours),
      visaFee: String(visa.fees.visaFee),
      serviceFee: String(visa.fees.serviceFee),
      taxes: String(visa.fees.taxes),
      requiredDocs: visa.requiredDocs.join(", ")
    });
    setVisaModal(true);
  }

  const tabs = ["Overview", "Visa catalog", "Agents", "Refunds"];

  return (
    <div className="min-h-[76vh] bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-50 text-violet-700"><Activity size={21} /></span><div><p className="text-xs font-bold uppercase tracking-[.15em] text-violet-700">Wayfare control room</p><h1 className="text-2xl font-black tracking-tight text-ink">Good morning, {user.name.split(" ")[0]}</h1></div></div>
            <div className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-violet-100 text-xs font-extrabold text-violet-700">{user.avatar}</span><span className="pr-1 text-xs font-bold text-ink">Super admin</span></div>
          </div>
          <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-100">
            {tabs.map((item) => <button key={item} onClick={() => setTab(item)} className={`whitespace-nowrap border-b-2 px-4 py-3 text-xs font-bold transition ${tab === item ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-ink"}`}>{item}{item === "Refunds" && refunds.length > 0 && <span className="ml-2 rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] text-rose-700">{refunds.length}</span>}</button>)}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        {toast && <div role="status" className="mb-5 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"><span className="flex items-center gap-2"><Check size={16} />{toast}</span><button aria-label="Dismiss" onClick={() => setToast("")}><X size={15} /></button></div>}
        {error && <p role="alert" className="mb-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}

        {tab === "Overview" && <>
          <div className="mb-6 flex items-end justify-between"><div><h2 className="text-xl font-black tracking-tight text-ink">Today at a glance</h2><p className="mt-1 text-sm text-muted">A live look at your operations.</p></div><span className="text-xs font-semibold text-slate-400">Updated just now</span></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={CircleDollarSign} label="Total revenue" value={formatMoney(analytics.revenue, analytics.currency)} note="From paid applications" tint="green" />
            <MetricCard icon={Globe2} label="Applications" value={analytics.totalApplications} note="Across all visa destinations" tint="blue" />
            <MetricCard icon={Users} label="Active agents" value={agents.length} note="Operations team members" tint="violet" />
            <MetricCard icon={BadgeDollarSign} label="Refunds to review" value={refunds.length} note="Customer requests awaiting action" tint="amber" />
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
            <section className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between"><div><h3 className="font-extrabold text-ink">Application status</h3><p className="mt-1 text-xs text-muted">A quick view of your current queue.</p></div><BarChart3 size={19} className="text-brand-600" /></div>
              <div className="mt-6 space-y-4">
                {Object.entries(analytics.statusBreakdown).map(([status, count]) => <div key={status}><div className="mb-1.5 flex justify-between text-xs"><span className="font-semibold text-slate-600">{status.replaceAll("_", " ")}</span><span className="font-extrabold text-ink">{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${Math.max(4, count / maxStatusCount * 100)}%` }} /></div></div>)}
                {!Object.keys(analytics.statusBreakdown).length && <p className="text-sm text-muted">No applications yet.</p>}
              </div>
            </section>
            <section className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between"><div><h3 className="font-extrabold text-ink">Recently submitted</h3><p className="mt-1 text-xs text-muted">Latest traveler applications.</p></div><ArrowUpRight size={18} className="text-slate-400" /></div>
              <div className="mt-3 divide-y divide-slate-100">
                {[...applications].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5).map((application) => <div key={application.id} className="flex items-center gap-3 py-3"><span className="text-xl">{application.flag}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-extrabold text-ink">{application.applicantName} · {application.country}</p><p className="mt-1 text-[10px] text-muted">{new Date(application.createdAt).toLocaleDateString()}</p></div><span className="text-[10px] font-bold text-slate-500">{application.status.replaceAll("_", " ")}</span></div>)}
              </div>
            </section>
          </div>
          <section className="mt-6 rounded-[24px] border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-extrabold uppercase tracking-wider text-brand-700">Keep things moving</p><h3 className="mt-1 text-lg font-black text-ink">You have {applications.filter((app) => app.status === "PAID" || app.status === "ACTION_REQUIRED").length} applications in the operations queue.</h3></div><button onClick={() => setTab("Visa catalog")} className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3 text-xs font-bold text-white hover:bg-brand-700">Manage visa catalog <ArrowUpRight size={15} /></button></div>
          </section>
        </>}

        {tab === "Visa catalog" && <section>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-xl font-black text-ink">Visa catalog</h2><p className="mt-1 text-sm text-muted">{visas.length} destination configurations</p></div><div className="flex gap-2"><label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5"><Search size={15} className="text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find destination" className="w-full bg-transparent text-xs outline-none sm:w-40" /></label><button onClick={() => { setVisaForm(emptyVisa); setVisaModal(true); }} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-700"><Plus size={15} /> Add visa</button></div></div>
          <div className="mt-5 overflow-hidden rounded-[22px] border border-slate-200 bg-white">
            <div className="hidden grid-cols-[1.4fr_1fr_1fr_.7fr_.6fr] gap-3 bg-slate-50 px-5 py-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 md:grid"><span>Destination</span><span>Visa type</span><span>Processing</span><span>From</span><span /></div>
            {filteredVisas.map((visa) => <div key={visa.id} className="grid gap-3 border-t border-slate-100 px-4 py-4 first:border-t-0 sm:px-5 md:grid-cols-[1.4fr_1fr_1fr_.7fr_.6fr] md:items-center">
              <div className="flex items-center gap-2.5"><span className="text-xl">{visa.flag}</span><div><p className="text-sm font-extrabold text-ink">{visa.countryName}</p><p className="text-[10px] text-muted">{visa.slug}</p></div></div>
              <span className="text-xs font-semibold text-slate-600">{visa.visaType}</span><span className="text-xs text-slate-600">{visa.processingHours} hours</span><span className="text-sm font-extrabold text-ink">{formatMoney(visa.fees.visaFee + visa.fees.serviceFee + visa.fees.taxes, visa.fees.currency)}</span><button onClick={() => editVisa(visa)} className="justify-self-start rounded-full border border-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:border-brand-200 hover:text-brand-700 md:justify-self-end">Edit</button>
            </div>)}
          </div>
        </section>}

        {tab === "Agents" && <section>
          <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-xl font-black text-ink">Operations team</h2><p className="mt-1 text-sm text-muted">Manage the people helping travelers reach their next destination.</p></div><button onClick={() => setAgentModal(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-700"><Plus size={15} /> Add agent</button></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {agents.map((agent) => <div key={agent.id} className="rounded-[22px] border border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-amber-50 text-sm font-extrabold text-amber-700">{agent.avatar}</span><div><p className="text-sm font-extrabold text-ink">{agent.name}</p><p className="mt-0.5 text-xs text-muted">{agent.email}</p></div></div><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active</span><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">Visa agent</span></div></div>)}
          </div>
        </section>}

        {tab === "Refunds" && <section>
          <div><h2 className="text-xl font-black text-ink">Refund requests</h2><p className="mt-1 text-sm text-muted">Review late-delivery claims and approve eligible refunds.</p></div>
          {refunds.length ? <div className="mt-5 space-y-3">{refunds.map((refund) => <div key={refund.transactionId} className="flex flex-col gap-4 rounded-[22px] border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span className="text-3xl">💳</span><div><p className="text-sm font-extrabold text-ink">{refund.applicantName} · {refund.country}</p><p className="mt-1 text-xs text-muted">Promised {refund.promisedDeliveryDate ? new Date(refund.promisedDeliveryDate).toLocaleDateString() : "date unavailable"} · Application {refund.applicationId.slice(-8)}</p></div></div><div className="flex items-center gap-3 sm:justify-end"><span className="text-lg font-black text-ink">{formatMoney(refund.amount, refund.currency)}</span><button onClick={() => refundPayment(refund)} className="rounded-full bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700">Approve 100% refund</button></div></div>)}</div> : <div className="mt-5 rounded-[22px] border border-dashed border-slate-300 bg-white p-12 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><Check size={22} /></span><p className="mt-3 font-extrabold text-ink">No refunds waiting.</p><p className="mt-1 text-sm text-muted">Any new customer requests will appear here.</p></div>}
        </section>}
      </div>

      {visaModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="visa-modal-title">
        <form onSubmit={submitVisa} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[26px] bg-white p-5 shadow-2xl sm:p-7">
          <div className="flex items-start justify-between"><div><p className="text-xs font-extrabold uppercase tracking-wider text-brand-600">Visa catalog</p><h2 id="visa-modal-title" className="mt-1 text-xl font-black text-ink">{visaForm.id ? "Edit destination" : "Add a destination"}</h2></div><button type="button" onClick={() => setVisaModal(false)} aria-label="Close dialog" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[["Country name", "countryName", "e.g. Portugal"], ["Country code", "countryCode", "PT"], ["Slug", "slug", "portugal"], ["Visa type", "visaType", "Tourist e-Visa"], ["Validity (days)", "validityDays", "90"], ["Maximum stay (days)", "maxStayDays", "30"], ["Processing hours", "processingHours", "48"], ["Visa fee (INR)", "visaFee", "4500"], ["Service fee (INR)", "serviceFee", "1000"], ["Taxes (INR)", "taxes", "500"]].map(([label, key, placeholder]) => <label key={key} className="text-xs font-bold text-slate-600">{label}<input required value={visaForm[key] ?? ""} onChange={(event) => setVisaForm((form) => ({ ...form, [key]: event.target.value }))} placeholder={placeholder} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium outline-none focus:border-brand-400" /></label>)}
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">Required documents (comma separated) <input required value={visaForm.requiredDocs} onChange={(event) => setVisaForm((form) => ({ ...form, requiredDocs: event.target.value }))} placeholder="Passport bio page, Recent passport photograph" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium outline-none focus:border-brand-400" /></label>
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">Description <textarea required rows={2} value={visaForm.description || ""} onChange={(event) => setVisaForm((form) => ({ ...form, description: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium outline-none focus:border-brand-400" /></label>
          </div>
          <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setVisaModal(false)} className="rounded-full px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100">Cancel</button><button disabled={saving} className="rounded-full bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">{saving ? "Saving…" : "Save visa"}</button></div>
        </form>
      </div>}

      {agentModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="agent-modal-title">
        <form onSubmit={submitAgent} className="w-full max-w-md rounded-[26px] bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between"><div><p className="text-xs font-extrabold uppercase tracking-wider text-brand-600">Team access</p><h2 id="agent-modal-title" className="mt-1 text-xl font-black text-ink">Add an agent</h2></div><button type="button" onClick={() => setAgentModal(false)} aria-label="Close dialog" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>
          <label className="mt-5 block text-xs font-bold text-slate-600">Full name<input required value={agentForm.name} onChange={(event) => setAgentForm((form) => ({ ...form, name: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-brand-400" /></label>
          <label className="mt-3 block text-xs font-bold text-slate-600">Work email<input type="email" required value={agentForm.email} onChange={(event) => setAgentForm((form) => ({ ...form, email: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-brand-400" /></label>
          <label className="mt-3 block text-xs font-bold text-slate-600">Temporary password<input type="password" required minLength={12} value={agentForm.password} onChange={(event) => setAgentForm((form) => ({ ...form, password: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-brand-400" /></label>
          <div className="mt-4 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-slate-600"><ShieldCheck size={14} className="mr-1 inline text-brand-600" />Use at least 12 characters with uppercase and lowercase letters, a number, and a symbol.</div>
          <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setAgentModal(false)} className="rounded-full px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100">Cancel</button><button disabled={saving} className="rounded-full bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">{saving ? "Adding…" : "Add agent"}</button></div>
        </form>
      </div>}
    </div>
  );
}
