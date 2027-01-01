"use client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/browser";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
type Mark = { id: string; name: string; present: boolean };

export default function Attendance() {
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [batch, setBatch] = useState("");
  const [day, setDay] = useState(today());
  const [list, setList] = useState<Mark[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    browserClient().from("batches").select("id, name").order("name").then(({ data, error }) => {
      if (error) setMsg(error.message); else setBatches(data);
    });
  }, []);

  useEffect(() => {
    let stale = false;
    setList([]); setMsg("");
    if (!batch || !day) return;
    (async () => {
      const db = browserClient();
      const s = await db.from("student_enrolments").select("student_id, students(full_name)").eq("batch_id", batch);
      const a = await db.from("attendance").select("student_id, status").eq("batch_id", batch).eq("day", day);
      if (stale) return;
      if (s.error || a.error) return setMsg("Load nahi hua: " + (s.error ?? a.error)!.message);
      const rows = s.data as unknown as { student_id: string; students: { full_name: string } }[];
      setList(rows.map((r) => ({ id: r.student_id, name: r.students.full_name,
        present: a.data.find((x) => x.student_id === r.student_id)?.status !== "absent" })));
      setMsg(a.data.length ? "Is din ki attendance pehle se save hai." : "Abhi save nahi hui hai.");
    })();
    return () => { stale = true; };
  }, [batch, day]);

  async function save() {
    setBusy(true);
    const { error } = await browserClient().from("attendance").upsert(
      list.map((s) => ({ student_id: s.id, batch_id: batch, day, status: s.present ? "present" : "absent" })),
      { onConflict: "student_id,batch_id,day" });
    setBusy(false);
    setMsg(error ? "Save nahi hua: " + error.message : "Attendance save ho gayi.");
  }

  const field = "w-full rounded-xl border-2 border-slate-200 bg-white p-4 text-lg";
  return (
    <main className="mx-auto max-w-md p-4 space-y-3">
      <a href="/dashboard" className="inline-block py-2 font-semibold text-[#2453d4]">Dashboard par wapas</a>
      <h1 className="text-xl font-extrabold">Attendance</h1>
      <select className={field} value={batch} disabled={busy} onChange={(e) => setBatch(e.target.value)} aria-label="Batch">
        <option value="">Batch chunein</option>
        {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
      <input type="date" className={field} value={day} max={today()} disabled={busy} onChange={(e) => setDay(e.target.value)} aria-label="Date" />
      {msg && <p role="status" className="font-semibold">{msg}</p>}
      {list.map((s) => (
        <button key={s.id} disabled={busy} onClick={() => setList(list.map((x) => x.id === s.id ? { ...x, present: !x.present } : x))}
          className={`flex w-full justify-between rounded-xl p-4 text-lg text-white ${s.present ? "bg-[#0b7a73]" : "bg-red-700"}`}>
          <span>{s.name}</span><span>{s.present ? "✓ Present" : "✗ Absent"}</span>
        </button>
      ))}
      {list.length > 0 && <button onClick={save} disabled={busy} className="w-full rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white disabled:opacity-50">Save attendance</button>}
    </main>
  );
}
