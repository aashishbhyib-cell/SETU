"use client";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { text, type Lang } from "@/lib/i18n";

export default function Login() {
  const [lang, setLang] = useState<Lang>("hinglish");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const t = text[lang];

  async function go(mode: "login" | "signup") {
    if (!/^[6-9]\d{9}$/.test(phone) || password.length < 8) return setError(t.bad);
    setBusy(true); setError("");
    const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const creds = { phone: `+91${phone}`, password };
    const { data, error } = mode === "login" ? await db.auth.signInWithPassword(creds) : await db.auth.signUp(creds);
    if (error || !data.session) { setBusy(false); return setError(t.fail + (error?.message ?? "OTP verification pending")); }
    window.location.assign("/dashboard");
  }

  const field = "w-full rounded-xl border-2 border-slate-200 p-4 text-lg focus:border-[#2453d4] outline-none";
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <form className="w-full max-w-sm rounded-2xl bg-white overflow-hidden" onSubmit={(e) => { e.preventDefault(); go("login"); }}>
        <header className="bg-[#0b1f4d] text-white p-6">
          <svg viewBox="0 0 64 32" className="w-16" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden>
            <path d="M2 28C14 4 50 4 62 28" stroke="#2fd0c3" /><path d="M2 28h60M20 14v14M32 10v18M44 14v14" />
          </svg>
          <h1 className="text-4xl font-extrabold">SETU</h1>
          <p>{t.tag}</p>
        </header>
        <div className="p-6 space-y-3">
          <div className="flex gap-2">
            {(["hi", "en", "hinglish"] as Lang[]).map((l) => (
              <button type="button" key={l} onClick={() => { setLang(l); setError(""); }} aria-pressed={l === lang}
                className="flex-1 rounded-lg border p-2 aria-pressed:bg-[#2453d4] aria-pressed:text-white">
                {{ hi: "हिन्दी", en: "English", hinglish: "Hinglish" }[l]}
              </button>
            ))}
          </div>
          <input className={field} inputMode="numeric" maxLength={10} placeholder={t.phone} aria-label={t.phone} value={phone} onChange={(e) => setPhone(e.target.value)} />
          <input className={field} type="password" placeholder={t.password} aria-label={t.password} value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white disabled:opacity-50">{t.login}</button>
          <button type="button" disabled={busy} onClick={() => go("signup")} className="w-full p-3 font-semibold text-[#2453d4]">{t.signup}</button>
        </div>
      </form>
    </main>
  );
}
