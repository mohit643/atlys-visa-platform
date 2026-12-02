"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Compass, LogOut, Search } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const roleHome = { USER: "/dashboard", AGENT: "/agent", ADMIN: "/admin" };

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  async function signOut() {
    try {
      await logout();
    } finally {
      router.push("/");
    }
  }

  function openSearch() {
    if (pathname === "/") {
      document.getElementById("destinations")?.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push("/#destinations");
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Wayfare home">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-blue-200">
            <Compass size={21} strokeWidth={2.2} />
          </span>
          <span className="text-[19px] font-extrabold tracking-[-0.06em] text-ink">wayfare<span className="text-brand-600">.</span></span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
          <Link className="transition hover:text-brand-600" href="/#destinations">Explore visas</Link>
          <Link className="transition hover:text-brand-600" href="/#how-it-works">How it works</Link>
          <button onClick={openSearch} className="flex items-center gap-2 transition hover:text-brand-600">
            <Search size={16} /> Search
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {user && <span className="hidden rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] font-extrabold uppercase tracking-wide text-brand-700 sm:inline">{user.role}</span>}
          {user && <button onClick={signOut} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:text-rose-700"><LogOut size={14} /><span className="hidden sm:inline">Sign out</span></button>}
          <Link href={user ? roleHome[user.role] : "/login"} className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700 sm:px-5 sm:text-sm">
            <span className="hidden sm:inline">{user ? "Dashboard" : "Log in"}</span>
            <span className="sm:hidden">{user ? user.avatar : "Log in"}</span>
            <ArrowUpRight size={15} className="hidden sm:block" />
          </Link>
        </div>
      </div>
    </header>
  );
}
