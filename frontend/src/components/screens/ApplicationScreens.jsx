"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, FileCheck2, FileText, LockKeyhole, Plus, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  extractPassport,
  formatMoney,
  getApplication,
  getApplicationDraftData,
  getVisaBySlug,
  payApplication,
  processPhoto,
  saveApplicationDraftData,
  submitApplication,
  updateApplication,
  uploadDocument
} from "../../lib/api";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Field from "../ui/Field";
import PriceTable from "../ui/PriceTable";
import Stepper from "../ui/Stepper";

const shell = "mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8";
const steps = ["Travellers", "Documents", "Review", "Checkout"];
const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];

function useTripPermitAuth(locale, returnTo) {
  const { user, ready } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (ready && !user) router.replace(`/${locale}/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  }, [ready, user, router, locale, returnTo]);
  return { user, ready };
}

function AccessLoading({ message = "Preparing your application…" }) {
  return <div className={`${shell} text-center text-sm font-semibold text-muted`} role="status">{message}</div>;
}

export function TravellersScreen({ locale, id }) {
  const router = useRouter();
  const { user, ready } = useTripPermitAuth(locale, `/${locale}/apply/${id}/travellers`);
  const [visa, setVisa] = useState(null);
  const [application, setApplication] = useState(null);
  const [travellers, setTravellers] = useState([]);
  const [arrival, setArrival] = useState("");
  const [departure, setDeparture] = useState("");
  const [primaryDob, setPrimaryDob] = useState("");
  const [port, setPort] = useState("");
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(-1);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [relationship, setRelationship] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const foundVisa = await getVisaBySlug(id);
        if (active) setVisa(foundVisa);
      } catch {
        try {
          const foundApplication = await getApplication(id);
          const foundVisa = await getVisaBySlug(foundApplication.countrySlug);
          if (active) {
            setApplication(foundApplication);
            setVisa(foundVisa);
            setArrival(foundApplication.travelDates.departure);
            setDeparture(foundApplication.travelDates.return);
            setTravellers((foundApplication.coTravelers || []).map((traveller) => ({
              name: traveller.name,
              relationship: traveller.relationship || "Travel companion",
              dob: traveller.dateOfBirth ? new Date(traveller.dateOfBirth).toISOString().slice(0, 10) : ""
            })));
            const draft = await getApplicationDraftData(foundApplication.id);
            if (active) {
              setPort(draft.tripProfile?.port || "");
              setGuardianConsent(Boolean(draft.tripProfile?.guardianConsent));
              setPrimaryDob(draft.tripProfile?.primaryDob || "");
            }
          }
        } catch (reason) {
          if (active) setError(reason.message || "Could not load the application details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [id]);

  const minorThreshold = Date.now() - 18 * 365.25 * 24 * 60 * 60 * 1000;
  const hasMinor = (primaryDob && new Date(primaryDob).getTime() > minorThreshold)
    || travellers.some((traveller) => traveller.dob && new Date(traveller.dob).getTime() > minorThreshold);
  if (!ready || !user || loading) return <AccessLoading />;

  function addTraveller(event) {
    event.preventDefault();
    setTravellers((list) => [...list, { name: name.trim(), dob, relationship: relationship.trim() || "Travel companion" }]);
    setName(""); setDob(""); setRelationship(""); setShowAdd(false);
  }

  async function continueToDocuments() {
    setError("");
    if (!arrival || !departure || departure <= arrival) {
      setError("Enter an arrival date and a later departure date.");
      return;
    }
    if (!port.trim()) {
      setError("Enter your planned port of entry.");
      return;
    }
    if (hasMinor && !guardianConsent) {
      setError("Guardian consent is required when a traveller is under 18.");
      return;
    }
    setSaving(true);
    try {
      const profile = { arrival, departure, primaryDob, port, guardianConsent };
        const apiTravellers = travellers.map(({ name: travellerName, dob: dateOfBirth, relationship: travellerRelationship }) => ({
          name: travellerName,
          relationship: travellerRelationship,
          ...(dateOfBirth ? { dateOfBirth } : {})
        }));
      let nextApplication = application;
      if (nextApplication) {
        nextApplication = await updateApplication(nextApplication.id, {
          travelDates: { departure: arrival, return: departure },
            coTravelers: apiTravellers
        });
      } else {
        nextApplication = await submitApplication({
          countryVisaId: visa.id,
          travelDates: { departure: arrival, return: departure },
            coTravelers: apiTravellers,
          documents: []
        });
      }
      await saveApplicationDraftData(nextApplication.id, { tripProfile: profile });
      router.push(`/${locale}/apply/${nextApplication.id}/documents`);
    } catch (reason) {
      setError(reason.message || "Could not save your traveller details. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return <div className={shell}>
    <Link href={`/${locale}/destinations`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted"><ArrowLeft size={16} /> Back to destinations</Link>
    <div className="mt-4"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Application setup</p><h1 className="mt-1 text-3xl font-black tracking-tight text-ink">Traveller and trip details</h1></div>
    <div className="mt-6"><Stepper steps={steps} current={1} /></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card className="p-5 sm:p-7"><h2 className="text-lg font-extrabold text-ink">Who is travelling?</h2><p className="mt-1 text-sm text-muted">Your signed-in profile is the primary traveller.</p>
        <div className="mt-4 rounded-xl border border-line p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted">Primary traveller</p><p className="mt-1 font-extrabold text-ink">{user.name}</p><p className="mt-1 text-sm text-muted">{user.email}</p><Field label="Date of birth" type="date" className="mt-3 max-w-xs" value={primaryDob} onChange={(event) => setPrimaryDob(event.target.value)} /></div>
        {travellers.map((traveller, index) => <div key={`${traveller.name}-${index}`} className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line p-4"><div><p className="text-xs font-bold uppercase tracking-wide text-muted">Traveller {index + 2}</p><p className="mt-1 font-bold text-ink">{traveller.name}</p><p className="text-xs text-muted">{traveller.relationship}{traveller.dob ? ` · Born ${traveller.dob}` : ""}</p></div><Button variant="secondary" aria-label={`Remove ${traveller.name}`} onClick={() => setConfirmRemove(index)}><Trash2 size={16} /></Button></div>)}
        {showAdd ? <form onSubmit={addTraveller} className="mt-4 grid gap-3 rounded-xl bg-canvas p-4 sm:grid-cols-2"><Field label="Full name" value={name} onChange={(event) => setName(event.target.value)} required /><Field label="Date of birth" type="date" value={dob} onChange={(event) => setDob(event.target.value)} /><Field label="Relationship" value={relationship} onChange={(event) => setRelationship(event.target.value)} placeholder="e.g. spouse" className="sm:col-span-2" /><div className="flex gap-2 sm:col-span-2"><Button type="submit">Add traveller</Button><Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button></div></form> : <Button variant="secondary" className="mt-4" onClick={() => setShowAdd(true)}><Plus size={16} /> Add co-traveller</Button>}
        <h2 className="mt-7 border-t border-line pt-6 text-lg font-extrabold text-ink">When are you travelling?</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Arrival date" type="date" value={arrival} onChange={(event) => setArrival(event.target.value)} required /><Field label="Departure date" type="date" min={arrival || undefined} value={departure} onChange={(event) => setDeparture(event.target.value)} required /></div>
        <Field label="Planned port of entry" className="mt-3" value={port} onChange={(event) => setPort(event.target.value)} placeholder="Airport, seaport or land border" required />
        {hasMinor && <label className="mt-4 flex min-h-11 items-start gap-2 text-sm leading-6 text-ink"><input type="checkbox" checked={guardianConsent} onChange={(event) => setGuardianConsent(event.target.checked)} className="mt-1 accent-brand-600" />I confirm that I am the parent or legal guardian and consent to this minor traveller's application.</label>}
        {error && <Alert type="error" className="mt-4">{error}</Alert>}
        <div className="mt-6 flex justify-end"><Button loading={saving} onClick={continueToDocuments}>Save and continue <ArrowRight size={16} /></Button></div>
      </Card>
      <Card className="h-fit p-5"><p className="text-xs font-bold uppercase tracking-wide text-muted">Trip destination</p><p className="mt-2 text-xl font-extrabold text-ink">{visa?.flag} {visa?.countryName || "Visa application"}</p><p className="mt-1 text-sm text-muted">{visa?.visaType}</p><div className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-xs leading-5 text-muted"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-brand-700" />Trip dates will be saved with your application. Entry permissions are decided by destination authorities.</div></Card>
    </div>
    {confirmRemove >= 0 && <div role="dialog" aria-modal="true" aria-labelledby="remove-title" className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4"><Card className="w-full max-w-sm p-5"><h2 id="remove-title" className="text-lg font-extrabold text-ink">Remove this traveller?</h2><p className="mt-2 text-sm text-muted">Their details will be removed from this draft.</p><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirmRemove(-1)}>Keep traveller</Button><Button variant="danger" onClick={() => { setTravellers((list) => list.filter((_, index) => index !== confirmRemove)); setConfirmRemove(-1); }}>Remove</Button></div></Card></div>}
  </div>;
}

const documentStates = {
  empty: ["Not uploaded", FileText],
  uploading: ["Uploading", Upload],
  scanning: ["AI check in progress", AlertCircle],
  passed: ["AI check completed", CheckCircle2],
  fix_needed: ["Update recommended", AlertCircle],
  manual_review: ["Manual review recommended", FileCheck2]
};

export function DocumentsScreen({ locale, id }) {
  const { user, ready } = useTripPermitAuth(locale, `/${locale}/apply/${id}/documents`);
  const router = useRouter();
  const [application, setApplication] = useState(null);
  const [traveler, setTraveler] = useState(0);
  const [records, setRecords] = useState({});
  const [busy, setBusy] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getApplication(id).then((value) => {
      if (!active) return;
      setApplication(value);
      setRecords(Object.fromEntries((value.documents || []).map((document) => [
        `${document.travelerIndex}-${document.type}`,
        {
          state: document.status === "VERIFIED" ? "passed" : "manual_review",
          name: document.type,
          uploaded: { publicId: document.publicId, format: document.format }
        }
      ])));
    }).catch((reason) => { if (active) setError(reason.message || "Could not load the application."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, retry]);

  if (!ready || !user || loading) return <AccessLoading message="Loading your document checklist…" />;
  const count = application?.travelers || 1;
  const required = Array.from(new Set(["Passport bio page", "Recent passport photograph", ...(application?.documents || []).map((document) => document.type)]));

  async function upload(type, file) {
    if (!file) return;
    if (!allowedTypes.includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError("Choose a JPG, PNG or PDF file smaller than 10 MB.");
      return;
    }
    const key = `${traveler}-${type}`;
    setError("");
    setBusy((value) => ({ ...value, [key]: true }));
    setRecords((value) => ({ ...value, [key]: { state: "uploading", name: file.name } }));
    let applicationUpdated = false;
    try {
      const uploaded = await uploadDocument(file);
      const uploadedRecord = { state: "scanning", name: file.name, uploaded };
      const nextRecords = { ...records, [key]: uploadedRecord };
      setRecords(nextRecords);
      const documents = Object.entries(nextRecords)
        .filter(([, record]) => record.uploaded?.publicId)
        .map(([recordKey, record]) => {
          const separator = recordKey.indexOf("-");
          return {
            travelerIndex: Number(recordKey.slice(0, separator)),
            type: recordKey.slice(separator + 1),
            publicId: record.uploaded.publicId
          };
        });
      await updateApplication(id, { documents: application?.status === "ACTION_REQUIRED" ? [{
        travelerIndex: traveler,
        type,
        publicId: uploaded.publicId
      }] : documents });
      applicationUpdated = true;
      let state = "manual_review";
      if (/passport/i.test(type)) {
        const extracted = await extractPassport(uploaded);
        state = extracted?.passportNumber ? "passed" : "fix_needed";
      } else if (/photo|photograph/i.test(type)) {
        const result = await processPhoto(uploaded);
        state = result?.compliance?.compliant ? "passed" : "fix_needed";
      }
      setRecords((value) => ({ ...value, [key]: { state, name: file.name, uploaded } }));
    } catch (reason) {
      setRecords((value) => ({ ...value, [key]: { state: applicationUpdated ? "manual_review" : "fix_needed", name: file.name } }));
      setError(reason.message || "Upload or document checks failed. You can retry the upload.");
    } finally {
      setBusy((value) => ({ ...value, [key]: false }));
    }
  }

  const complete = required.every((type) => ["passed", "manual_review"].includes(records[`${traveler}-${type}`]?.state));
  return <div className={shell}><Link href={`/${locale}/apply/${id}/travellers`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted"><ArrowLeft size={16} /> Trip details</Link><p className="mt-4 text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Application setup</p><h1 className="mt-1 text-3xl font-black text-ink">Documents and AI check</h1><div className="mt-5"><Stepper steps={steps} current={2} /></div>
    {error && <Alert type="error" title="Document action needs attention" className="mt-5">{error}<button onClick={() => { setError(""); setRetry((value) => value + 1); }} className="ml-2 underline">Retry</button></Alert>}
    <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Select traveller">{Array.from({ length: count }, (_, index) => <button key={index} role="tab" aria-selected={traveler === index} onClick={() => setTraveler(index)} className={`min-h-11 rounded-lg border px-4 text-sm font-bold ${traveler === index ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line text-muted"}`}>Traveller {index + 1}</button>)}</div>
    <div className="mt-4 grid gap-4 md:grid-cols-2">{required.map((type) => {
      const key = `${traveler}-${type}`;
      const record = records[key] || { state: "empty" };
      const [label, Icon] = documentStates[record.state] || documentStates.empty;
      return <Card key={type} className="p-5"><div className="flex items-start justify-between gap-2"><div><h2 className="font-extrabold text-ink">{type}</h2><p className="mt-1 text-xs text-muted">JPG, PNG or PDF · maximum 10 MB</p></div><Icon size={20} aria-hidden="true" className={record.state === "passed" ? "text-brand-700" : "text-muted"} /></div><label className="mt-4 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-canvas px-4 text-center hover:border-brand-500"><Upload size={19} className="text-brand-700" /><span className="mt-2 text-sm font-bold text-ink">{record.name || "Choose a file or take a photo"}</span><input type="file" accept="image/jpeg,image/png,application/pdf" capture="environment" className="sr-only" onChange={(event) => upload(type, event.target.files?.[0])} /></label><p className="mt-3 flex items-center gap-2 text-xs font-bold text-ink" role="status"><span>{label}</span>{busy[key] && <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-100 border-t-brand-700" />}</p></Card>;
    })}</div>
    <div className="mt-6 flex justify-end"><Button disabled={!complete} onClick={() => router.push(`/${locale}/apply/${id}/review`)}>Review details <ArrowRight size={16} /></Button></div>
  </div>;
}

export function ReviewScreen({ locale, id }) {
  const { user, ready } = useTripPermitAuth(locale, `/${locale}/apply/${id}/review`);
  const router = useRouter();
  const [application, setApplication] = useState(null);
  const [profile, setProfile] = useState({});
  const [passport, setPassport] = useState({});
  const [accurate, setAccurate] = useState(false);
  const [authorityNotice, setAuthorityNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getApplication(id), getApplicationDraftData(id)]).then(async ([app, draft]) => {
      if (!active) return;
      setApplication(app);
      setProfile(draft.tripProfile || {});
      const passportDocument = app.documents.find((document) => /passport/i.test(document.type));
      if (passportDocument) {
        try {
          const extracted = await extractPassport(passportDocument);
          if (active) setPassport(extracted || {});
        } catch (reason) {
          if (active) setError(reason.message || "Passport details could not be re-read. Enter them manually.");
        }
      }
    }).catch((reason) => setError(reason.message || "Could not load your review." ));
    return () => { active = false; };
  }, [id]);

  if (!ready || !user) return <AccessLoading />;

  async function proceed() {
    if (!accurate || !authorityNotice) {
      setError("Please complete both declarations before continuing.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await saveApplicationDraftData(id, { review: { accurate, authorityNotice } });
      router.push(`/${locale}/apply/${id}/checkout`);
    } catch (reason) {
      setError(reason.message || "Could not save your review.");
    } finally {
      setSaving(false);
    }
  }

  const entries = [["firstName", "First name"], ["lastName", "Last name"], ["passportNumber", "Passport number"], ["dob", "Date of birth"], ["expiryDate", "Passport expiry"]];
  return <div className={shell}><Link href={`/${locale}/apply/${id}/documents`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted"><ArrowLeft size={16} /> Documents</Link><p className="mt-4 text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Application setup</p><h1 className="mt-1 text-3xl font-black text-ink">Review your details</h1><div className="mt-5"><Stepper steps={steps} current={3} /></div>
    {error && <Alert type="error" className="mt-5">{error}</Alert>}
    {!application ? <div className="mt-5 grid gap-4 md:grid-cols-2"><div className="skeleton h-60 rounded-2xl" /><div className="skeleton h-60 rounded-2xl" /></div> : <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_300px]">
      <Card className="p-5 sm:p-7"><div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-extrabold text-ink">Passport details</h2><p className="mt-1 text-sm text-muted">Check every field. AI extraction is an assistive suggestion.</p></div><span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">AI extracted · review required</span></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">{entries.map(([key, label]) => <Field key={key} label={label} type={key === "dob" || key === "expiryDate" ? "date" : "text"} value={passport[key] || ""} confidence={passport[key] ? "Review carefully" : "Manual entry"} onChange={(event) => setPassport((value) => ({ ...value, [key]: event.target.value }))} />)}</div>
        <div className="mt-5 rounded-xl border border-line p-4"><p className="font-bold text-ink">Trip details</p><p className="mt-2 text-sm text-muted">{profile.arrival || "Arrival date not available"} → {profile.departure || "Departure date not available"} · {profile.port || "Port not available"}</p><p className="mt-1 text-xs text-muted">Source: manually entered traveller profile</p></div>
        <label className="mt-4 flex min-h-11 items-start gap-2 text-sm leading-6 text-ink"><input type="checkbox" checked={accurate} onChange={(event) => setAccurate(event.target.checked)} className="mt-1 accent-brand-600" />I confirm these details are complete and accurate to the best of my knowledge.</label>
        <label className="mt-2 flex min-h-11 items-start gap-2 text-sm leading-6 text-ink"><input type="checkbox" checked={authorityNotice} onChange={(event) => setAuthorityNotice(event.target.checked)} className="mt-1 accent-brand-600" />I understand that the relevant authorities make the final visa decision.</label>
        <Button className="mt-5" loading={saving} onClick={proceed}>Continue to checkout <ArrowRight size={16} /></Button>
      </Card>
      <Card className="h-fit p-5"><h2 className="font-extrabold text-ink">Source document</h2><div className="mt-3 grid min-h-48 place-items-center rounded-xl border border-dashed border-line bg-canvas p-4 text-center"><FileText size={28} className="text-muted" /><p className="mt-2 text-xs text-muted">The uploaded passport preview is not exposed by the current application API.</p></div><p className="mt-3 text-xs leading-5 text-muted">Extracted data can be corrected before continuing. Your edits are stored in this browser preview.</p></Card>
    </div>}
  </div>;
}

export function CheckoutScreen({ locale, id }) {
  const { user, ready } = useTripPermitAuth(locale, `/${locale}/apply/${id}/checkout`);
  const router = useRouter();
  const [application, setApplication] = useState(null);
  const [visa, setVisa] = useState(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getApplication(id).then(async (app) => {
      if (!active) return;
      setApplication(app);
      try {
        const details = await getVisaBySlug(app.countrySlug);
        if (active) setVisa(details);
      } catch {
        if (active) setVisa(null);
      }
    }).catch((reason) => { if (active) setError(reason.message || "Could not load the order summary."); });
    return () => { active = false; };
  }, [id]);

  if (!ready || !user) return <AccessLoading />;

  async function checkout() {
    if (!accepted || busy) return;
    setBusy(true);
    setError("");
    try {
      await payApplication(id);
      router.push(`/${locale}/apply/${id}/confirmation`);
    } catch (reason) {
      setError(reason.message || "Payment could not be completed. Retry when you are ready.");
    } finally {
      setBusy(false);
    }
  }

  return <div className={`${shell} max-w-4xl`}><Link href={`/${locale}/apply/${id}/review`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted"><ArrowLeft size={16} /> Review</Link><p className="mt-4 text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Application setup</p><h1 className="mt-1 text-3xl font-black text-ink">Secure checkout</h1><div className="mt-5"><Stepper steps={steps} current={4} /></div>
    {error && <Alert type="error" className="mt-5">{error}</Alert>}
    {!application ? <div className="skeleton mt-5 h-64 rounded-2xl" /> : <div className="mt-6 grid gap-5 md:grid-cols-[1fr_340px]"><Card className="p-5 sm:p-7"><h2 className="text-lg font-extrabold text-ink">Order summary</h2><p className="mt-2 text-sm text-muted">{application.countryName} · {application.travelers || 1} traveller{application.travelers === 1 ? "" : "s"}</p><div className="mt-5">{application.feeDetails ? <PriceTable fees={application.feeDetails} /> : visa ? <PriceTable fees={visa.fees} travelers={application.travelers || 1} /> : <div className="rounded-xl border border-line p-4"><p className="text-sm text-muted">The fee breakdown is unavailable from the current API response.</p><p className="mt-2 text-sm font-bold text-ink">Server total: {formatMoney(application.fee, application.currency)}</p></div>}</div><Field label="Promo code" className="mt-4" placeholder="Enter code" /><p className="mt-4 text-xs leading-5 text-muted">Refunds and service-fee terms are subject to the applicable policy and application status.</p></Card>
      <Card className="h-fit p-5"><h2 className="font-extrabold text-ink">Ready to submit?</h2><p className="mt-2 text-sm leading-6 text-muted">Your server calculates the payable amount. Razorpay securely handles payment details and the backend verifies the result.</p><label className="mt-4 flex min-h-11 items-start gap-2 text-xs leading-5 text-ink"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 accent-brand-600" />I have read the refund terms and authorize the application submission.</label><Button className="mt-4 w-full" loading={busy} disabled={!accepted || !application} onClick={checkout}><LockKeyhole size={16} /> Pay securely</Button><p className="mt-3 flex items-center justify-center gap-2 text-xs text-muted"><ShieldCheck size={14} /> Payment verification is server-side</p></Card></div>}
  </div>;
}

export function ConfirmationScreen({ locale, id }) {
  const { user, ready } = useTripPermitAuth(locale, `/${locale}/apply/${id}/confirmation`);
  const [application, setApplication] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    getApplication(id).then((value) => { if (active) setApplication(value); }).catch((reason) => { if (active) setError(reason.message || "Payment status is being confirmed."); });
    return () => { active = false; };
  }, [id, retry]);
  if (!ready || !user) return <AccessLoading />;
  const paid = application?.status === "PAID";
  return <div className={`${shell} max-w-3xl`}><Card className="p-6 text-center sm:p-10"><span className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${paid ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-800"}`}>{paid ? <CheckCircle2 size={28} /> : <AlertCircle size={28} />}</span><h1 className="mt-4 text-3xl font-black text-ink">{paid ? "Application received" : "Payment pending"}</h1><p className="mt-2 text-sm leading-6 text-muted">{paid ? "Your application is being prepared for review." : "We are waiting for confirmation from the payment provider. Check status again shortly."}</p>{error && <Alert type="warning" className="mt-5 text-left">{error}<button onClick={() => { setError(""); setRetry((value) => value + 1); }} className="ml-2 underline">Check again</button></Alert>}<div className="mt-5 rounded-xl bg-canvas p-4 text-left"><p className="text-xs font-bold uppercase tracking-wide text-muted">Booking reference</p><p className="mt-1 font-mono text-lg font-extrabold text-ink">{application?.id || id}</p><p className="mt-2 text-sm text-muted">{application?.countryName || "Travel application"} · Status: {application?.status || "PENDING"}</p></div><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href={`/${locale}/applications/${id}`} className="inline-flex min-h-11 items-center gap-2 rounded-button bg-brand-600 px-4 text-sm font-bold text-white">Track application <ArrowRight size={15} /></Link><Link href={`/${locale}/applications`} className="inline-flex min-h-11 items-center gap-2 rounded-button border border-line px-4 text-sm font-bold text-ink">My applications</Link></div></Card></div>;
}
