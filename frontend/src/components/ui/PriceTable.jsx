import { formatMoney } from "../../lib/api";

export default function PriceTable({ fees = {}, travelers = 1, title = "Price breakdown" }) {
  const currency = fees.currency || "INR";
  const items = [
    ["Government fee", Number(fees.visaFee || 0)],
    ["Service fee", Number(fees.serviceFee || 0)],
    ["Tax / VAT", Number(fees.taxes || 0)]
  ];
  const total = items.reduce((sum, [, value]) => sum + value, 0) * travelers;
  return (
    <section aria-label={title} className="rounded-xl border border-line bg-white p-4">
      <h3 className="text-sm font-bold text-ink">{title}</h3>
      <div className="mt-3 space-y-3">
        {items.map(([label, amount]) => (
          <div key={label} className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted">{label}<span className="ml-1 text-xs">× {travelers}</span></span>
            <span className="font-semibold text-ink">{formatMoney(amount * travelers, currency)}</span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 border-t border-line pt-3 font-extrabold text-ink">
          <span>Total</span><span>{formatMoney(total, currency)}</span>
        </div>
      </div>
    </section>
  );
}
