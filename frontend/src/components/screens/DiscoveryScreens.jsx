"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Clock3, FileText, Search, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { analyzeRecovery, createQuote, formatMoney, getCountries, getVisaBySlug, getVisas, requestAssistant } from "../../lib/api";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Field from "../ui/Field";
import PriceTable from "../ui/PriceTable";
import Stepper from "../ui/Stepper";
import VisaCard from "../VisaCard";

const shell = "mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8";

export function DestinationsScreen({ locale, initialSearch = {} }) {
  const [visas, setVisas] = useState([]);
  const [query, setQuery] = useState(initialSearch.search || "");
  const [visaType, setVisaType] = useState(initialSearch.visaType || "");
  const [deliveryDate, setDeliveryDate] = useState(initialSearch.deliveryDate || "");
  const [documents, setDocuments] = useState(initialSearch.documents || "");
  const [travelDate, setTravelDate] = useState(initialSearch.travelDate || "");
  const [page, setPage] = useState(Number(initialSearch.page || 1));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState(query);
  const pageSize = 6;
  const base = `/${locale}`;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const params = new URLSearchParams();
    [["search", debouncedSearch], ["visaType", visaType], ["deliveryDate", deliveryDate], ["documents", documents], ["travelDate", travelDate], ["page", page > 1 ? String(page) : ""]].forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const search = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
  }, [debouncedSearch, visaType, deliveryDate, documents, travelDate, page]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getVisas({ search: debouncedSearch, visaType })
      .then((items) => { if (active) setVisas(items); })
      .catch((reason) => { if (active) setError(reason.message || "Could not load destinations."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [debouncedSearch, visaType, retry]);

  const filtered = useMemo(() => visas.filter((visa) => {
    if (documents && !visa.requiredDocs.some((doc) => doc.toLowerCase().includes(documents.toLowerCase()))) return false;
    if (deliveryDate === "fast" && visa.processingHours > 72) return false;
    if (deliveryDate === "flexible" && visa.processingHours <= 72) return false;
    if (travelDate && (new Date(travelDate).getTime() - Date.now()) / 3600000 < visa.processingHours) return false;
    return true;
  }), [visas, documents, travelDate, deliveryDate]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const clear = () => { setQuery(""); setVisaType(""); setDeliveryDate(""); setDocuments(""); setTravelDate(""); setPage(1); };

  return <div className={shell}>
    <div className="max-w-2xl"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Explore with clarity</p><h1 className="mt-2 text-3xl font-black tracking-tight text-ink sm:text-4xl">Find your destination</h1><p className="mt-2 text-sm leading-6 text-muted">Compare estimated fees, processing times and the documents you may need.</p></div>
    <Card className="mt-6 p-4">
      <label className="flex min-h-11 items-center gap-3 rounded-lg border border-line bg-white px-3 focus-within:ring-2 focus-within:ring-brand-100"><Search size={18} className="text-muted" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} className="min-h-11 w-full bg-transparent text-sm outline-none" placeholder="Search countries or visa type" aria-label="Search destinations" /></label>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field as="select" label="Visa type" id="filter-type" value={visaType} onChange={(event) => { setVisaType(event.target.value); setPage(1); }}>
          <option value="">All visa types</option><option value="e-Visa">e-Visa</option><option value="Sticker">Sticker visa</option><option value="Visa-Free">Visa-free</option>
        </Field>
        <Field as="select" label="Delivery" id="filter-delivery" value={deliveryDate} onChange={(event) => { setDeliveryDate(event.target.value); setPage(1); }}>
          <option value="">Any estimated time</option><option value="fast">Within 72 hours</option><option value="flexible">More than 72 hours</option>
        </Field>
        <Field label="Required document" id="filter-documents" value={documents} onChange={(event) => { setDocuments(event.target.value); setPage(1); }} placeholder="e.g. passport" />
        <Field label="Travel date" id="filter-travel-date" type="date" value={travelDate} onChange={(event) => { setTravelDate(event.target.value); setPage(1); }} />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <p className="text-xs text-muted">Filters update the URL so you can share your search.</p>
        <button type="button" className="min-h-11 rounded-lg px-3 text-sm font-bold text-brand-700 hover:bg-brand-50" onClick={clear}>Clear filters</button>
      </div>
    </Card>
    {error && <Alert type="error" title="Destinations unavailable" className="mt-5">{error}<button onClick={() => setRetry((value) => value + 1)} className="ml-2 underline">Retry</button></Alert>}
    {loading ? <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="skeleton h-80 rounded-2xl" />)}</div>
      : visible.length ? <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map((visa) => <VisaCard key={visa.id || visa.slug} visa={visa} locale={locale} />)}</div>
        : !error && <Card className="mt-6 border-dashed p-10 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-700"><Search size={19} /></span><h2 className="mt-3 font-bold text-ink">No matches yet</h2><p className="mt-1 text-sm text-muted">Try clearing filters, or ask the trip assistant for help.</p><div className="mt-4 flex justify-center gap-2"><Button variant="secondary" onClick={clear}>Clear filters</Button><Link href={`${base}/assistant`} className="inline-flex min-h-11 items-center gap-2 rounded-button bg-brand-600 px-4 text-sm font-bold text-white"><Sparkles size={15} /> Ask AI</Link></div></Card>}
    {!loading && filtered.length > pageSize && <nav aria-label="Destination pages" className="mt-6 flex items-center justify-center gap-3"><Button variant="secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</Button><span className="text-sm text-muted">Page {currentPage} of {pages}</span><Button variant="secondary" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</Button></nav>}
  </div>;
}

