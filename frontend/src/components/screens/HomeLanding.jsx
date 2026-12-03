"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Clock3, Globe2, MapPin, Sparkles } from "lucide-react";
import { formatMoney } from "../../lib/api";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Field from "../ui/Field";

export default function HomeLanding({ locale, destinations, liveError }) {
  const [passport, setPassport] = useState("IN");
  const [residence, setResidence] = useState("AE");
  const [destination, setDestination] = useState(destinations[0]?.slug || "");
  const base = `/${locale}`;
  const selected = destinations.find((visa) => visa.slug === destination) || destinations[0];
  const arabic = locale === "ar";

  return (
    <>
      <section className="relative overflow-hidden bg-white">
        <div className="absolute inset-0 hero-grid opacity-50" />
        <div className="soft-glow absolute -right-28 top-0 h-[480px] w-[480px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-20">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-brand-700"><Sparkles size={14} /> Your journey, made clearer</div>
            <h1 className="mt-6 max-w-2xl text-4xl font-black leading-[1.05] tracking-[-.055em] text-ink sm:text-6xl">
              {arabic ? "رحلتك تبدأ بخطوات واضحة." : <>Travel more.<br /><span className="text-brand-600">Worry less.</span></>}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
              {arabic ? "اعرف متطلبات السفر، جهّز مستنداتك، وتابع طلبك في مكان واحد." : "Know what your trip needs, prepare your documents, and follow every step in one calm place."}
            </p>
            {liveError && <Alert type="offline" className="mt-5">{liveError}</Alert>}
            <Card className="mt-7 max-w-2xl p-4 shadow-card sm:p-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={arabic ? "جواز السفر" : "Passport country"} id="passport-country" as="select" value={passport} onChange={(event) => setPassport(event.target.value)} aria-label="Passport country">
                  <option value="IN">India (IN)</option><option value="AE">United Arab Emirates (AE)</option><option value="GB">United Kingdom (GB)</option>
                </Field>
                <Field label={arabic ? "بلد الإقامة" : "Residence"} id="residence-country" as="select" value={residence} onChange={(event) => setResidence(event.target.value)} aria-label="Residence country">
                  <option value="AE">United Arab Emirates (AE)</option><option value="IN">India (IN)</option><option value="GB">United Kingdom (GB)</option>
                </Field>
                <Field label={arabic ? "الوجهة" : "Destination"} id="destination-country" as="select" value={destination} onChange={(event) => setDestination(event.target.value)} aria-label="Destination">
                  {destinations.map((visa) => <option key={visa.slug} value={visa.slug}>{visa.countryName}</option>)}
                </Field>
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Link href={`${base}/destinations?passport=${passport}&residence=${residence}&destination=${destination}`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-button bg-brand-600 px-4 py-3 text-sm font-bold text-white hover:bg-brand-700">{arabic ? "تحقق من المتطلبات" : "Check requirements"} <ArrowRight size={16} /></Link>
                <Link href={`${base}/assistant`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-button border border-line bg-white px-4 py-3 text-sm font-bold text-ink hover:border-brand-500"><Sparkles size={16} /> {arabic ? "اسأل المساعد" : "Ask AI assistant"}</Link>
              </div>
            </Card>
            <div className="mt-6 flex flex-wrap gap-4 text-xs font-semibold text-muted">
              <span className="inline-flex items-center gap-1.5"><Check size={15} className="text-brand-600" /> Secure document handling</span>
              <span className="inline-flex items-center gap-1.5"><Globe2 size={15} className="text-brand-600" /> Clear requirements</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute -left-3 top-12 z-10 hidden rounded-xl border border-line bg-white p-3 shadow-card sm:block"><span className="flex items-center gap-2 text-xs font-bold text-ink"><span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-700"><Check size={16} /></span> Document check, simplified</span></div>
            <div className="relative overflow-hidden rounded-2xl border border-line bg-canvas shadow-float">
              <img src={selected?.image || destinations[0]?.image} alt={selected ? `Travel inspiration for ${selected.countryName}` : "Travel inspiration"} className="h-[360px] w-full object-cover sm:h-[480px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-ink/5" />
              <div className="absolute bottom-0 p-6 text-white sm:p-8">
                <span className="rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold backdrop-blur">TRIPPERMIT · TRAVEL WITH CLARITY</span>
                <p className="mt-3 max-w-sm text-2xl font-extrabold leading-tight">{selected?.tagline || "Make room for the journey."}</p>
                <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-white/85"><MapPin size={14} /> Plan your next trip with confidence</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="popular" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">A good place to begin</p><h2 className="mt-2 text-3xl font-black tracking-tight text-ink">Popular destinations</h2><p className="mt-2 text-sm text-muted">Explore a few places travelers are planning for.</p></div>
          <Link href={`${base}/destinations`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700">View all destinations <ArrowUpRight size={16} /></Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {destinations.map((visa) => {
            const total = visa.fees.visaFee + visa.fees.serviceFee + visa.fees.taxes;
            return <Link key={visa.id || visa.slug} href={`${base}/visa/${visa.slug}`} className="group overflow-hidden rounded-2xl border border-line bg-white transition hover:-translate-y-1 hover:shadow-card">
              <div className="relative h-40 overflow-hidden bg-canvas"><img src={visa.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-ink">{visa.flag} {visa.shortName || visa.countryName}</span></div>
              <div className="p-4"><h3 className="font-extrabold text-ink">{visa.countryName}</h3><div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted"><span>{visa.visaType}</span><span className="font-bold text-ink">{formatMoney(total, visa.fees.currency)}</span></div><p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><Clock3 size={13} /> Est. {visa.processingHours || 72} hours after documents are ready</p></div>
            </Link>;
          })}
        </div>
      </section>

      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Simple by design</p><h2 className="mt-2 text-3xl font-black tracking-tight text-ink">Three steps to a clearer trip.</h2></div>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {[["01", "Check requirements", "See the documents, estimated timing and fees before you start."], ["02", "Prepare your application", "Upload documents and review the details before checkout."], ["03", "Follow your progress", "Keep track of updates and know what happens next."]].map(([number, title, copy]) => <Card key={number} className="p-5"><span className="text-xs font-extrabold tracking-widest text-brand-700">{number}</span><h3 className="mt-4 text-lg font-extrabold text-ink">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{copy}</p></Card>)}
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href={`${base}/destinations`} className="inline-flex min-h-11 items-center gap-2 rounded-button bg-brand-600 px-5 text-sm font-bold text-white">Explore destinations <ArrowRight size={15} /></Link>
            <a href="#popular" className="inline-flex min-h-11 items-center gap-2 rounded-button border border-line px-5 text-sm font-bold text-ink">Back to the top <ArrowDown size={15} /></a>
          </div>
        </div>
      </section>
    </>
  );
}
