"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const supabase = createSupabaseBrowserClient();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";

  const [mode, setMode] = useState<"magic" | "password">("magic");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (typeof window !== "undefined" ? window.location.origin : "");

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setStatus("error");
      setMessage(error.message);
    } else {
      setStatus("sent");
    }
  }

  async function signInPassword(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setStatus("error");
      setMessage("Onjuiste inloggegevens.");
    } else {
      router.push(next);
      router.refresh();
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-10 flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 bg-yellow" />
          <span className="font-display text-[15px] font-black uppercase tracking-tight">Studio Brutaal</span>
        </div>

        <h1 className="sb-display mb-3 text-[clamp(34px,7vw,52px)]">
          Client
          <br />
          Portal
        </h1>
        <p className="mb-9 max-w-xs text-[var(--dim)]">
          Log in om je project te bekijken. Nog geen toegang? Neem contact op met je projectmanager.
        </p>

        {/* mode toggle */}
        <div className="mb-6 flex gap-1">
          <button
            onClick={() => { setMode("magic"); setStatus("idle"); }}
            className={`sb-mono px-3 py-2 text-[11px] uppercase tracking-[0.14em] ${mode === "magic" ? "bg-yellow text-[var(--ink)]" : "text-[var(--dim)]"}`}
          >
            Magic link
          </button>
          <button
            onClick={() => { setMode("password"); setStatus("idle"); }}
            className={`sb-mono px-3 py-2 text-[11px] uppercase tracking-[0.14em] ${mode === "password" ? "bg-yellow text-[var(--ink)]" : "text-[var(--dim)]"}`}
          >
            Wachtwoord
          </button>
        </div>

        {status === "sent" ? (
          <div className="border border-yellow bg-[var(--yellow-w)] p-5">
            <div className="sb-mono mb-1 text-[11px] uppercase tracking-[0.14em] text-yellow">Check je mail</div>
            <p className="text-sm text-[var(--paper)]">
              We hebben een beveiligde loginlink gestuurd naar <strong>{email}</strong>. Klik erop om direct in je projectomgeving te komen.
            </p>
          </div>
        ) : mode === "magic" ? (
          <form onSubmit={sendMagicLink} className="flex flex-col gap-3">
            <label className="sb-label" htmlFor="email">E-mail</label>
            <input
              id="email" type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="naam@bedrijf.nl" className="sb-input" autoComplete="email"
            />
            <button className="sb-btn sb-btn--solid mt-2" disabled={status === "loading"}>
              {status === "loading" ? "Versturen…" : "Stuur loginlink →"}
            </button>
          </form>
        ) : (
          <form onSubmit={signInPassword} className="flex flex-col gap-3">
            <label className="sb-label" htmlFor="email2">E-mail</label>
            <input
              id="email2" type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="naam@bedrijf.nl" className="sb-input" autoComplete="email"
            />
            <label className="sb-label mt-1" htmlFor="pw">Wachtwoord</label>
            <input
              id="pw" type="password" required value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" className="sb-input" autoComplete="current-password"
            />
            <button className="sb-btn sb-btn--solid mt-2" disabled={status === "loading"}>
              {status === "loading" ? "Inloggen…" : "Inloggen →"}
            </button>
          </form>
        )}

        {status === "error" && <p className="mt-4 text-sm text-yellow">{message}</p>}

        <p className="mt-10 text-xs text-[var(--faint)]">
          Studio Brutaal — Project Hub · Je gegevens zijn alleen zichtbaar voor jou en je projectteam.
        </p>
      </div>
    </main>
  );
}
