import { notFound } from "next/navigation";
import { clientSession } from "@/lib/supabase/serveur";
import { restaurantActif } from "@/lib/session";
import type { Plat } from "@/lib/types";
import { FormulairePlat } from "../formulaire";

export const metadata = { title: "Modifier un plat" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const r = await restaurantActif();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sb = await clientSession();
  const [p, m] = await Promise.all([sb.from("plats").select("*").eq("id", id).eq("archive", false).maybeSingle(), sb.from("menu_du_jour").select("plat_id").eq("plat_id", id).eq("jour", new Date().toISOString().slice(0, 10)).maybeSingle()]);
  if (p.error) throw new Error("Lecture du plat impossible");
  if (!p.data) notFound();
  return <FormulairePlat restaurant={r.id} plat={p.data as Plat} auMenu={!!m.data} />;
}
