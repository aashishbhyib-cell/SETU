"use client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/browser";

export default function Manage() {
  const [centre, setCentre] = useState("");
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [batchName, setBatchName] = useState("");
  const [name, setName] = useState("");
  const [batch, setBatch] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const db = browserClient();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return window.location.assign("/login");
    const me = await db.from("users").select("role, centre_id").eq("id", user.id).single();
    if (me.error || me.data.role !== "centre_admin") return setMsg("Ye page sirf Centre Admin ke liye hai.");
    setCentre(me.data.centre_id);
    const b = await db.from("batches").select("id, name").order("name");
    if (b.error) return setMsg(b.error.message);
    setBatches(b.data);
  }
  useEffect(() => { load(); }, []);

  async function addBatch(e: React.FormEvent) {
    e.preventDefault();
    if (!batchName.trim()) return;
    setBusy(true);
    const { error } = await browserClient().from("batches").insert({ centre_id: centre, name: batchName.trim() });
    setBusy(false);
    if (error) return setMsg("Batch nahi juda: " + error.message);
    setBatchName(""); setMsg("Batch jud gaya."); load();
  }

  async function addStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !batch) return setMsg("Naam likhein aur batch chunein.");
    setBusy(true);
    const db = browserClient();
    const s = await db.from("students").insert({ centre_id: centre, full_name: name.trim() }).select("id").single();
    if (s.error) { setBusy(false); return setMsg("Student nahi juda: " + s.error.message); }
    const en = await db.from("student_enrolments").insert({ student_id: s.data.id, batch_id: batch, centre_id: centre });
    setBusy(false);
    if (en.error) return setMsg("Student juda, par batch mein nahi gaya: " + en.error.message);
    setName(""); setMsg("Student jud gaya.");
  }

  const field = "w-full rounded-xl border-2 border-slate-200 bg-white p-4 text-lg";
  const button = "w-full rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white disabled:opacity-50";
  return (
    <main className="mx-auto max-w-md p-4 space-y-6">
      <a href="/dashboard" className="inline-block py-2 font-semibold text-[#2453d4]">Dashboard par wapas</a>
      {msg && <p role="status" className="rounded-xl bg-white p-4 font-semibold">{msg}</p>}
      <form onSubmit={addBatch} className="space-y-3">
        <h1 className="text-xl font-extrabold">Naya batch</h1>
        <input className={field} placeholder="Jaise: Class 8 Maths" value={batchName} onChange={(e) => setBatchName(e.target.value)} />
        <button className={button} disabled={busy || !centre}>Batch jodein</button>
      </form>
      <form onSubmit={addStudent} className="space-y-3">
        <h2 className="text-xl font-extrabold">Naya student</h2>
        <input className={field} placeholder="Student ka naam" value={name} onChange={(e) => setName(e.target.value)} />
        <select className={field} value={batch} onChange={(e) => setBatch(e.target.value)} aria-label="Batch">
          <option value="">Batch chunein</option>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button className={button} disabled={busy || !centre}>Student jodein</button>
      </form>
    </main>
  );
}