export function VisaDetailScreen({ locale, destination }) {
  const [visa, setVisa] = useState(null);
  const [countries, setCountries] = useState({ passportCountries: [], residenceCountries: [] });
  const [countriesError, setCountriesError] = useState("");
  const [passportCountry, setPassportCountry] = useState("IN");
  const [residenceCountry, setResidenceCountry] = useState("AE");
  const [travellerCount, setTravellerCount] = useState(1);
  const [deliverySpeed, setDeliverySpeed] = useState("STANDARD");
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [draftExists, setDraftExists] = useState(false);
  const base = `/${locale}`;

  useEffect(() => {
    getCountries().then(setCountries).catch((reason) => setCountriesError(reason.message || "Country options are unavailable."));
  }, []);

  useEffect(() => {
    let active = true;
    getVisaBySlug(destination).then((value) => { if (active) setVisa(value); }).catch((reason) => { if (active) setError(reason.message || "Visa details could not be loaded."); });
    return () => { active = false; };
  }, [destination, retry]);

  useEffect(() => {
    if (!visa) return undefined;
    let active = true;
    setQuoteLoading(true);
    setQuoteError("");
    createQuote({ passportCountry, residenceCountry, destinationSlug: visa.slug, travellerCount, deliverySpeed })
      .then((value) => { if (active) setQuote(value); })
      .catch((reason) => { if (active) { setQuote(null); setQuoteError(reason.message || "Could not calculate a quote."); } })
      .finally(() => { if (active) setQuoteLoading(false); });
    return () => { active = false; };
  }, [visa, passportCountry, residenceCountry, travellerCount, deliverySpeed]);

  if (error) return <div className={shell}><Alert type="error" title="Could not load this visa">{error}<Button className="ml-3" onClick={() => { setError(""); setRetry((value) => value + 1); }}>Retry</Button></Alert></div>;
  if (!visa) return <div className={`${shell} space-y-4`} aria-label="Loading visa details"><div className="skeleton h-56 rounded-2xl" /><div className="skeleton h-40 rounded-2xl" /></div>;

  const total = quote?.lineItems?.total;
  const quoteFees = quote?.lineItems
    ? { visaFee: quote.lineItems.visaFee, serviceFee: quote.lineItems.serviceFee, taxes: quote.lineItems.vatAmount, currency: quote.lineItems.currency }
    : null;
  return <div className="pb-20 lg:pb-0">
    <section className="relative min-h-[280px] overflow-hidden bg-ink sm:min-h-[360px]">
      <img src={visa.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-65" /><div className="absolute inset-0 bg-gradient-to-r from-ink/80 to-transparent" />
      <div className="relative mx-auto flex min-h-[280px] max-w-7xl items-end px-4 py-9 text-white sm:min-h-[360px] sm:px-6 lg:px-8">
        <div><p className="text-sm font-bold text-white/80"><Link href={`${base}/destinations`}>Destinations</Link> / {visa.countryName}</p><p className="mt-4 text-3xl">{visa.flag}</p><h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">{visa.shortName} visa</h1><p className="mt-2 max-w-xl text-sm leading-6 text-white/85">{visa.tagline}</p></div>
      </div>
    </section>
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8 lg:py-10">
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-3">{[["Visa type", visa.visaType], ["Validity", visa.validity], ["Processing estimate", `${visa.processingHours} hours`]].map(([label, value]) => <Card key={label} className="p-4"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-1 font-extrabold text-ink">{value}</p></Card>)}</div>
        <Card className="p-5"><h2 className="text-lg font-extrabold text-ink">Before you apply</h2><p className="mt-2 text-sm leading-6 text-muted">{visa.description}</p><p className="mt-4 flex items-center gap-2 text-xs text-muted"><ShieldCheck size={15} /> Rules source: {visa.rulesSourceUrl ? <a href={visa.rulesSourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline">Official destination guidance</a> : "TripPermit destination catalog"} · Last verified: {visa.rulesLastVerifiedAt ? new Date(visa.rulesLastVerifiedAt).toLocaleDateString() : "not recorded"}</p></Card>
        <Card className="p-5"><h2 className="flex items-center gap-2 text-lg font-extrabold text-ink"><FileText size={18} /> Documents to prepare</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{visa.requiredDocs.map((doc) => <li key={doc} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand-50 text-brand-700"><Check size={14} /></span>{doc}</li>)}</ul></Card>
        <Card className="p-5"><h2 className="text-lg font-extrabold text-ink">How it works</h2><div className="mt-4"><Stepper current={1} steps={["Prepare documents", "Submit application", "Track progress", "Receive an update"]} /></div><h3 className="mt-6 font-bold text-ink">Common reasons applications need attention</h3><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted"><li>Missing or unclear supporting documents</li><li>Travel dates that do not match the itinerary</li><li>Passport details that are difficult to read</li></ul></Card>
        {visa.faqs?.length > 0 && <Card className="p-5"><h2 className="text-lg font-extrabold text-ink">Frequently asked questions</h2><div className="mt-3 space-y-2">{visa.faqs.map((faq) => <details key={faq.question} className="rounded-lg border border-line p-4"><summary className="min-h-11 cursor-pointer content-center font-bold text-ink">{faq.question}</summary><p className="mt-2 text-sm leading-6 text-muted">{faq.answer}</p></details>)}</div></Card>}
      </div>
      <aside className="lg:sticky lg:top-24 lg:h-fit"><Card className="p-5 shadow-card"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-muted">Estimated total</p><p className="mt-1 text-3xl font-black text-ink">{total === undefined ? quoteLoading ? "Calculating…" : "Unavailable" : formatMoney(total, quoteFees.currency)}</p></div><span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/20 text-ink"><Sparkles size={18} /></span></div>
        <div className="mt-4 grid grid-cols-2 gap-3"><Field as="select" label="Passport" value={passportCountry} onChange={(event) => setPassportCountry(event.target.value)}>{countries.passportCountries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}</Field><Field as="select" label="Residence" value={residenceCountry} onChange={(event) => setResidenceCountry(event.target.value)}>{countries.residenceCountries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}</Field><Field label="Travellers" type="number" min="1" max="20" value={travellerCount} onChange={(event) => setTravellerCount(Math.min(20, Math.max(1, Number(event.target.value) || 1)))} /><Field as="select" label="Delivery" value={deliverySpeed} onChange={(event) => setDeliverySpeed(event.target.value)}><option value="STANDARD">Standard</option><option value="EXPRESS">Express</option></Field></div>
        {countriesError && <Alert type="error" className="mt-3">Country selectors unavailable: {countriesError}</Alert>}{quoteLoading && <p className="mt-3 text-xs text-muted" role="status">Calculating current quote…</p>}{quoteError && <Alert type="error" className="mt-3">{quoteError}</Alert>}
        <div className="mt-4">{quoteFees ? <PriceTable fees={quoteFees} /> : !quoteError && <div className="skeleton h-44 rounded-xl" />}</div>{quote?.estimatedDeliveryDate && <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><Clock3 size={14} /> Estimated by {new Date(quote.estimatedDeliveryDate).toLocaleString()}</p>}<label className="mt-4 flex min-h-11 items-center gap-2 text-xs text-muted"><input type="checkbox" checked={draftExists} onChange={(event) => setDraftExists(event.target.checked)} className="accent-brand-600" /> I have a saved draft</label><Link href={`${base}/apply/${visa.slug}/travellers`} className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-button bg-brand-600 px-4 text-sm font-bold text-white">{draftExists ? "Resume application" : "Start application"} <ArrowRight size={16} /></Link><p className="mt-3 text-center text-xs text-muted">Delivery estimate is not a guarantee. Final decisions rest with authorities.</p></Card></aside>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line bg-white p-3 shadow-card lg:hidden"><div><p className="text-[11px] text-muted">Estimated total</p><p className="font-extrabold text-ink">{total === undefined ? quoteLoading ? "Calculating…" : "Unavailable" : formatMoney(total, quoteFees.currency)}</p></div><Link href={`${base}/apply/${visa.slug}/travellers`} className="inline-flex min-h-11 items-center gap-2 rounded-button bg-brand-600 px-4 text-sm font-bold text-white">{draftExists ? "Resume" : "Start application"} <ArrowRight size={15} /></Link></div>
  </div>;
}

export function SignInScreen({ locale, returnTo = "" }) {
  const [mode, setMode] = useState("login");
  const [authType, setAuthType] = useState("password");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { login, register } = useAuth();

  async function submit(event) {
    event.preventDefault();
    if (authType === "otp") { setError("OTP sign-in is not available in the connected API. Choose password sign-in."); return; }
    setBusy(true);
    setError("");
    try {
      const user = mode === "login"
        ? await login(email, password)
        : await register({ name, email, password, locale });
      router.push(returnTo.startsWith("/") ? returnTo : user.role === "ADMIN" ? `/${locale}/admin/review` : `/${locale}/applications`);
    } catch (reason) {
      setError(reason.message || "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className={`${shell} grid min-h-[70vh] items-center gap-8 lg:grid-cols-2`}>
    <section className="hidden max-w-xl lg:block"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">TripPermit account</p><h1 className="mt-3 text-5xl font-black leading-tight tracking-tight text-ink">Your next trip is closer than it feels.</h1><p className="mt-4 text-base leading-7 text-muted">Keep your applications, traveler details and document checks together.</p><div className="mt-7 grid grid-cols-2 gap-3"><Card className="p-4"><Check size={18} className="text-brand-600" /><p className="mt-3 font-bold text-ink">Clear next steps</p></Card><Card className="p-4"><ShieldCheck size={18} className="text-brand-600" /><p className="mt-3 font-bold text-ink">Private account access</p></Card></div></section>
    <Card className="mx-auto w-full max-w-md p-6 shadow-card sm:p-8"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Welcome</p><h2 className="mt-2 text-2xl font-black text-ink">{mode === "login" ? "Sign in to TripPermit" : "Create your account"}</h2><p className="mt-2 text-sm leading-6 text-muted">Use the email and password linked to your account.</p>
      <div className="mt-5 grid grid-cols-2 rounded-lg bg-canvas p-1">{[["login", "Sign in"], ["register", "Create account"]].map(([value, label]) => <button key={value} type="button" onClick={() => { setMode(value); setError(""); }} className={`min-h-11 rounded-lg px-3 text-sm font-bold ${mode === value ? "bg-white text-ink shadow-sm" : "text-muted"}`}>{label}</button>)}</div>
      <div className="mt-4 grid grid-cols-2 gap-2">{[["password", "Password"], ["otp", "Mobile / OTP"]].map(([value, label]) => <button type="button" key={value} onClick={() => setAuthType(value)} className={`min-h-11 rounded-lg border px-2 text-xs font-bold ${authType === value ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line text-muted"}`}>{label}</button>)}</div>
      {error && <Alert type="error" className="mt-4">{error}</Alert>}
      <form className="mt-4 space-y-3" onSubmit={submit}>
        {mode === "register" && <Field label="Full name" name="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />}
        <Field label="Email address" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <Field label="Password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 12 : 1} value={password} onChange={(event) => setPassword(event.target.value)} />
        {mode === "register" && <label className="flex min-h-11 items-start gap-2 text-xs leading-5 text-muted"><input type="checkbox" checked={marketing} onChange={(event) => setMarketing(event.target.checked)} className="mt-1 accent-brand-600" />Send me occasional travel updates and product news. Optional; you can unsubscribe anytime.</label>}
        <Button type="submit" className="w-full" loading={busy}>{mode === "login" ? "Sign in" : "Create account"}</Button>
      </form>
      <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="secondary" disabled title="Google sign-in is not connected">Google</Button><Button variant="secondary" disabled title="Apple sign-in is not connected">Apple</Button></div>
      <p className="mt-4 text-center text-xs text-muted">Social login buttons are not connected to the current API.</p>
    </Card>
  </div>;
}

export function AssistantScreen({ locale }) {
  const [message, setMessage] = useState("");
  const [passport, setPassport] = useState("India");
  const [residence, setResidence] = useState("United Arab Emirates");
  const [destination, setDestination] = useState("Thailand");
  const [travelDate, setTravelDate] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function ask(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      setResult(await requestAssistant({ message, profile: { passport, residence, destination, travelDate } }));
    } catch (reason) {
      setError(reason.message);
    } finally {
      setLoading(false);
    }
  }

  async function handover() {
    setLoading(true);
    setError("");
    try {
      setResult(await requestAssistant({
        message: "Please connect me with a travel specialist.",
        profile: { passport, residence, destination, travelDate },
        handover: true
      }));
    } catch (reason) {
      setError(reason.message || "Could not request a specialist handover.");
    } finally {
      setLoading(false);
    }
  }

  return <div className={shell}>
    <p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">AI trip check</p><h1 className="mt-2 text-3xl font-black tracking-tight text-ink sm:text-4xl">A clearer start to your trip.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Get a sourced checklist based on your travel profile. Always verify requirements with official sources.</p>
    <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="flex min-h-[500px] flex-col p-5"><div className="flex items-center gap-2 border-b border-line pb-4"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700"><Sparkles size={18} /></span><div><h2 className="font-extrabold text-ink">Trip assistant</h2><p className="text-xs text-muted">General guidance · Verify before travel</p></div></div>
        <div aria-live="polite" className="flex-1 py-5"><div className="max-w-lg rounded-xl rounded-tl-none bg-canvas p-4 text-sm leading-6 text-ink">Tell me where you’re going and I’ll outline what to check.</div>
          {message && <p className="ml-auto mt-4 max-w-lg rounded-xl rounded-br-none bg-brand-600 p-4 text-sm text-white">{message}</p>}
          {result && <div className="mt-4 rounded-xl border border-line p-4"><p className="whitespace-pre-line text-sm leading-6 text-ink">{result.answer}</p><Card className="mt-4 bg-brand-50/60 p-4"><h3 className="font-bold text-ink">{result.recommendation.title}</h3><p className="mt-1 text-sm font-semibold text-brand-700">{result.recommendation.status}</p><ul className="mt-3 space-y-2 text-sm text-ink">{result.recommendation.checks.map((check) => <li key={check} className="flex items-start gap-2"><Check size={15} className="mt-0.5 text-brand-700" />{check}</li>)}</ul>{result.recommendation.sourceUrl ? <a href={result.recommendation.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block min-h-11 content-center text-xs font-bold text-brand-700 underline">Source: {result.recommendation.source}</a> : <p className="mt-3 text-xs font-semibold text-muted">Source: {result.recommendation.source}</p>}</Card></div>}
        </div>
        {error && <Alert type="error" className="mb-3">{error}</Alert>}
        <form onSubmit={ask} className="flex gap-2 border-t border-line pt-4"><input value={message} onChange={(event) => setMessage(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded-lg border border-line px-3 text-sm" placeholder="Ask a trip question…" aria-label="Ask the trip assistant" required /><Button type="submit" loading={loading}>Ask</Button></form>
        <p className="mt-2 text-xs text-muted">This assistant does not decide eligibility or provide legal advice.</p>
      </Card>
      <Card className="h-fit p-5"><h2 className="font-extrabold text-ink">Your trip profile</h2><p className="mt-1 text-xs text-muted">Edit these details to personalize the recommendation.</p><div className="mt-4 space-y-3"><Field as="select" label="Passport" value={passport} onChange={(event) => setPassport(event.target.value)}><option>India</option><option>United Arab Emirates</option><option>United Kingdom</option></Field><Field as="select" label="Residence" value={residence} onChange={(event) => setResidence(event.target.value)}><option>United Arab Emirates</option><option>India</option><option>United Kingdom</option></Field><Field label="Destination" value={destination} onChange={(event) => setDestination(event.target.value)} /><Field label="Travel date" type="date" value={travelDate} onChange={(event) => setTravelDate(event.target.value)} /></div><Button variant="secondary" className="mt-4 w-full" loading={loading} onClick={handover}>Talk to a specialist</Button><Alert type="info" className="mt-4">The assistant provides sourced general guidance only and does not decide eligibility.</Alert></Card>
    </div>
  </div>;
}

export function RecoveryScreen({ locale }) {
  const [destination, setDestination] = useState("");
  const [letter, setLetter] = useState("");
  const [fileName, setFileName] = useState("");
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function analyze(event) {
    event.preventDefault();
    if (!consent) {
      setError("Please consent before sending the refusal details for analysis.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResult(await analyzeRecovery({ destination, text: letter, file }));
    } catch (reason) {
      setError(reason.message);
    } finally {
      setLoading(false);
    }
  }

  return <div className={`${shell} max-w-4xl`}><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Rejection recovery</p><h1 className="mt-2 text-3xl font-black tracking-tight text-ink">Understand what to review next.</h1><p className="mt-2 text-sm leading-6 text-muted">Review AI-quoted refusal reasons and suggested fixes. Guidance is not guaranteed and is not legal advice.</p>
    <Card className="mt-6 p-5 sm:p-7"><form onSubmit={analyze} className="space-y-4"><Field label="Destination" value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="e.g. United Kingdom" required /><label className="block text-sm font-semibold text-ink">Upload refusal letter <input type="file" accept=".pdf,image/jpeg,image/png" onChange={(event) => { const selected = event.target.files?.[0] || null; setFile(selected); setFileName(selected?.name || ""); }} className="mt-2 block w-full rounded-lg border border-line p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-bold file:text-brand-700" /></label>{fileName && <p className="text-xs text-muted">Selected file: {fileName}. It will be uploaded for analysis.</p>}<label className="block text-sm font-semibold text-ink">Or paste the refusal reason<textarea value={letter} onChange={(event) => setLetter(event.target.value)} rows={5} className="mt-2 w-full rounded-lg border border-line p-3 text-sm" placeholder="Remove personal details before pasting…" /></label><label className="flex min-h-11 items-start gap-2 text-xs leading-5 text-muted"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 accent-brand-600" />I consent to sharing this text or document for automated refusal analysis. I have removed details I do not want processed.</label><Button type="submit" loading={loading}>Analyze refusal</Button></form>{error && <Alert type="error" className="mt-4">{error}</Alert>}</Card>
    {result && <Card className="mt-5 p-5"><Alert type="warning" title="AI-quoted interpretation · not verified"><span className="whitespace-pre-line">{result.reason}</span></Alert><h2 className="mt-5 font-extrabold text-ink">Possible next steps to consider</h2><ul className="mt-3 space-y-2">{result.suggestions.map((suggestion) => <li key={suggestion} className="flex items-start gap-2 text-sm text-ink"><Check size={16} className="mt-0.5 text-brand-700" />{suggestion}</li>)}</ul><p className="mt-4 text-xs text-muted">{result.disclaimer}</p></Card>}
    <Link href={`/${locale}/help`} className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700">Talk to a specialist <ArrowRight size={15} /></Link>
  </div>;
}
