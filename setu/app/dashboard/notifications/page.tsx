import { redirect } from "next/navigation";
import { serverClient } from "@/lib/server";
import Speak from "../speak";

type D = { name: string; day?: string; amount?: number; title?: string };
const text: Record<string, Record<string, (d: D) => string>> = {
  hinglish: { absent: (d) => `${d.name} ${d.day} ko tuition nahi aaya.`, paid: (d) => `${d.name} ki ₹${d.amount} fees jama hui.`,
    result: (d) => `${d.name} ka test result aa gaya.`, message: (d) => `${d.name} ke baare mein naya message.`, homework: (d) => `${d.name} ko naya homework: ${d.title}` },
  hi: { absent: (d) => `${d.name} ${d.day} को ट्यूशन नहीं आया।`, paid: (d) => `${d.name} की ₹${d.amount} फीस जमा हुई।`,
    result: (d) => `${d.name} का टेस्ट रिज़ल्ट आ गया।`, message: (d) => `${d.name} के बारे में नया संदेश।`, homework: (d) => `${d.name} को नया होमवर्क: ${d.title}` },
  en: { absent: (d) => `${d.name} was absent from tuition on ${d.day}.`, paid: (d) => `₹${d.amount} fee received for ${d.name}.`,
    result: (d) => `${d.name}'s test result is out.`, message: (d) => `New message about ${d.name}.`, homework: (d) => `New homework for ${d.name}: ${d.title}` },
};

export default async function Notifications() {
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const me = await db.from("users").select("language").eq("id", user.id).single();
  const res = await db.from("notifications").select("id, kind, data, created_at").order("created_at", { ascending: false }).limit(50);
  const lang = me.data?.language ?? "hinglish";
  const t = text[lang];
  const say = text[lang === "en" ? "en" : "hi"];
  return (
    <main className="mx-auto max-w-md p-4 space-y-3">
      <a href="/dashboard" className="inline-block py-2 font-semibold text-[#2453d4]">Dashboard par wapas</a>
      <h1 className="text-xl font-extrabold">Notifications</h1>
      {res.error && <p role="alert" className="text-red-700">{res.error.message}</p>}
      {res.data?.length === 0 && <p>Abhi koi notification nahi hai.</p>}
      {res.data?.map((n) => <div key={n.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 text-lg">
          <p>{t[n.kind]?.(n.data as D) ?? n.kind}</p>
          {say[n.kind] && <Speak text={say[n.kind](n.data as D)} lang={lang} />}
        </div>)}
    </main>
  );
}
