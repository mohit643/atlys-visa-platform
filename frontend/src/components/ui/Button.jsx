import { LoaderCircle } from "lucide-react";

const variants = {
  primary: "bg-brand-600 text-white hover:bg-brand-700",
  secondary: "border border-line bg-white text-ink hover:border-brand-500 hover:text-brand-700",
  subtle: "bg-brand-50 text-brand-700 hover:bg-brand-100",
  danger: "bg-rose-700 text-white hover:bg-rose-800"
};

export default function Button({ children, variant = "primary", loading = false, className = "", type = "button", ...props }) {
  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      disabled={loading || props.disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-button px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden="true" size={17} className="animate-spin" />}
      {children}
    </button>
  );
}
