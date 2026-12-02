"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, CreditCard, LockKeyhole, Plus, ShieldCheck, Sparkles, Trash2, X } from "lucide-react";
import AiDocumentUploader from "../../../components/AiDocumentUploader";
import { useAuth } from "../../../context/AuthContext";
import { formatMoney, getVisaBySlug, payApplication, submitApplication } from "../../../lib/api";

const wizardSteps = ["Trip details", "Your documents", "Review", "Checkout"];

export default function ApplyPage() {
  const { slug } = useParams();
  const router = useRouter();
  const { user, ready } = useAuth();
  const [visa, setVisa] = useState(null);
  const [step, setStep] = useState(1);
  const [travelDates, setTravelDates] = useState({ departure: "2027-01-15", return: "2027-01-25" });
  const [coTravelers, setCoTravelers] = useState([]);
  const [travelerName, setTravelerName] = useState("");
  const [passportDetails, setPassportDetails] = useState({});
  const [passportDocument, setPassportDocument] = useState(null);
  const [photoDocument, setPhotoDocument] = useState(null);
  const [passportScanned, setPassportScanned] = useState(false);
  const [photoReady, setPhotoReady] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [draftApplicationId, setDraftApplicationId] = useState("");

  useEffect(() => {
    getVisaBySlug(slug).then(setVisa).catch((reason) => setError(reason.message || "Could not load visa details."));
  }, [slug]);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
    if (ready && user && user.role !== "USER") router.replace(user.role === "AGENT" ? "/agent" : "/admin");
  }, [ready, user, router]);

  const total = useMemo(() => visa
    ? (visa.fees.visaFee + visa.fees.serviceFee + visa.fees.taxes) * (1 + coTravelers.length)
    : 0, [visa, coTravelers.length]);

  if (!ready || !user || user.role !== "USER") {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sm font-semibold text-muted">Preparing your secure application…</div>;
  }
  if (!visa) return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sm text-muted">{error || "Loading visa details…"}</div>;

  function addTraveler() {
    if (!travelerName.trim()) return;
    setCoTravelers((list) => [...list, { name: travelerName.trim(), relationship: "Travel companion" }]);
    setTravelerName("");
  }

  function goNext() {
    setError("");
    if (step === 1 && (!travelDates.departure || !travelDates.return || travelDates.return <= travelDates.departure)) {
      setError("Choose a return date after your departure date.");
      return;
    }
    if (step === 2 && (!passportScanned || !photoReady || !passportDocument || !photoDocument)) {
      setError("Upload a passport photo and a recent visa photo to continue.");
      return;
    }
    if (step === 3 && !termsAccepted) {
      setError("Please confirm your details are accurate before continuing.");
      return;
    }
    setStep((current) => Math.min(4, current + 1));
  }

  async function completePayment() {
    setProcessing(true);
    setError("");
    try {
      let applicationId = draftApplicationId;
      if (!applicationId) {
        const passportType = visa.requiredDocs.find((document) => /passport.*(bio|page)/i.test(document)) || "Passport bio page";
        const photoType = visa.requiredDocs.find((document) => /passport.*(photo|photograph)|recent.*(photo|photograph)/i.test(document)) || "Recent passport photograph";
        const application = await submitApplication({
          countryVisaId: visa.id,
          travelDates,
          coTravelers,
          documents: [
            { travelerIndex: 0, type: passportType, publicId: passportDocument.publicId },
            { travelerIndex: 0, type: photoType, publicId: photoDocument.publicId }
          ]
        });
        applicationId = application.id;
        setDraftApplicationId(applicationId);
      }
      await payApplication(applicationId);
      setCheckoutOpen(false);
      router.push("/dashboard?submitted=1");
    } catch (reason) {
      setError(reason.message || "Payment could not be completed. Please try again.");
      setProcessing(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link href={`/visa/${visa.slug}`} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-brand-700"><ArrowLeft size={16} /> Back to {visa.shortName} visa</Link>
      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-brand-600">Your {visa.shortName} visa</p><h1 className="mt-1 text-2xl font-black tracking-tight text-ink sm:text-3xl">Let&apos;s get you there.</h1></div>
              <span className="text-3xl">{visa.flag}</span>
            </div>
            <div className="mt-7 grid grid-cols-4">
              {wizardSteps.map((label, index) => {
                const itemStep = index + 1;
                const active = itemStep === step;
                const complete = itemStep < step;
                return (
                  <button key={label} type="button" onClick={() => itemStep < step && setStep(itemStep)} className={`flex flex-col items-center gap-2 text-center ${itemStep < step ? "cursor-pointer" : "cursor-default"}`}>
                    <span className={`grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold ${
                      complete ? "bg-emerald-500 text-white" : active ? "bg-brand-600 text-white ring-4 ring-blue-100" : "bg-slate-100 text-slate-400"
                    }`}>{complete ? <Check size={15} /> : itemStep}</span>
                    <span className={`hidden text-[10px] font-bold sm:block ${active ? "text-ink" : complete ? "text-emerald-700" : "text-slate-400"}`}>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 border-t border-slate-100 pt-7">
              {step === 1 && (
                <section className="animate-fade-up">
                  <h2 className="text-lg font-extrabold text-ink">When are you heading out?</h2>
                  <p className="mt-1 text-sm text-muted">We&apos;ll use your dates to keep your visa timeline on track.</p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {[["Departure", "departure"], ["Return", "return"]].map(([label, key]) => (
                      <label key={key} className="text-xs font-bold text-slate-600">{label}
                        <input type="date" value={travelDates[key]} onChange={(event) => setTravelDates((dates) => ({ ...dates, [key]: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-ink outline-none focus:border-brand-400 focus:ring-4 focus:ring-blue-50" />
                      </label>
                    ))}
                  </div>
                  <div className="mt-7 border-t border-slate-100 pt-6">
                    <p className="text-sm font-extrabold text-ink">Traveling with someone?</p>
                    <p className="mt-1 text-xs text-muted">Add a co-traveler. You can add their details later.</p>
                    <div className="mt-3 flex gap-2">
                      <input value={travelerName} onChange={(event) => setTravelerName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addTraveler()} placeholder="Co-traveler's full name" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-400" />
                      <button onClick={addTraveler} type="button" className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-4 text-sm font-bold text-ink hover:bg-blue-50 hover:text-brand-700"><Plus size={16} /> Add</button>
                    </div>
                    {coTravelers.length > 0 && <div className="mt-3 space-y-2">{coTravelers.map((traveler, index) => <div key={`${traveler.name}-${index}`} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-sm"><span className="font-semibold text-ink">{traveler.name}</span><button type="button" onClick={() => setCoTravelers((list) => list.filter((_, position) => position !== index))} aria-label={`Remove ${traveler.name}`} className="text-slate-400 hover:text-rose-600"><Trash2 size={15} /></button></div>)}</div>}
                  </div>
                </section>
              )}
              {step === 2 && (
                <section className="animate-fade-up">
                  <h2 className="text-lg font-extrabold text-ink">Let&apos;s get your documents ready</h2>
                  <p className="mb-5 mt-1 text-sm text-muted">Your documents are uploaded securely, then passport details and photo compliance are processed by the connected AI services.</p>
                  <AiDocumentUploader
                    onPassportExtracted={(data) => { setPassportDetails(data); setPassportScanned(Boolean(data.passportNumber)); }}
                    onPassportUploaded={setPassportDocument}
                    onSelfieReady={(readyForUse, document) => { setPhotoReady(readyForUse); if (document) setPhotoDocument(document); }}
                  />
                </section>
              )}
              {step === 3 && (
                <section className="animate-fade-up">
                  <h2 className="text-lg font-extrabold text-ink">Take a quick look</h2>
                  <p className="mt-1 text-sm text-muted">Your details are yours to check. You can go back and change anything.</p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Traveler</p><p className="mt-2 text-sm font-extrabold text-ink">{user.name}</p><p className="mt-1 text-xs text-muted">Passport {passportDetails.passportNumber || "—"}</p></div>
                    <div className="rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Trip dates</p><p className="mt-2 text-sm font-extrabold text-ink">{travelDates.departure} — {travelDates.return}</p><p className="mt-1 text-xs text-muted">{1 + coTravelers.length} traveler{coTravelers.length ? "s" : ""}</p></div>
                  </div>
                  <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                    <p className="text-sm font-extrabold text-ink">Passport details read by AI</p>
                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                      {[["First name", passportDetails.firstName], ["Last name", passportDetails.lastName], ["Date of birth", passportDetails.dob], ["Passport expiry", passportDetails.expiryDate]].map(([label, value]) => <p key={label} className="text-muted">{label}<span className="ml-2 font-bold text-ink">{value || "—"}</span></p>)}
                    </div>
                  </div>
                  <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl bg-blue-50/70 p-4">
                    <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-0.5 h-4 w-4 accent-blue-600" />
                    <span className="text-xs leading-5 text-slate-600">I confirm these details are accurate and understand that visa decisions are made by the relevant authorities.</span>
                  </label>
                </section>
              )}
              {step === 4 && (
                <section className="animate-fade-up">
                  <div className="mx-auto max-w-lg text-center">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={27} /></span>
                    <h2 className="mt-4 text-xl font-black text-ink">Everything looks ready.</h2>
                    <p className="mt-2 text-sm leading-6 text-muted">Your application will be saved as a draft and the server-calculated total will be sent to Razorpay Checkout.</p>
                    <button onClick={() => setCheckoutOpen(true)} className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-100 transition hover:bg-brand-700"><CreditCard size={17} /> Continue to checkout · {formatMoney(total, visa.fees.currency)}</button>
                    <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400"><LockKeyhole size={13} /> Secure Razorpay checkout</p>
                  </div>
                </section>
              )}
              {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}
              <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
                <button onClick={() => { setError(""); setStep((current) => Math.max(1, current - 1)); }} disabled={step === 1} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"><ArrowLeft size={16} /> Back</button>
                {step < 4 && <button onClick={goNext} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700">Continue <ArrowRight size={16} /></button>}
              </div>
            </div>
          </div>
        </div>

        <aside className="h-fit rounded-[26px] border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
          <p className="text-sm font-extrabold text-ink">Your trip, at a glance</p>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-3xl">{visa.flag}</span><div><p className="text-sm font-bold text-ink">{visa.countryName}</p><p className="text-xs text-muted">{visa.visaType}</p></div>
          </div>
          <div className="my-4 space-y-2.5 border-y border-slate-100 py-4 text-xs">
            <div className="flex justify-between text-muted"><span>Visa fee × {1 + coTravelers.length}</span><span className="font-bold text-ink">{formatMoney(visa.fees.visaFee * (1 + coTravelers.length), visa.fees.currency)}</span></div>
            <div className="flex justify-between text-muted"><span>Service & taxes</span><span className="font-bold text-ink">{formatMoney((visa.fees.serviceFee + visa.fees.taxes) * (1 + coTravelers.length), visa.fees.currency)}</span></div>
            <div className="flex justify-between pt-1 text-sm font-extrabold text-ink"><span>Total · {visa.fees.currency}</span><span>{formatMoney(total, visa.fees.currency)}</span></div>
          </div>
          <div className="flex gap-2 text-xs leading-5 text-muted"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-500" /> Your documents are uploaded to secure authenticated storage for this application.</div>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700"><Sparkles size={14} /> 100% on time or money back</div>
        </aside>
      </div>

      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
          <div className="w-full max-w-md rounded-[28px] bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-brand-600">Wayfare checkout</p><h2 id="checkout-title" className="mt-1 text-xl font-black text-ink">Confirm your application</h2></div><button onClick={() => setCheckoutOpen(false)} aria-label="Close checkout" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>
            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <div className="flex justify-between text-sm text-muted"><span>{visa.shortName} visa · {1 + coTravelers.length} traveler{coTravelers.length ? "s" : ""}</span><span className="font-bold text-ink">{formatMoney(total, visa.fees.currency)}</span></div>
              <p className="mt-2 text-xs text-muted">One-time payment · Secure Razorpay Checkout</p>
            </div>
            <p className="mt-5 text-sm leading-6 text-muted">The application draft will be created before checkout. The server calculates the amount and verifies Razorpay&apos;s signed response.</p>
            {error && <p role="alert" className="mt-3 text-xs font-semibold text-rose-600">{error}</p>}
            <button onClick={completePayment} disabled={processing} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:opacity-60">
              {processing ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Opening secure checkout…</> : <><LockKeyhole size={16} /> Pay {formatMoney(total, visa.fees.currency)}</>}
            </button>
            <p className="mt-3 text-center text-[10px] leading-4 text-slate-400">Payment is verified by the backend before your application status changes.</p>
          </div>
        </div>
      )}
    </div>
  );
}
