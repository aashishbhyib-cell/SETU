"use client";
import { useState } from "react";
import { browserClient } from "@/lib/browser";

export default function Language({ id, current }: { id: string; current: string }) {
  const [failed, setFailed] = useState(false);
  async function pick(language: string) {
    const { error } = await browserClient().from("users").update({ language }).eq("id", id);
    if (error) return setFailed(true);
    window.location.reload();
  }
  return (
    <div className="flex gap-2">
      {[["hi", "हिन्दी"], ["en", "English"], ["hinglish", "Hinglish"]].map(([code, label]) => (
        <button key={code} onClick={() => pick(code)} aria-pressed={code === current}
          className="flex-1 rounded-xl border bg-white p-3 aria-pressed:bg-[#2453d4] aria-pressed:text-white">{label}</button>
      ))}
      {failed && <p role="alert" className="text-red-700">Error</p>}
    </div>
  );
}
