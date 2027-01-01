"use client";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export default function Logout() {
  const [msg, setMsg] = useState("Logout");
  async function out() {
    const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await db.auth.signOut();
    if (error) return setMsg("Logout nahi hua, dobara dabayein");
    window.location.assign("/login");
  }
  return <button onClick={out} className="rounded-xl border border-white/40 px-4 py-3 font-semibold">{msg}</button>;
}
