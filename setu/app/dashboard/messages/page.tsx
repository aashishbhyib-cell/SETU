"use client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/browser";

type Msg = { id: string; body: string; sender_id: string; from_staff: boolean; created_at: string };

export default function Messages() {
  const [me, setMe] = useState("");
  const [students, setStudents] = useState<{ id: string; full_name: string }[]>([]);
  const [student, setStudent] = useState("");
  const [list, setList] = useState<Msg[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const db = browserClient();
    db.auth.getUser().then(({ data }) => (data.user ? setMe(data.user.id) : window.location.assign("/login")));
    db.from("students").select("id, full_name").order("full_name").then((r) => (r.error ? setError(r.error.message) : setStudents(r.data)));
    const timer = setInterval(() => setTick((n) => n + 1), 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let stale = false;
    if (student) browserClient().from("messages").select("*").eq("student_id", student).order("created_at", { ascending: false }).limit(50)
      .then((r) => { if (stale) return; if (r.error) setError(r.error.message); else setList([...r.data].reverse()); });
    return () => { stale = true; };
  }, [student, tick]);

  async function send() {
    setBusy(true); setError("");
    const r = await browserClient().from("messages").insert({ student_id: student, body: body.trim() });
    setBusy(false);
    if (r.error) return setError("Message nahi gaya: " + r.error.message);
    setBody(""); setTick((n) => n + 1);
  }

  const field = "w-full rounded-xl border-2 border-slate-200 bg-white p-4 text-lg";
  return (
    <main className="mx-auto max-w-md p-4 space-y-3">
      <a href="/dashboard" className="inline-block py-2 font-semibold text-[#2453d4]">Dashboard par wapas</a>
      <h1 className="text-xl font-extrabold">Messages</h1>
      <select className={field} aria-label="Student" value={student} onChange={(e) => { setList([]); setBody(""); setStudent(e.target.value); }}>
        <option value="">Student chunein</option>
        {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
      </select>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {list.map((m) => (
        <div key={m.id} className={`max-w-[85%] rounded-2xl p-3 ${m.sender_id === me ? "ml-auto bg-[#2453d4] text-white" : "bg-white"}`}>
          <p className="text-sm opacity-70">{m.sender_id === me ? "Aap" : m.from_staff ? "Centre" : "Parent"}</p>
          <p className="break-words">{m.body}</p>
        </div>
      ))}
      {student && (
        <>
          <textarea className={field} maxLength={1000} placeholder="Message likhein" value={body} onChange={(e) => setBody(e.target.value)} />
          <button disabled={busy || !body.trim()} onClick={send} className="w-full rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white disabled:opacity-50">Bhejein</button>
        </>
      )}
    </main>
  );
}
