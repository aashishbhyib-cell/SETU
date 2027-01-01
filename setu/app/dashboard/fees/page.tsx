"use client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/browser";

type Pay = { id: string; receipt_no: number; amount: number; method: string; paid_on: string };
type Fee = { id: string; title: string; amount: number; due_date: string; students: { full_name: string }; payments: Pay[] };
const rs = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function Fees() {
  const [centre, setCentre] = useState("");
  const [students, setStudents] = useState<{ id: string; full_name: string }[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [form, setForm] = useState({ student: "", title: "", amount: "", due: "" });
  const [pay, setPay] = useState<Record<string, string>>({});
  const [method, setMethod] = useState("cash");
  const [msg, setMsg] = useState("Load ho raha hai...");
  const [busy, setBusy] = useState(false);

  async function load(note = "") {
    const db = browserClient();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return window.location.assign("/login");
    const me = await db.from("users").select("role, centre_id").eq("id", user.id).single();
    if (me.error) return setMsg(me.error.message);
    if (me.data.role === "centre_admin") {
      setCentre(me.data.centre_id);
      const s = await db.from("students").select("id, full_name").order("full_name");
      if (s.error) return setMsg(s.error.message);
      setStudents(s.data);
    }
    const f = await db.from("fee_records")
      .select("id, title, amount, due_date, students(full_name), payments(id, receipt_no, amount, method, paid_on)")
      .order("due_date");
    if (f.error) return setMsg("Fees load nahi hui: " + f.error.message);
    setFees(f.data as unknown as Fee[]);
    setMsg(note || (f.data.length ? "" : "Abhi koi fees nahi hai."));
  }
  useEffect(() => { load(); }, []);

  async function addFee(e: React.FormEvent) {
    e.preventDefault();
    if (!form.student || !form.title.trim() || !(Number(form.amount) > 0) || !form.due) return setMsg("Saari jaankari bharein.");
    setBusy(true);
    const { error } = await browserClient().from("fee_records").insert({
      student_id: form.student, centre_id: centre, title: form.title.trim(), amount: Number(form.amount), due_date: form.due });
    setBusy(false);
    if (error) return setMsg("Fees nahi judi: " + error.message);
    setForm({ student: "", title: "", amount: "", due: "" });
    load("Fees jud gayi.");
  }

  async function addPayment(f: Fee) {
    const amount = Number(pay[f.id]);
    if (!(amount > 0)) return setMsg("Payment ki rakam likhein.");
    if (!window.confirm(`${f.students.full_name}: ${rs(amount)} (${method}) jama karein? Baad mein badal nahi sakte.`)) return;
    setBusy(true);
    const { error } = await browserClient().from("payments").insert({ fee_id: f.id, amount, method });
    setBusy(false);
    if (error) return setMsg("Payment save nahi hua: " + error.message);
    setPay({ ...pay, [f.id]: "" });
    load("Payment save ho gaya.");
  }

  const field = "w-full rounded-xl border-2 border-slate-200 bg-white p-4 text-lg";
  const button = "w-full rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white disabled:opacity-50";
  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <a href="/dashboard" className="inline-block py-2 font-semibold text-[#2453d4]">Dashboard par wapas</a>
      <h1 className="text-xl font-extrabold">Fees</h1>
      {msg && <p role="status" className="font-semibold">{msg}</p>}
      {centre && (
        <form onSubmit={addFee} className="space-y-3">
          <select className={field} aria-label="Student" value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })}>
            <option value="">Student chunein</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
          <input className={field} placeholder="Jaise: January fees" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className={field} type="number" inputMode="decimal" placeholder="Rakam (₹)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <label className="block">Aakhri tareekh
            <input className={field} type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></label>
          <button className={button} disabled={busy}>Fees jodein</button>
          <select className={field} aria-label="Payment ka tareeka" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="cash">Payment: Cash</option><option value="upi">Payment: UPI</option><option value="bank">Payment: Bank</option>
          </select>
        </form>
      )}
      {fees.map((f) => {
        const paid = f.payments.reduce((n, p) => n + Math.round(p.amount * 100), 0) / 100;
        const due = Math.round((f.amount - paid) * 100) / 100;
        return (
          <section key={f.id} className="rounded-2xl bg-white p-4 space-y-2">
            <h2 className="font-extrabold">{f.students.full_name}: {f.title}</h2>
            <p>Total {rs(f.amount)}, jama {rs(paid)}, <b className={due > 0 ? "text-red-700" : "text-[#0b7a73]"}>baaki {rs(due)}</b></p>
            <p className="text-slate-600">Aakhri tareekh: {f.due_date}</p>
            {f.payments.map((p) => <p key={p.id} className="text-sm">Receipt #{p.receipt_no}: {rs(p.amount)}, {p.method}, {p.paid_on}</p>)}
            {centre && due > 0 && (
              <>
                <input className={field} type="number" inputMode="decimal" placeholder="Jama rakam" value={pay[f.id] ?? ""} onChange={(e) => setPay({ ...pay, [f.id]: e.target.value })} />
                <button className={button} disabled={busy} onClick={() => addPayment(f)}>Payment jama karein</button>
              </>
            )}
          </section>
        );
      })}
    </main>
  );
}
