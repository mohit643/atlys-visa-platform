"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check, Compass, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const homes = { USER: "/dashboard", AGENT: "/agent", ADMIN: "/admin" };

export default function LoginPage() {
  const [error, setError] = useState("");
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { login, register } = useAuth();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const account = mode === "login"
        ? await login(email, password)
        : await register({ name, email, password });
      router.push(homes[account.role] || "/dashboard");
    } catch (reason) {
      setError(reason.message || "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid min-h-[76vh] max-w-6xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_.85fr] lg:px-8">
      <section className="hidden lg:block">
        <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700"><ShieldCheck size={14} /> A calmer way to get there</div>
        <h1 className="mt-5 max-w-lg text-5xl font-black leading-[1.06] tracking-[-.06em] text-ink">Welcome back to your next chapter.</h1>
        <p className="mt-4 max-w-md text-base leading-7 text-muted">Your applications, documents and travel plans are right where you left them.</p>
        <div className="mt-8 overflow-hidden rounded-[28px]">
          <img src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=85" alt="Boat on a clear blue lake" className="h-[340px] w-full object-cover" />
        </div>
        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-500"><Check size={16} className="text-emerald-500" /> Your travel plans, all in one place.</div>
      </section>

      <section className="mx-auto w-full max-w-md">
        <div className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-card sm:p-8">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Compass size={23} /></span>
          <h2 className="mt-5 text-2xl font-black tracking-tight text-ink">{mode === "login" ? "Sign in to Wayfare" : "Create your Wayfare account"}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">{mode === "login" ? "Sign in to view your applications and continue planning." : "Create a secure traveler profile and start planning your next trip."}</p>
          <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            {[["login", "Log in"], ["signup", "Sign up"]].map(([value, label]) => <button key={value} type="button" onClick={() => { setMode(value); setError(""); }} className={`rounded-lg py-2 text-xs font-extrabold transition ${mode === value ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink"}`}>{label}</button>)}
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

          <form onSubmit={submit} className="mt-4 space-y-3">
            {mode === "signup" && <label className="block text-xs font-bold text-slate-600">Your name<input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-brand-400" placeholder="Priya Sharma" /></label>}
            <label className="block text-xs font-bold text-slate-600">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-brand-400" placeholder="you@example.com" /></label>
            <label className="block text-xs font-bold text-slate-600">Password<input required type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "signup" ? 12 : 1} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-brand-400" placeholder="Enter your password" /></label>
            {mode === "signup" && <p className="text-[11px] leading-5 text-muted">Use at least 12 characters with uppercase and lowercase letters, a number, and a symbol.</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60">{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={16} /></button>
          </form>

          <div className="mt-6 rounded-xl bg-slate-50 p-3.5 text-xs leading-5 text-slate-500">
            <div className="flex items-center gap-2 font-bold text-ink"><UserRound size={14} /> Secure account access</div>
            <p className="mt-1">Your account role and application access are managed by the server.</p>
          </div>
          <p className="mt-5 text-center text-xs text-muted">Just looking around? <Link href="/" className="font-bold text-brand-700">Explore destinations</Link></p>
        </div>
      </section>
    </div>
  );
}
