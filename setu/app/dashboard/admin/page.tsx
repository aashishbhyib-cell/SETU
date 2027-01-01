"use client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/browser";

type Item = Record<string, any>;

export default function Admin() {
  const [role, setRole] = useState("");
  const [data, setData] = useState<{ a: Item[]; b: Item[]; c: Item[] }>({ a: [], b: [], c: [] });
  const [f, setF] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const db = () => browserClient();

  async function load() {
    const { data: { user } } = await db().auth.getUser();
    if (!user) return window.location.assign("/login");
    const me = await db().from("users").select("role").eq("id", user.id).single();
    if (me.error) return setMsg(me.error.message);
    setRole(me.data.role);
    const res = me.data.role === "super_admin"
      ? await Promise.all([db().from("tuition_centres").select("*").order("name"), db().from("plans").select("*").order("price")])
      : await Promise.all([db().rpc("list_teachers"), db().from("batches").select("id, name, teacher_id").order("name"), db().from("students").select("id, full_name").order("full_name")]);
    const bad = res.find((r) => r.error);
    if (bad?.error) return setMsg(bad.error.message);
    setData({ a: res[0].data ?? [], b: res[1].data ?? [], c: res[2]?.data ?? [] });
  }
  useEffect(() => { load(); }, []);

  async function run(action: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true); setMsg("");
    const { error } = await action();
    setBusy(false);
    if (error) return setMsg("Nahi hua: " + error.message);
    setMsg("Ho gaya."); load();
  }

  const field = "w-full rounded-xl border-2 border-slate-200 bg-white p-4 text-lg";
  const button = "w-full rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white disabled:opacity-50";
  const input = (key: string, hint: string) => (
    <input className={field} placeholder={hint} aria-label={hint} value={f[key] ?? ""} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
  );
  return (
    <main className="mx-auto max-w-md p-4 space-y-3">
      <a href="/dashboard" className="inline-block py-2 font-semibold text-[#2453d4]">Dashboard par wapas</a>
      {msg && <p role="status" className="font-semibold">{msg}</p>}
      {role === "centre_admin" && (
        <>
          <h1 className="text-xl font-extrabold">Teacher jodein</h1>
          {input("teacher", "Teacher ka 10 digit number")}
          <button className={button} disabled={busy} onClick={() => run(() => db().rpc("add_teacher", { p: f.teacher }))}>Teacher banayein</button>
          <h2 className="text-xl font-extrabold">Batch ka teacher</h2>
          {data.b.map((b) => (
            <label key={b.id} className="block">{b.name}
              <select className={field} disabled={busy} value={b.teacher_id ?? ""} onChange={(e) => run(() => db().from("batches").update({ teacher_id: e.target.value || null }).eq("id", b.id))}>
                <option value="">Koi teacher nahi</option>
                {data.a.map((t) => <option key={t.id} value={t.id}>{t.phone.slice(2)}</option>)}
              </select>
            </label>
          ))}
          <h2 className="text-xl font-extrabold">Parent ko bachche se jodein</h2>
          <p className="text-slate-600">Number parent se khud milkar confirm karein.</p>
          <select className={field} aria-label="Student" value={f.student ?? ""} onChange={(e) => setF({ ...f, student: e.target.value })}>
            <option value="">Student chunein</option>
            {data.c.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
          {input("parent", "Parent ka 10 digit number")}
          <button className={button} disabled={busy || !f.student} onClick={() => run(() => db().rpc("link_parent", { s: f.student, p: f.parent }))}>Jodein</button>
        </>
      )}
      {role === "super_admin" && (
        <>
          <h1 className="text-xl font-extrabold">Naya tuition centre</h1>
          {input("name", "Centre ka naam")}
          {input("admin", "Admin ka 10 digit number")}
          <button className={button} disabled={busy || !f.name?.trim()} onClick={() => run(() => db().rpc("create_centre", { n: f.name.trim(), p: f.admin }))}>Centre banayein</button>
          {data.a.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl bg-white p-4">
              <span>{c.name} ({c.status})</span>
              <button className="font-semibold text-[#2453d4]" disabled={busy}
                onClick={() => window.confirm(`${c.name}: pakka?`) && run(() => db().from("tuition_centres").update({ status: c.status === "approved" ? "suspended" : "approved" }).eq("id", c.id))}>
                {c.status === "approved" ? "Suspend" : "Approve"}
              </button>
            </div>
          ))}
          <h2 className="text-xl font-extrabold">Plans (₹ per month)</h2>
          {data.b.map((p) => (
            <label key={p.name} className="flex items-center justify-between">{p.name}
              <input type="number" className="w-32 rounded-xl border-2 bg-white p-3" defaultValue={p.price}
                onBlur={(e) => Number(e.target.value) !== p.price && e.target.value !== "" && run(() => db().from("plans").update({ price: Number(e.target.value) }).eq("name", p.name))} />
            </label>
          ))}
        </>
      )}
    </main>
  );
}
