"use client";
import { browserClient } from "@/lib/browser";

export default function Easy({ id, on }: { id: string; on: boolean }) {
  async function toggle() {
    const { error } = await browserClient().from("users").update({ ui_mode: on ? "standard" : "easy" }).eq("id", id);
    if (error) return window.alert("Save nahi hua: " + error.message);
    window.location.reload();
  }
  return (
    <button onClick={toggle} aria-pressed={on} className="w-full rounded-xl border-2 border-[#0b7a73] bg-white p-4 text-lg font-semibold text-[#0b7a73] aria-pressed:bg-[#0b7a73] aria-pressed:text-white">
      {on ? "✓ Easy Mode" : "Easy Mode"}
    </button>
  );
}
