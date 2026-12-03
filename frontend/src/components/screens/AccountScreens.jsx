"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, Bell, Check, CheckCircle2, FileText, HelpCircle, LifeBuoy, LockKeyhole, MessageCircle, Phone, RefreshCw, ShieldAlert, ShieldCheck, UserRound, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  getAnalytics,
  getApplication,
  getApplications,
  getDocumentVault,
  getSupportAvailability,
  getSavedTravellers,
  getVisas,
  createPrivacyRequest,
  createSupportTicket,
  requestSupportContact,
  runPublicTool,
  saveTraveller,
  updateApplicationStatus,
  verifyDocument
} from "../../lib/api";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Field from "../ui/Field";
import Stepper from "../ui/Stepper";

const shell = "mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8";
const statusClass = {
  DRAFT: "bg-slate-100 text-slate-800", AWAITING_PAYMENT: "bg-sky-50 text-sky-900", PAID: "bg-sky-50 text-sky-900",
  IN_REVIEW: "bg-violet-50 text-violet-900", READY_TO_SUBMIT: "bg-violet-50 text-violet-900", SUBMITTED: "bg-violet-50 text-violet-900",
  PROCESSING: "bg-violet-50 text-violet-900", EMBASSY_SUBMITTED: "bg-violet-50 text-violet-900",
  ACTION_REQUIRED: "bg-amber-50 text-amber-950", APPROVED: "bg-emerald-50 text-emerald-950",
  DELIVERED: "bg-emerald-50 text-emerald-950", REFUSED: "bg-rose-50 text-rose-950", REJECTED: "bg-rose-50 text-rose-950",
  CANCELLED: "bg-slate-100 text-slate-800", REFUNDED: "bg-slate-100 text-slate-800"
};
const finish = ["APPROVED", "DELIVERED", "REFUSED", "REJECTED", "CANCELLED", "REFUNDED"];

function useAccount(locale) {
  const { user, ready } = useAuth();
  const router = useRouter();
  useEffect(() => { if (ready && !user) router.replace(`/${locale}/sign-in`); }, [ready, user, router, locale]);
  return { user, ready };
}

