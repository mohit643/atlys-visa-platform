"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Check, ChevronRight, Globe2, Search, ShieldCheck, Sparkles, TimerReset } from "lucide-react";
import VisaCard from "../components/VisaCard";
import { getVisas } from "../lib/api";

const filters = ["All", "e-Visa", "Sticker", "Visa-Free"];

export default function HomePage() {
  const [visas, setVisas] = useState([]);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getVisas().then(setVisas).catch((error) => setLoadError(error.message)).finally(() => setLoading(false));
  }, []);

  const visibleVisas = useMemo(() => visas.filter((visa) => {
    const matchesText = `${visa.countryName} ${visa.visaType}`.toLowerCase().includes(query.toLowerCase());
    const type = visa.visaType.toLowerCase();
    const matchesFilter = activeFilter === "All"
      || (activeFilter === "e-Visa" && type.includes("e-visa"))
      || (activeFilter === "Sticker" && (type.includes("sticker") || type.includes("visitor visa")))
      || (activeFilter === "Visa-Free" && type.includes("visa-free"));
    return matchesText && matchesFilter;
  }), [visas, query, activeFilter]);

  return (
    <>
      <section className="relative overflow-hidden bg-white">
        <div className="absolute inset-0 hero-grid opacity-50" />
        <div className="soft-glow absolute -right-32 top-0 h-[540px] w-[540px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:pt-24">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-brand-700">
              <Sparkles size={14} /> Your passport to more
            </div>
            <h1 className="mt-6 max-w-2xl text-[43px] font-black leading-[1.04] tracking-[-0.065em] text-ink sm:text-6xl lg:text-[70px]">
              Big trip energy.<br />
              <span className="text-brand-600">Tiny paperwork</span> energy.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
              Visas, minus the guesswork. Get your documents checked, your timeline clear, and your next adventure closer.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#destinations" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-brand-700">
                Find your visa <ArrowRight size={17} />
              </a>
              <a href="#how-it-works" className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-ink transition hover:border-blue-200 hover:text-brand-700">
                How it works <ArrowDown size={16} />
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5"><ShieldCheck size={15} className="text-emerald-500" /> Secure document handling</span>
              <span className="flex items-center gap-1.5"><BadgeCheck size={15} className="text-brand-500" /> Expert review</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute -left-5 top-16 z-10 hidden rounded-2xl border border-white bg-white/95 p-4 shadow-float sm:block">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><Check size={18} /></span>
                <div><p className="text-xs font-extrabold text-ink">Passport checked</p><p className="mt-0.5 text-[10px] text-muted">You&apos;re good to go</p></div>
              </div>
            </div>
            <div className="absolute -right-3 bottom-14 z-10 hidden rounded-2xl border border-white bg-white/95 p-4 shadow-float sm:block">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-brand-600"><TimerReset size={18} /></span>
                <div><p className="text-xs font-extrabold text-ink">Clear timeline</p><p className="mt-0.5 text-[10px] text-muted">Every step, in one place</p></div>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-[34px] border-[7px] border-white bg-slate-200 shadow-float">
              <img src="https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=1400&q=90" alt="Traveler looking over a mountain valley" className="h-[390px] w-full object-cover sm:h-[500px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/5" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-white sm:p-8">
                <span className="rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold backdrop-blur">THE WORLD, OPEN</span>
                <p className="mt-3 max-w-sm text-2xl font-extrabold leading-tight tracking-tight">Your next “we should go” can become a real plan.</p>
                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-white/80"><Globe2 size={15} /> {visas.length || "Visa"} destinations ready to explore</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="destinations" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-[.18em] text-brand-600">Where to next?</span>
            <h2 className="mt-2 text-3xl font-black tracking-[-.05em] text-ink sm:text-4xl">A little inspiration.</h2>
            <p className="mt-2 text-sm text-muted">Pick a place. We&apos;ll make the paperwork feel smaller.</p>
          </div>
          <label className="flex w-full items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-blue-50 md:max-w-[320px]">
            <Search size={18} className="text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a destination" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
            <span className="hidden rounded-md bg-slate-100 px-1.5 py-1 text-[10px] text-slate-400 sm:inline">⌘ K</span>
          </label>
        </div>
        <div className="mt-7 flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button key={filter} onClick={() => setActiveFilter(filter)} className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              activeFilter === filter ? "bg-ink text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-brand-700"
            }`}>
              {filter}
            </button>
          ))}
        </div>
        {loadError ? (
          <div role="alert" className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-800">Could not load live visa options: {loadError}</div>
        ) : loading ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-muted">Loading current visa options…</div>
        ) : visibleVisas.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleVisas.map((visa) => <VisaCard key={visa.id} visa={visa} />)}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-muted">No destinations match that search yet.</div>
        )}
        <div className="mt-8 flex justify-center">
          <Link href="/#destinations" className="inline-flex items-center gap-2 text-sm font-bold text-brand-700 hover:text-brand-800">Explore all destinations <ChevronRight size={16} /></Link>
        </div>
      </section>

      <section id="how-it-works" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-[.18em] text-brand-600">A better way to apply</span>
            <h2 className="mt-2 text-3xl font-black tracking-[-.05em] text-ink sm:text-4xl">From “where do I start?” to “let&apos;s go.”</h2>
            <p className="mt-3 text-sm leading-6 text-muted">A little smart technology, a lot of human care.</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              { num: "01", icon: Search, title: "Find your fit", text: "See what you need, what it costs, and how long it could take before you begin." },
              { num: "02", icon: Sparkles, title: "Let AI do the busywork", text: "Passport details are read for you. Your photo gets a quick compliance check." },
              { num: "03", icon: Check, title: "Know where you stand", text: "Follow each milestone from submission to visa delivery, all in one place." }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="rounded-[26px] border border-slate-200 bg-slate-50/60 p-6">
                  <div className="flex items-center justify-between"><span className="text-xs font-extrabold tracking-widest text-brand-600">{item.num}</span><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm"><Icon size={20} /></span></div>
                  <h3 className="mt-6 text-lg font-extrabold text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{item.text}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-10 flex justify-center">
            <Link href="/login" className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-700">Get started <ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
