import { Check } from "lucide-react";

export default function Stepper({ steps = [], current = 1 }) {
  return (
    <ol aria-label="Application progress" className="grid gap-3 sm:grid-cols-4">
      {steps.map((step, index) => {
        const number = index + 1;
        const done = number < current;
        const active = number === current;
        return (
          <li key={step} aria-current={active ? "step" : undefined} className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold ${active ? "border-brand-500 bg-brand-50 text-brand-700" : done ? "border-brand-100 text-brand-700" : "border-line text-muted"}`}>
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] ${done || active ? "bg-brand-600 text-white" : "bg-canvas text-muted"}`}>{done ? <Check size={14} aria-hidden="true" /> : number}</span>
            <span>{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