function StatusBadge({ status }) {
  const label = (status || "UNKNOWN").replaceAll("_", " ");
  return <span className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold ${statusClass[status] || "bg-canvas text-ink"}`}><span aria-hidden="true">●</span>{label}</span>;
}

export function ApplicationsScreen({ locale }) {
  const { user, ready } = useAccount(locale);
  const [applications, setApplications] = useState([]);
  const [travellers, setTravellers] = useState([]);
  const [tab, setTab] = useState("Active");
  const [subTab, setSubTab] = useState("Applications");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [vaultDocuments, setVaultDocuments] = useState([]);
  const [travellerFirstName, setTravellerFirstName] = useState("");
  const [travellerLastName, setTravellerLastName] = useState("");
  const [travellerPassport, setTravellerPassport] = useState("");
  const [travellerDob, setTravellerDob] = useState("");
  const [travellerExpiry, setTravellerExpiry] = useState("");
  const [travellerNationality, setTravellerNationality] = useState("");
  const [message, setMessage] = useState("");
  const [privacyStatus, setPrivacyStatus] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    Promise.all([getApplications(user.id, user.name), getSavedTravellers(), getDocumentVault()])
      .then(([apps, saved, documents]) => { if (active) { setApplications(apps); setTravellers(saved); setVaultDocuments(documents); } })
      .catch((reason) => { if (active) setError(reason.message || "Could not load your account data."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user, retry]);

  const filtered = useMemo(() => applications.filter((app) => {
    if (tab === "Draft") return app.status === "DRAFT";
    if (tab === "Completed") return finish.includes(app.status);
    return !finish.includes(app.status) && app.status !== "DRAFT";
  }), [applications, tab]);

  if (!ready || !user) return <div className={`${shell} text-sm text-muted`}>Loading account…</div>;

  async function addTraveller(event) {
    event.preventDefault();
    try {
      const saved = await saveTraveller({
        firstName: travellerFirstName,
        lastName: travellerLastName,
        passportNumber: travellerPassport,
        dob: travellerDob,
        expiryDate: travellerExpiry,
        nationality: travellerNationality
      });
      setTravellers(saved);
      setTravellerFirstName(""); setTravellerLastName(""); setTravellerPassport("");
      setTravellerDob(""); setTravellerExpiry(""); setTravellerNationality("");
      setMessage("Traveller saved to your account.");
    } catch (reason) {
      setError(reason.message || "Could not save this traveller.");
    }
  }

  const tabs = ["Active", "Draft", "Completed"];
  return <div className={shell}>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Your TripPermit</p><h1 className="mt-1 text-3xl font-black tracking-tight text-ink">My applications</h1><p className="mt-2 text-sm text-muted">Track trips, review document status and manage your traveller details.</p></div><Link href={`/${locale}/destinations`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-button bg-brand-600 px-4 text-sm font-bold text-white">New application <ArrowRight size={16} /></Link></div>
    <nav className="mt-6 flex flex-wrap gap-2 border-b border-line pb-3" aria-label="Account sections">{["Applications", "Saved travellers", "Document vault", "Privacy"].map((item) => <button key={item} onClick={() => setSubTab(item)} className={`min-h-11 rounded-lg px-4 text-sm font-bold ${subTab === item ? "bg-brand-600 text-white" : "border border-line bg-white text-ink"}`}>{item}</button>)}</nav>
    {message && <Alert type="success" className="mt-4">{message}<button className="ml-3 underline" onClick={() => setMessage("")}>Dismiss</button></Alert>}
    {error && <Alert type="error" className="mt-4">{error}<button className="ml-3 underline" onClick={() => { setError(""); setRetry((value) => value + 1); }}>Retry</button></Alert>}
    {subTab === "Applications" && <>
      <nav className="mt-5 flex gap-2" aria-label="Application status">{tabs.map((item) => <button key={item} onClick={() => setTab(item)} className={`min-h-11 rounded-lg px-4 text-sm font-bold ${tab === item ? "bg-brand-50 text-brand-700" : "text-muted"}`}>{item}</button>)}</nav>
      {loading ? <div className="mt-4 grid gap-3"><div className="skeleton h-32 rounded-2xl" /><div className="skeleton h-32 rounded-2xl" /></div> : filtered.length ? <div className="mt-4 space-y-3">{filtered.map((app) => <Card key={app.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-muted">Reference {app.id}</p><h2 className="mt-1 text-lg font-extrabold text-ink">{app.flag} {app.countryName}</h2><p className="mt-1 text-sm text-muted">{app.travelDates?.departure || "Date not set"} – {app.travelDates?.return || "Date not set"} · {app.travelers} traveller{app.travelers === 1 ? "" : "s"}</p></div><StatusBadge status={app.status} /></div><div className="mt-5"><Stepper current={app.status === "APPROVED" ? 4 : app.status === "EMBASSY_SUBMITTED" ? 3 : app.status === "PAID" ? 2 : 1} steps={["Submitted", "Document check", "Processing", "Decision"]} /></div><div className="mt-4 flex flex-wrap gap-2">{app.documents.map((doc) => <span key={doc.id} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line px-3 text-xs text-ink"><FileText size={13} />{doc.type}: {doc.status.replaceAll("_", " ")}</span>)}</div><Link href={`/${locale}/applications/${app.id}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700">View tracking <ArrowRight size={15} /></Link></Card>)}</div> : <Card className="mt-4 border-dashed p-9 text-center"><h2 className="font-bold text-ink">No {tab.toLowerCase()} applications</h2><p className="mt-1 text-sm text-muted">Your applications will appear here when available.</p></Card>}
    </>}
    {subTab === "Saved travellers" && <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_360px]"><div className="space-y-3">{travellers.length ? travellers.map((traveller) => <Card key={traveller.id} className="p-4"><p className="font-bold text-ink">{traveller.name}</p><p className="mt-1 text-xs text-muted">Passport number · {traveller.passportNumber}</p><p className="mt-1 text-xs text-muted">Nationality · {traveller.nationality}</p></Card>) : <Card className="border-dashed p-8 text-center text-sm text-muted">No saved travellers yet.</Card>}</div><Card className="p-4"><h2 className="font-extrabold text-ink">Add traveller</h2><form onSubmit={addTraveller} className="mt-3 space-y-3"><div className="grid grid-cols-2 gap-3"><Field label="First name" value={travellerFirstName} onChange={(event) => setTravellerFirstName(event.target.value)} required /><Field label="Last name" value={travellerLastName} onChange={(event) => setTravellerLastName(event.target.value)} required /></div><Field label="Passport number" value={travellerPassport} onChange={(event) => setTravellerPassport(event.target.value)} required /><div className="grid grid-cols-2 gap-3"><Field label="Date of birth" type="date" value={travellerDob} onChange={(event) => setTravellerDob(event.target.value)} required /><Field label="Passport expiry" type="date" value={travellerExpiry} onChange={(event) => setTravellerExpiry(event.target.value)} required /></div><Field label="Nationality country code" value={travellerNationality} onChange={(event) => setTravellerNationality(event.target.value.toUpperCase())} placeholder="e.g. IN" maxLength={3} required /><Button type="submit">Save traveller</Button></form></Card></div>}
    {subTab === "Document vault" && <div className="mt-5 space-y-3">{vaultDocuments.length ? vaultDocuments.map((document) => <Card key={document.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-bold text-ink">{document.format.toUpperCase()} document</p><p className="mt-1 text-xs text-muted">Uploaded {new Date(document.createdAt).toLocaleDateString()}</p></div><a href={document.signedUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700 underline"><FileText size={14} /> Open secure document</a></Card>) : <Card className="border-dashed p-8 text-center text-sm text-muted">No uploaded documents are available in your vault.</Card>}</div>}
    {subTab === "Privacy" && <Card className="mt-5 max-w-2xl p-5"><h2 className="text-lg font-extrabold text-ink">Your privacy controls</h2><p className="mt-2 text-sm leading-6 text-muted">Submit an account data export or deletion request. Our team will process it under the applicable privacy policy.</p><label className="mt-4 flex min-h-11 items-start gap-2 text-sm leading-6 text-ink"><input type="checkbox" checked={privacyConsent} onChange={(event) => setPrivacyConsent(event.target.checked)} className="mt-1 accent-brand-600" />I confirm that I want to submit a privacy data request.</label><div className="mt-3 flex flex-wrap gap-2"><Button variant="secondary" disabled={!privacyConsent} onClick={async () => { try { const result = await createPrivacyRequest("DATA_EXPORT", privacyConsent); setPrivacyStatus(`Data export request ${result.id || result._id || "submitted"}.`); } catch (reason) { setError(reason.message || "Could not submit the request."); } }}>Request data export</Button><Button variant="secondary" disabled={!privacyConsent} onClick={async () => { try { const result = await createPrivacyRequest("ACCOUNT_DELETION", privacyConsent); setPrivacyStatus(`Account deletion request ${result.id || result._id || "submitted"}.`); } catch (reason) { setError(reason.message || "Could not submit the request."); } }}>Request account deletion</Button></div>{privacyStatus && <Alert type="info" className="mt-4">{privacyStatus}</Alert>}</Card>}
  </div>;
}

