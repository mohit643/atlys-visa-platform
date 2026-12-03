import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { formatMoney } from "../lib/api";

export default function VisaCard({ visa, locale = "" }) {
  const total = visa.fees.visaFee + visa.fees.serviceFee + visa.fees.taxes;
  const href = `${locale ? `/${locale}` : ""}/visa/${visa.slug}`;
  return (
    <article className="group overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-card">
      <Link href={href} className="block">
        <div className="relative h-48 overflow-hidden bg-slate-100">
          <img
            src={visa.image}
            alt={`${visa.countryName} travel destination`}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/5" />
          <span className="absolute left-4 top-4 rounded-full border border-white/30 bg-white/90 px-3 py-1.5 text-xs font-bold text-ink backdrop-blur">
            {visa.visaType}
          </span>
          <span className="absolute bottom-4 left-4 flex items-center gap-2 text-lg font-extrabold text-white">
            <span className="text-2xl">{visa.flag}</span> {visa.shortName}
          </span>
          <span className="absolute bottom-4 right-4 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            {visa.category}
          </span>
        </div>
        <div className="p-5">
          <p className="min-h-10 text-sm leading-5 text-muted">{visa.tagline}</p>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500"><Clock3 size={14} /> From {visa.processingHours}h</p>
              <p className="mt-1 text-[11px] text-slate-400">Processing time</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-extrabold tracking-tight text-ink">{formatMoney(total, visa.fees.currency)}</p>
              <p className="text-[11px] text-slate-400">All fees included</p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
            Apply now <ArrowUpRight size={16} />
          </div>
        </div>
      </Link>
    </article>
  );
}
