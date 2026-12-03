export default function Card({ children, className = "", as: Component = "section", ...props }) {
  return <Component className={`rounded-2xl border border-line bg-white ${className}`} {...props}>{children}</Component>;
}
