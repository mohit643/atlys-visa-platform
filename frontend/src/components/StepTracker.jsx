import { Check, Circle, FileCheck2, Plane, ScanLine, Send } from "lucide-react";

const steps = [
  { key: "SUBMITTED", label: "Submitted", icon: FileCheck2 },
  { key: "AI_CHECK", label: "AI check", icon: ScanLine },
  { key: "EMBASSY_SUBMITTED", label: "Embassy", icon: Send },
  { key: "APPROVED", label: "Approved", icon: Plane }
];

const statusIndex = {
  DRAFT: 0,
  PAID: 1,
  ACTION_REQUIRED: 1,
  REFUND_REQUESTED: 1,
  REFUNDED: 1,
  EMBASSY_SUBMITTED: 2,
  APPROVED: 3,
  REJECTED: 3
};

export default function StepTracker({ status = "PAID", compact = false }) {
  const active = statusIndex[status] ?? 0;
  const needsAction = status === "ACTION_REQUIRED";
  const isRejected = status === "REJECTED";
  return (
    <div className={compact ? "w-full" : "w-full max-w-3xl"}>
      <div className="relative grid grid-cols-4">
        <div className="absolute left-[12.5%] right-[12.5%] top-5 h-0.5 bg-slate-100" />
        <div className="absolute left-[12.5%] top-5 h-0.5 bg-brand-500 transition-all" style={{ width: `${Math.min(active, 3) * 25}%` }} />
        {steps.map((step, index) => {
          const Icon = step.icon;
          const complete = index < active || (status === "APPROVED" && index === active);
          const current = index === active && !complete;
          const failed = needsAction && index === 1 || isRejected && index === 3;
          return (
            <div key={step.key} className="relative z-10 flex flex-col items-center text-center">
              <span className={`grid h-10 w-10 place-items-center rounded-full border-4 border-white shadow-sm ${
                failed ? "bg-amber-100 text-amber-700"
                  : complete ? "bg-brand-600 text-white"
                    : current ? "bg-blue-100 text-brand-700 ring-4 ring-blue-50"
                      : "bg-slate-100 text-slate-400"
              }`}>
                {complete ? <Check size={16} strokeWidth={3} /> : failed ? <Circle size={15} fill="currentColor" /> : <Icon size={16} />}
              </span>
              <span className={`mt-2 text-[10px] font-bold sm:text-xs ${current || complete ? "text-ink" : "text-slate-400"}`}>{step.label}</span>
            </div>
          );
        })}
      </div>
      {needsAction && <p className="mt-3 text-center text-xs font-semibold text-amber-700">We need one quick update from you to keep things moving.</p>}
    </div>
  );
}
