"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ShieldCheck, Sparkles } from "lucide-react";
import { getVisas } from "../lib/api";

export default function Footer() {
  const [visas, setVisas] = useState([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    getVisas().then(setVisas).catch((error) => setLoadError(error.message || "Visa destinations are unavailable."));
  }, []);

  return (
    <footer className="mt-24 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link href="/" className="text-xl font-extrabold tracking-[-0.06em] text-ink">wayfare<span className="text-brand-600">.</span></Link>
            <p className="mt-3 text-sm leading-6 text-muted">More time looking forward. Less time figuring out forms.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"><ShieldCheck size={14} /> Private by design</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"><BadgeCheck size={14} /> Expert reviewed</span>
            </div>
          </div>
          <div>
            <p className="text-sm font-extrabold text-ink">Popular destinations</p>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
              {visas.slice(0, 6).map((visa) => (
                <Link key={visa.id} href={`/visa/${visa.slug}`} className="text-sm text-muted transition hover:text-brand-600">
                  {visa.shortName}
                </Link>
              ))}
              {loadError && <p role="status" className="col-span-2 text-xs text-rose-700">Live destinations unavailable.</p>}
            </div>
          </div>
          <div>
            <p className="text-sm font-extrabold text-ink">The Wayfare promise</p>
            <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-ink"><Sparkles size={16} className="text-brand-600" /> On time, or money back</div>
              <p className="mt-2 text-xs leading-5 text-muted">If your visa misses its promised delivery date, your service fee is covered by our 100% refund promise.</p>
              <Link href="/#how-it-works" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-700">See how it works <ArrowRight size={13} /></Link>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-slate-100 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Wayfare Travel Technologies. Your next trip starts here.</p>
          <p>Visa rules change often. Always verify your eligibility before travel.</p>
        </div>
      </div>
    </footer>
  );
}
