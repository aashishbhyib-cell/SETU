import { redirect } from "next/navigation";
import { serverClient } from "@/lib/server";
import { words, type Lang } from "@/lib/dashboard-text";
import Logout from "./logout";
import Language from "./language";
import Speak from "./speak";
import Easy from "./easy";

type Role = "parent" | "teacher" | "centre_admin" | "super_admin";
type Row = { id: string; name: string; note: string };

export default async function Dashboard() {
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const me = await db.from("users").select("role, full_name, language, ui_mode").eq("id", user.id).single();
  if (me.error) return <p className="p-6" role="alert">{me.error.message}</p>;
  const role = me.data.role as Role;
  const lang = me.data.language as Lang;
  const t = words[lang];
  const easy = me.data.ui_mode === "easy";
  // Hinglish users hear Hindi: a Hindi voice reads Devanagari correctly
  const say = words[lang === "en" ? "en" : "hi"];
  const spoken: Record<string, string> = {};
  const icons: Record<string, string> = { attendance: "✅", manage: "➕", fees: "💰", tests: "📝", homework: "📚", messages: "💬", notifications: "🔔", admin: "⚙️" };

  const res = await {
    parent: () => db.from("students").select("id, name:full_name, note:class_name").order("full_name"),
    teacher: () => db.from("batches").select("id, name").order("name"),
    centre_admin: () => db.from("students").select("id, name:full_name, note:class_name").order("full_name"),
    super_admin: () => db.from("tuition_centres").select("id, name, note:status").order("name"),
  }[role]();
  let rows = (res.data ?? []) as unknown as Row[];
  let failure = res.error?.message;

  if (role === "parent") {
    const month = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
    const a = await db.from("attendance").select("student_id, status").gte("day", `${month}-01`);
    if (a.error) failure = a.error.message;
    else rows = rows.map((r) => {
      const mine = a.data.filter((x) => x.student_id === r.id);
      const present = mine.filter((x) => x.status === "present").length;
      spoken[r.id] = `${r.name}. ${mine.length ? `${say.present}: ${present} / ${mine.length}` : say.none}`;
      return { ...r, note: mine.length ? `${t.present}: ${present}/${mine.length}` : t.none };
    });
  }

  const links: [string, string, Role[]][] = [
    ["attendance", t.attendance, ["teacher", "centre_admin"]],
    ["manage", t.manage, ["centre_admin"]],
    ["fees", t.fees, ["parent", "centre_admin"]],
    ["tests", t.tests, ["parent", "teacher", "centre_admin"]],
    ["homework", t.homework, ["parent", "teacher", "centre_admin"]],
    ["messages", t.messages, ["parent", "teacher", "centre_admin"]],
    ["notifications", t.notifications, ["parent"]],
    ["admin", role === "super_admin" ? "Centres aur plans" : "Teachers aur parents", ["centre_admin", "super_admin"]],
  ];
  const title = { parent: t.mine, teacher: t.batches, centre_admin: t.students, super_admin: t.centres }[role];

  return (
    <div className="min-h-screen" lang={lang === "hinglish" ? "hi-Latn" : lang}>
      <header className="bg-[#0b1f4d] text-white p-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-2xl font-extrabold">SETU</p>
          <p className="text-sm text-[#7fe3da]">{t[role]}: {me.data.full_name || user.phone}</p>
        </div>
        <Logout />
      </header>
      <main className="mx-auto max-w-2xl p-4 space-y-4">
        <Language id={user.id} current={lang} />
        <Easy id={user.id} on={easy} />
        {failure && <p role="alert" className="text-red-700">{t.error}: {failure}</p>}
        <nav className={`grid gap-3 ${easy ? "grid-cols-1" : "grid-cols-2"}`}>
          {links.filter(([, , who]) => who.includes(role)).map(([path, label]) => (
            <a key={path} href={`/dashboard/${path}`} className={`rounded-xl bg-[#2453d4] font-semibold text-white ${easy ? "p-6 text-2xl" : "p-4 text-lg"}`}>{easy && <span aria-hidden className="mr-3 text-3xl">{icons[path]}</span>}{label}</a>
          ))}
        </nav>
        <section className="rounded-2xl bg-white p-5">
          <h1 className="text-xl font-extrabold">{title} ({rows.length})</h1>
          {rows.length === 0 && !failure && <p className="mt-2 text-slate-600">{t.empty}</p>}
          <ul className="mt-2 divide-y">
            {rows.map((r) => (
              <li key={r.id} className={`flex items-center justify-between gap-3 py-3 ${easy ? "text-2xl" : "text-lg"}`}>
                <span>{r.name}<span className="block text-base text-slate-500">{r.note}</span></span>
                {spoken[r.id] && <Speak text={spoken[r.id]} lang={lang} />}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
