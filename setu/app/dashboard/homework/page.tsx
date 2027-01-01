"use client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/browser";

const days = ["Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar", "Ravivar"];
type Work = { id: string; title: string; due_date: string; homework_done: { student_id: string }[] };
type Slot = { id: string; weekday: number; start_time: string; subject: string };
type Kid = { id: string; name: string };

export default function Homework() {
  const [staff, setStaff] = useState(false);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [batch, setBatch] = useState("");
  const [kids, setKids] = useState<Kid[]>([]);
  const [work, setWork] = useState<Work[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [hw, setHw] = useState({ title: "", due: "" });
  const [slot, setSlot] = useState({ day: "1", time: "", subject: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const db = browserClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return window.location.assign("/login");
      const me = await db.from("users").select("role").eq("id", user.id).single();
      const b = await db.from("batches").select("id, name").order("name");
      if (me.error || b.error) return setMsg((me.error ?? b.error)!.message);
      setStaff(me.data.role === "teacher" || me.data.role === "centre_admin");
      setBatches(b.data);
    })();
  }, []);

  async function load(id: string) {
    setBatch(id); setWork([]); setSlots([]); setKids([]);
    if (!id) return;
    const db = browserClient();
    const s = await db.from("student_enrolments").select("student_id, students(full_name)").eq("batch_id", id);
    const h = await db.from("homework").select("id, title, due_date, homework_done(student_id)").eq("batch_id", id).order("due_date", { ascending: false });
    const t = await db.from("timetable").select("id, weekday, start_time, subject").eq("batch_id", id).order("weekday").order("start_time");
    if (s.error || h.error || t.error) return setMsg((s.error ?? h.error ?? t.error)!.message);
    const rows = s.data as unknown as { student_id: string; students: { full_name: string } }[];
    setKids(rows.map((r) => ({ id: r.student_id, name: r.students.full_name })));
    setWork(h.data as Work[]); setSlots(t.data);
  }

  async function run(action: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true); setMsg("");
    const { error } = await action();
    setBusy(false);
    if (error) return setMsg("Save nahi hua: " + error.message);
    setMsg("Save ho gaya."); await load(batch);
  }

  const db = () => browserClient();
  const field = "w-full rounded-xl border-2 border-slate-200 bg-white p-4 text-lg";
  const button = "w-full rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white disabled:opacity-50";
  return (
    <main className="mx-auto max-w-md p-4 space-y-3">
      <a href="/dashboard" className="inline-block py-2 font-semibold text-[#2453d4]">Dashboard par wapas</a>
      <h1 className="text-xl font-extrabold">Homework aur timetable</h1>
      {msg && <p role="status" className="font-semibold">{msg}</p>}
      <select className={field} aria-label="Batch" value={batch} disabled={busy} onChange={(e) => { setMsg(""); load(e.target.value); }}>
        <option value="">Batch chunein</option>
        {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
      {batch && staff && (
        <>
          <input className={field} placeholder="Homework, jaise: Chapter 2 ke sawaal" value={hw.title} onChange={(e) => setHw({ ...hw, title: e.target.value })} />
          <input className={field} type="date" aria-label="Aakhri tareekh" value={hw.due} onChange={(e) => setHw({ ...hw, due: e.target.value })} />
          <button className={button} disabled={busy || !hw.title.trim() || !hw.due}
            onClick={() => run(() => db().from("homework").insert({ batch_id: batch, title: hw.title.trim(), due_date: hw.due })).then(() => setHw({ title: "", due: "" }))}>Homework dein</button>
        </>
      )}
      {batch && <h2 className="font-extrabold">Homework</h2>}
      {work.map((w) => (
        <section key={w.id} className="rounded-2xl bg-white p-4 space-y-2">
          <p className="font-semibold">{w.title}</p>
          <p className="text-slate-600">Aakhri tareekh: {w.due_date}</p>
          {kids.map((k) => {
            const done = w.homework_done.some((d) => d.student_id === k.id);
            return (
              <button key={k.id} disabled={!staff || busy} className={`flex w-full justify-between rounded-xl border-2 p-3 ${done ? "border-[#0b7a73] text-[#0b7a73]" : "border-slate-200"}`}
                onClick={() => run(() => done
                  ? db().from("homework_done").delete().match({ homework_id: w.id, student_id: k.id })
                  : db().from("homework_done").insert({ homework_id: w.id, student_id: k.id }))}>
                <span>{k.name}</span><span>{done ? "✓ Poora" : "Baaki"}</span>
              </button>
            );
          })}
        </section>
      ))}
      {batch && <h2 className="font-extrabold">Timetable</h2>}
      {slots.map((s) => (
        <p key={s.id} className="flex justify-between rounded-xl bg-white p-3">
          <span>{days[s.weekday - 1]} {s.start_time.slice(0, 5)}, {s.subject}</span>
          {staff && <button disabled={busy} className="text-red-700" onClick={() => run(() => db().from("timetable").delete().eq("id", s.id))}>Hatayein</button>}
        </p>
      ))}
      {batch && staff && (
        <>
          <select className={field} aria-label="Din" value={slot.day} onChange={(e) => setSlot({ ...slot, day: e.target.value })}>
            {days.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
          </select>
          <input className={field} type="time" aria-label="Samay" value={slot.time} onChange={(e) => setSlot({ ...slot, time: e.target.value })} />
          <input className={field} placeholder="Subject" value={slot.subject} onChange={(e) => setSlot({ ...slot, subject: e.target.value })} />
          <button className={button} disabled={busy || !slot.time || !slot.subject.trim()}
            onClick={() => run(() => db().from("timetable").insert({ batch_id: batch, weekday: Number(slot.day), start_time: slot.time, subject: slot.subject.trim() }))}>Timetable mein jodein</button>
        </>
      )}
    </main>
  );
}
