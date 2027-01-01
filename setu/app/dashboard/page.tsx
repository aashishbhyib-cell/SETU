import { redirect } from "next/navigation";
import { serverClient } from "@/lib/server";

const titles = { parent: "Parent", teacher: "Teacher", centre_admin: "Centre Admin", super_admin: "Super Admin" };

export default async function Dashboard() {
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await db.from("users").select("role, full_name").eq("id", user.id).single();
  if (error) return <p className="p-6" role="alert">Profile load nahi hua: {error.message}</p>;
  return (
    <main className="p-6">
      <h1 className="text-3xl font-extrabold">{titles[data.role as keyof typeof titles]} dashboard</h1>
      <p>Namaste {data.full_name || user.phone}. Is role ke features Phase 2 mein aayenge.</p>
    </main>
  );
}