export function TrackingScreen({ locale, id }) {
  const { user, ready } = useAccount(locale);
  const [application, setApplication] = useState(null);
  const [error, setError] = useState("");
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [smsUpdates, setSmsUpdates] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    getApplication(id).then((value) => { if (active) setApplication(value); }).catch((reason) => { if (active) setError(reason.message || "Could not load tracking details."); });
    return () => { active = false; };
  }, [id, retry]);
  if (!ready || !user) return <div className={`${shell} text-muted`}>Loading tracking…</div>;
  if (error) return <div className={shell}><Alert type="error" title="Tracking unavailable">{error}<button className="ml-2 underline" onClick={() => { setError(""); setRetry((value) => value + 1); }}>Retry</button></Alert></div>;
  if (!application) return <div className={`${shell} space-y-3`}><div className="skeleton h-28 rounded-2xl" /><div className="skeleton h-64 rounded-2xl" /></div>;
  return <div className={shell}><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Live tracking</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-black text-ink">{application.countryName} application</h1><p className="mt-1 text-sm text-muted">Booking reference {application.id}</p></div><StatusBadge status={application.status} /></div>
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]"><Card className="p-5"><h2 className="text-lg font-extrabold text-ink">Application timeline</h2><ol className="mt-4 space-y-0">{(application.timeline.length ? application.timeline : [{ label: "Application received", date: application.createdAt }, { label: "Document review", date: "Upcoming" }]).map((event, index) => <li key={`${event.label}-${index}`} className="relative flex gap-4 pb-6 last:pb-0"><span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><CheckCircle2 size={16} /></span>{index < application.timeline.length - 1 && <span className="absolute left-4 top-8 h-full w-px bg-line" />}<div><p className="font-bold text-ink">{event.label || event.status}</p><p className="mt-1 text-xs text-muted">{event.date ? new Date(event.date).toLocaleString() : "Status update"}</p><p className="mt-1 text-sm text-muted">We’ll share another update when this stage changes.</p></div></li>)}</ol>
      <h3 className="mt-6 border-t border-line pt-5 font-bold text-ink">Traveller document status</h3><div className="mt-3 space-y-2">{application.documents.map((doc) => <div key={doc.id} className="flex items-center justify-between gap-2 rounded-lg bg-canvas p-3 text-sm"><span>{doc.traveler}: {doc.type}</span><StatusBadge status={doc.status} /></div>)}</div>
    </Card>
    <aside className="space-y-4"><Card className="p-5"><h2 className="flex items-center gap-2 font-extrabold text-ink"><Bell size={17} /> Notifications</h2><label className="mt-4 flex min-h-11 items-center justify-between gap-2 text-sm text-ink">Email updates<input type="checkbox" checked={emailUpdates} onChange={(event) => setEmailUpdates(event.target.checked)} className="accent-brand-600" /></label><label className="flex min-h-11 items-center justify-between gap-2 text-sm text-ink">SMS updates<input type="checkbox" checked={smsUpdates} onChange={(event) => setSmsUpdates(event.target.checked)} className="accent-brand-600" /></label><p className="mt-2 text-xs text-muted">Notification preferences are local preview state only.</p></Card><Card className="p-5"><h2 className="font-extrabold text-ink">Need support?</h2><p className="mt-2 text-sm leading-6 text-muted">Our help page includes FAQs and contact options.</p><Link href={`/${locale}/help`} className="mt-3 inline-flex min-h-11 items-center gap-2 font-bold text-brand-700">Visit help <ArrowRight size={15} /></Link></Card>{["REJECTED", "REFUSED"].includes(application.status) && <Link href={`/${locale}/applications/recovery`} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-button bg-accent px-4 text-sm font-bold text-ink"><ShieldAlert size={16} /> Explore rejection recovery</Link>}</aside></div>
  </div>;
}

