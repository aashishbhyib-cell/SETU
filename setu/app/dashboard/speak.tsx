"use client";
import { useState } from "react";

export default function Speak({ text, lang }: { text: string; lang: string }) {
  const [failed, setFailed] = useState(false);
  function play() {
    if (!("speechSynthesis" in window)) return setFailed(true);
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "en" ? "en-IN" : "hi-IN";
    u.rate = 0.9;
    u.onerror = (e) => { if (e.error !== "canceled" && e.error !== "interrupted") setFailed(true); };
    window.speechSynthesis.speak(u);
  }
  return (
    <button onClick={play} aria-label={lang === "en" ? "Listen" : "सुनें"} className="shrink-0 rounded-full bg-[#0b7a73] text-white text-2xl w-14 h-14">
      {failed ? "🔇" : "🔊"}
    </button>
  );
}
