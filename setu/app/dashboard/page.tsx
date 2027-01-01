import { redirect } from "next/navigation";
import { serverClient } from "@/lib/server";
import Logout from "./logout";

type Role = "parent" | "teacher" | "centre_admin" | "super_admin";
type Row = { id: string; name: string; note: string };

const screens: Record<Role, { title: string; list: string; empty: string; soon: string[] }> = {
  parent: { title: "Parent", list: "Aapke bachche", empty: "Abhi koi bachcha juda nahi hai. Apne tuition centre se link karwayein.",
    soon: [] },
  teacher: { title: "Teacher", list: "Aapke batches", empty: "Abhi koi batch nahi mila. Centre Admin se batch assign karwayein.",
    soon: [] },
  centre_admin: { title: "Centre Admin", list: "Students", empty: "Abhi koi student nahi hai.",
    soon: ["Teachers", "Reports", "Announcements"] },
  super_admin: { title: "Super Admin", list: "Tuition centres", empty: "Abhi koi centre register nahi hua.",
    soon: ["Approve / suspend", "Subscription plans", "Revenue", "Support"] },
};

export default async function Dashboard() {
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");

  const { data: me, error } = await db.from("users").select("role, full_name").eq("id", user.id).single();
  if (error) return <p className="p-6" role="alert">Profile load nahi hua: {error.message}</p>;
  const role = me.role as Role;
  const s = screens[role];

  // Row Level Security decides which rows come back
  const query = {
    parent: () => db.from("students").select("id, name:full_name, note:class_name").order("full_name"),
    teacher: () => db.from("batches").select("id, name").order("name"),
    centre_admin: () => db.from("students").select("id, name:full_name, note:class_name").order("full_name"),
    super_admin: () => db.from("tuition_centres").select("id, name, note:status").order("name"),
  }[role];
  const res = await query();
  let rows = (res.data ?? []) as unknown as Row[];

  let attendanceError = "";
  if (role === "parent") {
    const month = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
    const a = await db.from("attendance").select("student_id, status").gte("day", `${month}-01`);
    if (a.error) attendanceError = a.error.message;
    rows = rows.map((r) => {
      const mine = (a.data ?? []).filter((x) => x.student_id === r.id);
      const present = mine.filter((x) => x.status === "present").length;
      return { ...r, note: a.error ? "" : mine.length ? `Is mahine ${present}/${mine.length} present` : "Attendance nahi lagi" };
    });
  }

  return (
    <div className="min-h-screen">
      <header className="bg-[#0b1f4d] text-white p-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-2xl font-extrabold">SETU</p>
          <p className="text-sm text-[#7fe3da]">{s.title}: {me.full_name || user.phone}</p>
        </div>
        <Logout />
      </header>
      <main className="mx-auto max-w-2xl p-4 space-y-6">
        {attendanceError && <p role="alert" className="text-red-700">Attendance load nahi hui: {attendanceError}</p>}
        <nav className="grid gap-3">
          {(role === "teacher" || role === "centre_admin") && (
            <a href="/dashboard/attendance" className="rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white">Attendance lagayein</a>)}
          {role === "centre_admin" && (
            <a href="/dashboard/manage" className="rounded-xl bg-[#0b1f4d] p-4 text-lg font-semibold text-white">Batch aur student jodein</a>)}
          {(role === "parent" || role === "centre_admin") && (
            <a href="/dashboard/fees" className="rounded-xl bg-[#0b7a73] p-4 text-lg font-semibold text-white">Fees dekhein</a>)}
          <a href="/dashboard/tests" className={role === "super_admin" ? "hidden" : "rounded-xl bg-[#2453d4] p-4 text-lg font-semibold text-white"}>Tests aur results</a>
          {role !== "super_admin" && (
            <a href="/dashboard/homework" className="rounded-xl bg-[#0b1f4d] p-4 text-lg font-semibold text-white">Homework aur timetable</a>)}
          {role !== "super_admin" && <a href="/dashboard/messages" className="rounded-xl border-2 border-[#2453d4] bg-white p-4 text-lg font-semibold text-[#2453d4]">Messages</a>}
          {role === "parent" && <a href="/dashboard/notifications" className="rounded-xl border-2 border-[#2453d4] bg-white p-4 text-lg font-semibold text-[#2453d4]">Notifications</a>}
        </nav>
        <section className="rounded-2xl bg-white p-5">
          <h1 className="text-xl font-extrabold">{s.list}{!res.error && ` (${rows.length})`}</h1>
          {res.error ? (
            <p role="alert" className="text-red-700">Data load nahi hua: {res.error.message}</p>
          ) : rows.length === 0 ? (
            <p className="mt-2 text-slate-600">{s.empty}</p>
          ) : (
            <ul className="mt-2 divide-y">
              {rows.map((r) => (
                <li key={r.id} className="flex justify-between py-3 text-lg">
                  <span>{r.name}</span><span className="text-slate-500">{r.note}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="font-semibold">Aane wale features</h2>
          <ul className="mt-2 grid grid-cols-2 gap-3">
            {s.soon.filter(Boolean).map((f) => (
              <li key={f} className="rounded-xl border border-dashed border-[#2453d4]/40 p-4 text-slate-600">{f}</li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
