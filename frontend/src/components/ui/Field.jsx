export default function Field({ label, id, error, confidence, className = "", hint, as: Element = "input", children, ...inputProps }) {
  const fieldId = id || inputProps.name;
  const errorId = error && fieldId ? `${fieldId}-error` : undefined;
  const controlClass = "min-h-11 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="mb-1.5 flex min-h-0 items-center justify-between gap-2 text-sm font-semibold text-ink">
        <span>{label}</span>
        {confidence && <span className="rounded-full bg-brand-50 px-2 py-1 text-[11px] font-bold text-brand-700">{confidence}</span>}
      </label>
      {Element === "input"
        ? <input id={fieldId} aria-invalid={Boolean(error)} aria-describedby={errorId} className={controlClass} {...inputProps} />
        : <Element id={fieldId} aria-invalid={Boolean(error)} aria-describedby={errorId} className={controlClass} {...inputProps}>{children}</Element>}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={errorId} className="mt-1 flex min-h-0 items-center gap-1.5 text-xs font-semibold text-rose-700"><span aria-hidden="true">!</span>{error}</p>}
    </div>
  );
}
