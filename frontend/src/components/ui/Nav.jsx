"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, Plane, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Button from "./Button";

const dashboard = { USER: "/applications", AGENT: "/applications", ADMIN: "/admin/review" };

export default function Nav({ locale = "en" }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const arabic = locale === "ar";
  const otherLocale = arabic ? "en" : "ar";
  const localizedPath = (path) => `/${locale}${path === "/" ? "" : path}`;
  const switchPath = pathname.replace(/^\/(en|ar)(?=\/|$)/, `/${otherLocale}`);
  const labels = arabic
    ? { destinations: "الوجهات", assistant: "مساعد الرحلة", tools: "الأدوات", account: "طلباتي", signIn: "تسجيل الدخول" }
    : { destinations: "Destinations", assistant: "AI trip check", tools: "AI tools", account: "My applications", signIn: "Sign in" };
  const links = [
    [labels.destinations, localizedPath("/destinations")],
    [labels.assistant, localizedPath("/assistant")],
    [labels.tools, localizedPath("/tools")]
  ];

  async function signOut() {
    try {
      await logout();
    } finally {
      router.push(localizedPath("/"));
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href={localizedPath("/")} className="flex min-h-11 items-center gap-2 font-black tracking-tight text-ink" aria-label="TripPermit home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><Plane size={18} /></span>
          <span>TripPermit<span className="text-accent">.</span></span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          {links.map(([label, href]) => <Link key={href} className="min-h-11 content-center text-sm font-semibold text-muted hover:text-brand-700" href={href}>{label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link className="grid min-h-11 min-w-11 place-items-center rounded-lg border border-line px-2 text-xs font-bold text-ink" href={switchPath} hrefLang={otherLocale} aria-label={arabic ? "Switch to English" : "التبديل إلى العربية"}>{otherLocale.toUpperCase()}</Link>
          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-muted">{user.role}</span>
              <Link href={localizedPath(dashboard[user.role] || "/applications")} className="min-h-11 content-center rounded-button bg-brand-600 px-4 text-sm font-bold text-white">{labels.account}</Link>
              <button onClick={signOut} className="min-h-11 rounded-button px-3 text-sm font-semibold text-muted hover:bg-canvas">Sign out</button>
            </div>
          ) : <Link className="hidden min-h-11 content-center rounded-button bg-brand-600 px-4 text-sm font-bold text-white sm:block" href={localizedPath("/sign-in")}>{labels.signIn}</Link>}
          <button type="button" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((value) => !value)} className="grid min-h-11 min-w-11 place-items-center rounded-lg border border-line md:hidden">{open ? <X size={19} /> : <Menu size={19} />}</button>
        </div>
      </div>
      {open && <nav className="border-t border-line bg-white p-3 md:hidden" aria-label="Mobile navigation">
        {links.map(([label, href]) => <Link onClick={() => setOpen(false)} key={href} className="block min-h-11 content-center rounded-lg px-3 text-sm font-semibold text-ink hover:bg-canvas" href={href}>{label}</Link>)}
        <Link onClick={() => setOpen(false)} className="block min-h-11 content-center rounded-lg px-3 text-sm font-semibold text-ink hover:bg-canvas" href={localizedPath(user ? (dashboard[user.role] || "/applications") : "/sign-in")}>{user ? labels.account : labels.signIn}</Link>
        {user && <Button variant="secondary" className="mt-2 w-full" onClick={signOut}>Sign out</Button>}
      </nav>}
    </header>
  );
}
