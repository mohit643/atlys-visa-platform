import { CheckCircle2, CircleHelp, Info, ShieldAlert, WifiOff } from "lucide-react";

const styles = {
  info: ["bg-sky-50 border-sky-200 text-sky-950", Info],
  warning: ["bg-amber-50 border-amber-300 text-amber-950", CircleHelp],
  error: ["bg-rose-50 border-rose-200 text-rose-950", ShieldAlert],
  offline: ["bg-slate-100 border-slate-300 text-slate-900", WifiOff],
  success: ["bg-emerald-50 border-emerald-200 text-emerald-950", CheckCircle2]
};

export default function Alert({ type = "info", title, children, className = "" }) {
  const [style, Icon] = styles[type] || styles.info;
  return (
    <div role={type === "error" ? "alert" : "status"} className={`flex gap-3 rounded-xl border p-4 ${style} ${className}`}>
      <Icon aria-hidden="true" className="mt-0.5 shrink-0" size={19} />
      <div className="min-w-0 text-sm leading-6">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
      </div>
    </div>
  );
}
