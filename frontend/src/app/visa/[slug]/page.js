import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Clock3, FileText, ShieldCheck, Sparkles } from "lucide-react";
import { ApiRequestError, formatMoney, getVisaBySlug } from "../../../lib/api";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  let visa;
  try {
    visa = await getVisaBySlug(slug);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return { title: "Destination not found" };
    throw error;
  }
  const total = visa.fees.visaFee + visa.fees.serviceFee + visa.fees.taxes;
  return {
    title: `Apply ${visa.shortName} Visa Online for Indians — Fees, Documents & ${visa.processingHours}h Delivery`,
    description: `Apply for a ${visa.visaType} to ${visa.countryName} online. From ${formatMoney(total, visa.fees.currency)} with document checks and a clear ${visa.processingHours}-hour processing estimate.`
  };
}

export default async function VisaDetailsPage({ params }) {
  const { slug } = await params;
  let visa;
  try {
    visa = await getVisaBySlug(slug);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) notFound();
    throw error;
  }
  const total = visa.fees.visaFee + visa.fees.serviceFee + visa.fees.taxes;
  return (
    <>
      <section className="relative h-[330px] overflow-hidden bg-slate-900 sm:h-[430px]">
        <img src={visa.image} alt={`${visa.countryName} destination`} className="h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/35 to-transparent" />
        <div className="absolute inset-0 mx-auto flex max-w-7xl items-end px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
          <div className="max-w-3xl text-white">
            <p className="text-sm font-bold text-white/80"><Link href="/" className="hover:text-white">Destinations</Link> <span className="mx-1">/</span> {visa.countryName}</p>
            <div className="mt-5 flex items-center gap-3">
              <span className="text-4xl">{visa.flag}</span><span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold backdrop-blur">{visa.visaType}</span>
            </div>
            <h1 className="mt-3 text-4xl font-black tracking-[-.055em] sm:text-6xl">{visa.shortName} visa, made simple.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/80 sm:text-base">{visa.tagline}</p>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8 lg:py-14">
        <div>
          <div className="grid grid-cols-3 gap-3">
            {[
              ["Validity", visa.validity],
              ["Stay", `Up to ${visa.stayDays} days`],
              ["Processing", `From ${visa.processingHours}h`]
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-xs">{label}</p>
                <p className="mt-2 text-sm font-extrabold text-ink sm:text-base">{value}</p>
              </div>
            ))}
          </div>
          <section className="mt-9">
            <h2 className="text-xl font-black tracking-tight text-ink">A little more about the visa</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-muted">{visa.description}</p>
          </section>
          <section className="mt-9 rounded-[24px] border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand-600"><FileText size={19} /></span><div><h2 className="text-lg font-extrabold text-ink">What you&apos;ll need</h2><p className="mt-0.5 text-xs text-muted">We&apos;ll check every document before it goes anywhere.</p></div></div>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {visa.requiredDocs.map((doc) => <li key={doc} className="flex items-center gap-2.5 text-sm font-semibold text-slate-700"><span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-50 text-emerald-600"><Check size={14} /></span>{doc}</li>)}
            </ul>
          </section>
          <section className="mt-9">
            <h2 className="text-xl font-black tracking-tight text-ink">A few things travelers ask</h2>
            <div className="mt-4 space-y-3">
              {visa.faqs.map((faq) => (
                <details key={faq.question} className="group rounded-2xl border border-slate-200 bg-white p-4 open:border-blue-100 open:bg-blue-50/30 sm:p-5">
                  <summary className="cursor-pointer list-none pr-6 text-sm font-extrabold text-ink marker:hidden">{faq.question}<span className="float-right text-brand-600 transition group-open:rotate-90"><ArrowRight size={16} /></span></summary>
                  <p className="mt-3 text-sm leading-6 text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="rounded-[26px] border border-slate-200 bg-white p-5 shadow-card sm:p-6">
            <div className="flex items-center justify-between">
              <div><p className="text-xs font-bold uppercase tracking-wider text-muted">Total from</p><p className="mt-1 text-3xl font-black tracking-tight text-ink">{formatMoney(total, visa.fees.currency)}</p></div>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Sparkles size={20} /></span>
            </div>
            <div className="mt-5 space-y-3 border-y border-slate-100 py-4 text-sm">
              {[["Visa fee", visa.fees.visaFee], ["Wayfare service", visa.fees.serviceFee], ["Taxes", visa.fees.taxes]].map(([label, amount]) => (
                <div key={label} className="flex justify-between text-slate-500"><span>{label}</span><span className="font-bold text-ink">{formatMoney(amount, visa.fees.currency)}</span></div>
              ))}
              <div className="flex justify-between border-t border-slate-100 pt-3 font-extrabold text-ink"><span>Total per traveler</span><span>{formatMoney(total, visa.fees.currency)}</span></div>
            </div>
            <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted"><Clock3 size={15} className="mt-0.5 shrink-0 text-brand-600" /> Your estimated processing time starts once all documents are ready.</div>
            <Link href={`/apply/${visa.slug}`} className="mt-5 flex items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-brand-700">Start application <ArrowRight size={16} /></Link>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400"><ShieldCheck size={13} /> Secure checkout · Expert review</p>
          </div>
          <div className="mt-4 rounded-2xl bg-blue-50 p-4 text-xs leading-5 text-brand-800"><strong>Our promise:</strong> If we miss your promised delivery date, your service fee is covered by our 100% refund promise.</div>
        </aside>
      </div>
    </>
  );
}
