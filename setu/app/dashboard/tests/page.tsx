"use client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/browser";

type Test = { id: string; batch_id: string; subject: string; test_date: string; max_marks: number };
type Result = Omit<Test, "id" | "batch_id"> & { test_id: string; marks: number; rank: number; batch_size: number; average: number; highest: number };

export default function Tests() {
  const [role, setRole] = useState("");
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [kids, setKids] = useState<{ name: string; results: Result[] }[]>([]);
  const [form, setForm] = useState({ batch: "", subject: "", date: "", max: "" });
  const [test, setTest] = useState("");
  const [students, setStudents] = useState<{ id: string; name: string }[]>([]);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const db = browserClient();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return window.location.assign("/login");
    const me = await db.from("users").select("role").eq("id", user.id).single();
    if (me.error) return setMsg(me.error.message);
    setRole(me.data.role);
    if (me.data.role === "parent") {
      const s = await db.from("students").select("id, full_name");
      if (s.error) return setMsg(s.error.message);
      const out = [];
      for (const k of s.data) {
        const r = await db.rpc("result_summary", { s: k.id });
        if (r.error) return setMsg(r.error.message);
        out.push({ name: k.full_name as string, results: r.data as Result[] });
      }
      return setKids(out);
    }
    const b = await db.from("batches").select("id, name").order("name");
    const t = await db.from("tests").select("*").order("test_date", { ascending: false });
    if (b.error || t.error) return setMsg((b.error ?? t.error)!.message);
    setBatches(b.data); setTests(t.data as Test[]);
  }
  useEffect(() => { load(); }, []);

  async function open(id: string) {
    setTest(id); setStudents([]); setMarks({}); setMsg("");
    const t = tests.find((x) => x.id === id);
    if (!t) return;
    const db = browserClient();
    const s = await db.from("student_enrolments").select("student_id, students(full_name)").eq("batch_id", t.batch_id);
    const r = await db.from("test_results").select("student_id, marks").eq("test_id", id);
    if (s.error || r.error) return setMsg((s.error ?? r.error)!.message);
    const rows = s.data as unknown as { student_id: string; students: { full_name: string } }[];
    setStudents(rows.map((x) => ({ id: x.student_id, name: x.students.full_name })));
    setMarks(Object.fromEntries(r.data.map((x) => [x.student_id, String(x.marks)])));
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!form.batch || !form.subject.trim() || !form.date || !(Number(form.max) > 0)) return setMsg("Saari jaankari bharein.");
    setBusy(true);
    const { error } = await browserClient().from("tests").insert({ batch_id: form.batch, subject: form.subject.trim(), test_date: form.date, max_marks: Number(form.max) });
    setBusy(false);
    if (error) return setMsg("Test nahi juda: " + error.message);
    setForm({ batch: "", subject: "", date: "", max: "" }); setMsg("Test jud gaya."); load();
  }

  async function save() {
    // blank means not appeared, so no row is written
    const rows = students.filter((s) => (marks[s.id] ?? "") !== "").map((s) => ({ test_id: test, student_id: s.id, marks: Number(marks[s.id]) }));
    if (!rows.length) return setMsg("Kam se kam ek student ke marks likhein.");
    setBusy(true);
    const { error } = await browserClient().from("test_results").upsert(rows, { onConflict: "test_id,student_id" });
    setBusy(false);
    setMsg(error ? "Save nahi hua: " + error.message : "Marks save ho gaye.");
  }

  const field = "w-full rounded-xl border-2 border-slate-200 bg-white p-4 text-lg";
  const button = "w-full rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white disabled:opacity-50";
  return (
    <main className="mx-auto max-w-md p-4 space-y-3">
      <a href="/dashboard" className="inline-block py-2 font-semibold text-[#2453d4]">Dashboard par wapas</a>
      <h1 className="text-xl font-extrabold">Tests aur results</h1>
      {msg && <p role="status" className="font-semibold">{msg}</p>}
      {(role === "teacher" || role === "centre_admin") && (
        <>
          <form onSubmit={create} className="space-y-3">
            <select className={field} aria-label="Batch" value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })}>
              <option value="">Batch chunein</option>
              {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input className={field} placeholder="Subject, jaise Maths" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            <input className={field} type="date" aria-label="Test ki tareekh" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <input className={field} type="number" inputMode="decimal" placeholder="Poore marks" value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} />
            <button className={button} disabled={busy}>Test banayein</button>
          </form>
          <select className={field} aria-label="Test" value={test} onChange={(e) => open(e.target.value)}>
            <option value="">Marks bharne ke liye test chunein</option>
            {tests.map((t) => <option key={t.id} value={t.id}>{t.subject}, {t.test_date}</option>)}
          </select>
          {students.map((s) => (
            <label key={s.id} className="flex items-center justify-between gap-3 text-lg">{s.name}
              <input className="w-28 rounded-xl border-2 bg-white p-3" type="number" inputMode="decimal" value={marks[s.id] ?? ""} onChange={(e) => setMarks({ ...marks, [s.id]: e.target.value })} />
            </label>
          ))}
          {students.length > 0 && <button className={button} disabled={busy} onClick={save}>Marks save karein</button>}
        </>
      )}
      {kids.map((k) => (
        <section key={k.name} className="rounded-2xl bg-white p-4 space-y-3">
          <h2 className="font-extrabold">{k.name}</h2>
          {k.results.length === 0 && <p>Abhi koi result nahi hai.</p>}
          {k.results.map((r) => (
            <div key={r.test_id}>
              <p className="font-semibold">{r.subject}: {r.marks}/{r.max_marks}, rank {r.rank} of {r.batch_size}</p>
              <p className="text-slate-600">Class average {r.average}, sabse zyada {r.highest}</p>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