export function ToolsScreen({ locale }) {
  const [active, setActive] = useState("");
  const [visas, setVisas] = useState([]);
  const [file, setFile] = useState(null);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [destinationSlug, setDestinationSlug] = useState("");
  const [documents, setDocuments] = useState("");
  const [passportCountry, setPassportCountry] = useState("IN");
  const [residenceCountry, setResidenceCountry] = useState("AE");
  const [travelDate, setTravelDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    getVisas().then((items) => {
      setVisas(items);
      if (items.length) setDestinationSlug(items[0].slug);
    }).catch((reason) => setError(reason.message || "Could not load destinations."));
  }, []);
  const tools = [
    { id: "photo", title: "Visa Photo Maker", detail: "Check visible photo quality and identify items for manual review." },
    { id: "document", title: "Document Checker", detail: "Compare your checklist with the destination requirements catalog." },
    { id: "eligibility", title: "Eligibility Pre-check", detail: "Get a non-binding document and travel-timing preparation check." }
  ];
  async function run(event) {
    event.preventDefault();
    if (active === "photo" && !photoConsent) {
      setError("Please consent before sending this photo for analysis.");
      return;
    }
    setLoading(true); setError(""); setResult("");
    try {
      const input = active === "photo"
        ? { file }
        : active === "document"
          ? { destinationSlug, documents: documents.split(",").map((item) => item.trim()).filter(Boolean) }
          : {
            passportCountry,
            residenceCountry,
            destinationSlug,
            travelDate: travelDate || undefined,
            documents: documents.split(",").map((item) => item.trim()).filter(Boolean),
            travellerCount: 1
          };
      const output = await runPublicTool(active, input);
      setResult(output.message);
    } catch (reason) {
      setError(reason.message || "The tool could not run.");
    } finally {
      setLoading(false);
    }
  }
  return <div className={shell}><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">TripPermit tools</p><h1 className="mt-2 text-3xl font-black text-ink">Small tools for trip preparation</h1><p className="mt-2 text-sm text-muted">These tools are preparation aids only, not official assessments or visa decisions.</p><div className="mt-6 grid gap-4 md:grid-cols-3">{tools.map((tool) => <Card key={tool.id} className="p-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700"><Activity size={19} /></span><h2 className="mt-4 text-lg font-extrabold text-ink">{tool.title}</h2><p className="mt-2 min-h-12 text-sm leading-6 text-muted">{tool.detail}</p><Button variant="secondary" className="mt-3 w-full" onClick={() => { setActive(tool.id); setFile(null); setPhotoConsent(false); setDocuments(""); setResult(""); setError(""); }}>Open tool</Button></Card>)}</div>
    {active && <div role="dialog" aria-modal="true" aria-labelledby="tool-heading" className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4"><Card className="w-full max-w-lg p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-brand-700">Live preparation tool</p><h2 id="tool-heading" className="mt-1 text-xl font-black text-ink">{tools.find((tool) => tool.id === active)?.title}</h2></div><button aria-label="Close tool" onClick={() => setActive("")} className="grid min-h-11 min-w-11 place-items-center rounded-lg border border-line"><X size={17} /></button></div><form onSubmit={run} className="mt-4 space-y-3">
      {active === "photo" ? <><label className="block text-sm font-semibold text-ink">Photo (JPG/PNG, up to 5 MB)<input type="file" accept="image/jpeg,image/png" required onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-2 block w-full rounded-lg border border-line p-2 text-sm" /></label><label className="flex min-h-11 items-start gap-2 text-xs leading-5 text-muted"><input type="checkbox" checked={photoConsent} onChange={(event) => setPhotoConsent(event.target.checked)} className="mt-1 accent-brand-600" />I consent to sending this photo for automated visual analysis. The result is not an official compliance decision.</label></> : <>
        <Field as="select" label="Destination" value={destinationSlug} onChange={(event) => setDestinationSlug(event.target.value)} required>{visas.map((visa) => <option key={visa.slug} value={visa.slug}>{visa.countryName}</option>)}</Field>
        {active === "eligibility" && <div className="grid grid-cols-2 gap-3"><Field label="Passport country code" value={passportCountry} onChange={(event) => setPassportCountry(event.target.value.toUpperCase())} maxLength={2} required /><Field label="Residence country code" value={residenceCountry} onChange={(event) => setResidenceCountry(event.target.value.toUpperCase())} maxLength={2} required /><Field className="col-span-2" label="Travel date (optional)" type="date" value={travelDate} onChange={(event) => setTravelDate(event.target.value)} /></div>}
        <Field as="textarea" label="Documents you have (comma separated)" value={documents} onChange={(event) => setDocuments(event.target.value)} placeholder="Passport, hotel booking, return ticket" />
      </>}
      <Button type="submit" loading={loading}>Run check</Button></form>{error && <Alert type="error" className="mt-4">{error}</Alert>}{result && <Alert type="info" className="mt-4">{result}</Alert>}<p className="mt-4 text-xs leading-5 text-muted">Results are informational. Confirm current requirements with the destination authority.</p></Card></div>}
    <Link href={`/${locale}/destinations`} className="mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700">Explore destinations <ArrowRight size={15} /></Link>
  </div>;
}

export function HelpScreen({ locale }) {
  const [tab, setTab] = useState("FAQs");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [reply, setReply] = useState("");
  const [contact, setContact] = useState("");
  const [contactStatus, setContactStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [availability, setAvailability] = useState(null);
  useEffect(() => {
    getSupportAvailability().then(setAvailability).catch((reason) => setError(reason.message || "Support availability is unavailable."));
  }, []);
  const faqs = [
    ["How long does an application take?", "The estimate depends on destination and starts after your documents are ready. See the destination detail page for current estimates."],
    ["Can I change details after payment?", "Contact support as soon as possible. Some submitted details cannot be changed once processing has started."],
    ["Does TripPermit decide whether I receive a visa?", "No. The destination government makes all visa and entry decisions."],
    ["How are documents stored?", "Documents are uploaded to your account through the configured application API. Avoid sharing passport numbers or payment details in support messages."]
  ];
  async function send(event) {
    event.preventDefault();
    if (!consent) { setError("Please consent before sending a support message."); return; }
    setBusy(true); setError(""); setReply("");
    try {
      const result = await createSupportTicket({ channel: "CHAT", subject: "Help request", message, consentGiven: consent });
      setReply(`Support ticket ${result.ticketId} was created (${result.status.toLowerCase()}).`);
      setMessage("");
    } catch (reason) {
      setError(reason.message || "Could not send your message.");
    } finally {
      setBusy(false);
    }
  }
  async function requestContact(channel) {
    setError(""); setContactStatus("");
    if (!consent) { setError("Please consent before sharing your contact details."); return; }
    try {
      const result = await requestSupportContact({ channel, contact, consentGiven: consent });
      setContactStatus(`Support ticket ${result.ticketId} was created (${result.status.toLowerCase()}).`);
    } catch (reason) {
      setError(reason.message || "Could not save your contact request.");
    }
  }
  return <div className={shell}><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Help & policies</p><h1 className="mt-2 text-3xl font-black text-ink">We’re here to help</h1><div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
    <Card className="p-5"><nav className="flex gap-2 border-b border-line pb-3" aria-label="Help sections">{["FAQs", "Refund policy", "Privacy policy"].map((item) => <button key={item} onClick={() => setTab(item)} className={`min-h-11 rounded-lg px-3 text-xs font-bold sm:text-sm ${tab === item ? "bg-brand-50 text-brand-700" : "text-muted"}`}>{item}</button>)}</nav>
      {tab === "FAQs" ? <div className="mt-4 space-y-2">{faqs.map(([question, answer]) => <details key={question} className="rounded-xl border border-line p-4"><summary className="min-h-11 cursor-pointer content-center font-bold text-ink">{question}</summary><p className="mt-2 text-sm leading-6 text-muted">{answer}</p></details>)}</div> : <div className="mt-4 text-sm leading-7 text-muted">{tab === "Refund policy" ? <><h2 className="font-extrabold text-ink">Refunds and cancellations</h2><p className="mt-2">Eligibility depends on your application status, service terms and any applicable government fees. Review the terms shown during checkout and contact support before requesting a cancellation.</p></> : <><h2 className="font-extrabold text-ink">Privacy and document handling</h2><p className="mt-2">Personal details and application documents should be used only to support your application. This frontend preview does not replace the operator’s privacy notice or data request process.</p></>}</div>}
      <h2 className="mt-7 border-t border-line pt-5 text-lg font-extrabold text-ink">Send a support message</h2><form onSubmit={send} className="mt-3"><textarea aria-label="Support message" value={message} onChange={(event) => setMessage(event.target.value)} rows={4} className="w-full rounded-lg border border-line p-3 text-sm" placeholder="How can we help?" required /><label className="mt-2 flex min-h-11 items-start gap-2 text-xs leading-5 text-muted"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 accent-brand-600" />I consent to sharing this message with the support team. Do not include passport numbers or payment details.</label>{error && <Alert type="error" className="mt-3">{error}</Alert>}{reply && <Alert type="info" className="mt-3">{reply}</Alert>}<Button type="submit" className="mt-3" loading={busy}><MessageCircle size={16} /> Send message</Button></form>
    </Card>
    <aside className="space-y-4"><Card className="p-5"><h2 className="flex items-center gap-2 font-extrabold text-ink"><LifeBuoy size={17} /> Contact options</h2><p className="mt-2 text-sm leading-6 text-muted">Direct contact requests require your permission. {availability?.hours || "Support hours are not configured."} ({availability?.timezone || "UTC"}).</p><Field label="Phone or WhatsApp number" type="tel" value={contact} onChange={(event) => setContact(event.target.value)} className="mt-3" /><label className="mt-3 flex min-h-11 items-start gap-2 text-xs leading-5 text-muted"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 accent-brand-600" />I agree to share this contact detail with support.</label><div className="mt-3 grid gap-2"><Button disabled={!consent} onClick={() => requestContact("WhatsApp")}><MessageCircle size={15} /> WhatsApp request</Button><Button disabled={!consent} variant="secondary" onClick={() => requestContact("Call")}><Phone size={15} /> Request a call</Button></div>{contactStatus && <Alert type="info" className="mt-3">{contactStatus}</Alert>}<p className="mt-3 text-xs text-muted">These create support tickets; they do not initiate an external call or message.</p></Card><Card className="p-5"><h2 className="flex items-center gap-2 font-extrabold text-ink"><HelpCircle size={17} /> Helpful links</h2><Link href={`/${locale}/destinations`} className="mt-3 flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700">Browse destinations <ArrowRight size={14} /></Link></Card></aside>
  </div></div>;
}

export function AdminReviewScreen({ locale }) {
  const { user, ready } = useAccount(locale);
  const [applications, setApplications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getApplications(), user?.role === "ADMIN" ? getAnalytics() : Promise.resolve(null)])
      .then(([apps, totals]) => { if (active) { setApplications(apps); setAnalytics(totals); } })
      .catch((failure) => { if (active) setError(failure.message || "Could not load the review queue."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry, user]);
  if (!ready || !user) return <div className={`${shell} text-muted`}>Checking staff access…</div>;
  const filtered = applications.filter((app) => filter === "ALL" || app.status === filter);

  async function decide(action, document) {
    setError(""); setNotice("");
    if (action === "REJECTED" && !reason.trim()) { setError("Enter a reason before requesting a re-upload."); return; }
    setBusy(true);
    try {
      if (action === "ESCALATE") {
        const updated = await updateApplicationStatus(selected.id, "IN_REVIEW");
        setApplications((items) => items.map((item) => item.id === updated.id ? updated : item));
        setSelected(updated);
        setNotice("Application moved into staff review.");
      } else {
        const updated = await verifyDocument(selected.id, document.id, action, reason);
        setApplications((items) => items.map((item) => item.id === updated.id ? updated : item));
        setSelected(updated);
        setNotice(action === "APPROVED" ? "Document approval saved." : "Re-upload request sent.");
      }
      setReason("");
    } catch (failure) {
      setError(failure.message || "The review action failed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className={shell}><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Staff tools</p><h1 className="mt-2 text-3xl font-black text-ink">Operations review queue</h1><p className="mt-2 text-sm text-muted">Review submitted documents and record a reason for re-upload requests.</p>
    {!["ADMIN", "AGENT"].includes(user.role) && <Alert type="warning" className="mt-4">Staff permissions are required for review actions.</Alert>}
    {error && <Alert type="error" className="mt-4">{error}<button onClick={() => { setError(""); setRetry((value) => value + 1); }} className="ml-2 underline">Retry</button></Alert>}{notice && <Alert type="info" className="mt-4">{notice}</Alert>}
    <div className="mt-5 grid gap-3 sm:grid-cols-3"><Card className="p-4"><p className="text-xs text-muted">Queue size</p><p className="mt-1 text-xl font-black text-ink">{applications.length}</p></Card><Card className="p-4"><p className="text-xs text-muted">Status filter</p><select value={filter} onChange={(event) => setFilter(event.target.value)} className="mt-1 w-full rounded-lg border border-line px-2 text-sm"><option value="ALL">All applications</option><option value="PAID">Paid</option><option value="IN_REVIEW">In review</option><option value="ACTION_REQUIRED">Needs action</option><option value="SUBMITTED">Submitted</option><option value="PROCESSING">Processing</option><option value="EMBASSY_SUBMITTED">Embassy submitted</option><option value="REFUSED">Refused</option></select></Card><Card className="p-4"><p className="text-xs text-muted">Analytics · total revenue</p><p className="mt-1 text-xl font-black text-ink">{analytics ? `${analytics.currency} ${analytics.revenue}` : "—"}</p></Card></div>
    {loading ? <div className="mt-5 skeleton h-44 rounded-2xl" /> : <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]"><Card className="divide-y divide-line">{filtered.length ? filtered.map((app) => <button key={app.id} onClick={() => { setSelected(app); setReason(""); }} className={`flex min-h-11 w-full items-center justify-between gap-3 p-4 text-left hover:bg-canvas ${selected?.id === app.id ? "bg-brand-50" : ""}`}><span><span className="block font-bold text-ink">{app.countryName} · {app.applicantName}</span><span className="mt-1 block text-xs text-muted">{app.id}</span></span><StatusBadge status={app.status} /></button>) : <p className="p-6 text-sm text-muted">No applications in this queue.</p>}</Card>
      <Card className="p-5"><h2 className="font-extrabold text-ink">Document review</h2>{selected ? <><p className="mt-1 text-xs text-muted">{selected.countryName} · {selected.applicantName}</p><div className="mt-4 space-y-3">{selected.documents.map((doc) => <section key={doc.id} className="rounded-xl border border-line p-3"><div className="flex items-center justify-between gap-2"><p className="font-bold text-ink">{doc.type}</p><StatusBadge status={doc.status} /></div>      {(doc.signedUrl || doc.secureUrl || doc.url) ? <a href={doc.signedUrl || doc.secureUrl || doc.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-2 text-xs font-bold text-brand-700 underline"><FileText size={14} /> Open signed document</a> : <p className="mt-2 text-xs text-muted">No signed document URL is available.</p>}<label className="mt-2 block text-xs font-semibold text-ink">Re-upload reason<input value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 w-full rounded-lg border border-line px-3 text-sm" placeholder="Required for re-upload request" /></label><div className="mt-3 flex flex-wrap gap-2"><Button disabled={busy || !["ADMIN", "AGENT"].includes(user.role)} onClick={() => decide("APPROVED", doc)}><Check size={14} /> Approve</Button><Button disabled={busy || !["ADMIN", "AGENT"].includes(user.role)} variant="secondary" onClick={() => decide("REJECTED", doc)}>Request re-upload</Button><Button disabled={busy || !["ADMIN", "AGENT"].includes(user.role) || !["PAID", "ACTION_REQUIRED"].includes(selected.status)} variant="secondary" onClick={() => decide("ESCALATE", doc)}>Escalate</Button></div></section>)}</div><Card className="mt-4 bg-canvas p-3"><p className="flex items-center gap-2 text-sm font-bold text-ink"><ShieldCheck size={15} /> AI findings summary</p><p className="mt-1 text-xs leading-5 text-muted">AI findings are not exposed by the current admin endpoint. Use the original document and staff judgment.</p></Card></> : <div className="mt-4 rounded-lg bg-canvas p-4 text-sm text-muted">Select an application to review its documents.</div>}</Card>
    </div>}
  </div>;
}
