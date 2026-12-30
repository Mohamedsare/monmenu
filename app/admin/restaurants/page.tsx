import { clientSession } from "@/lib/supabase/serveur";
import { exigerAdmin } from "@/lib/session";
import type { Restaurant } from "@/lib/types";
import { Liste } from "./liste";

export const metadata = { title: "Restaurants" };
export default async function Page() {
  await exigerAdmin();
  const sb = await clientSession(), tous: Restaurant[] = [];
  // Supabase rend 1 000 lignes au plus par lecture.
  for (let i = 0; ; i += 1000) {
    const { data, error } = await sb.from("restaurants").select("id, nom, slug, telephone, ville, quartier, formule, suspendu, acces_jusqu_au, created_at").order("created_at", { ascending: false }).order("id").range(i, i + 999);
    if (error) throw new Error("Lecture des restaurants impossible");
    tous.push(...(data as Restaurant[]));
    if (data.length < 1000) break;
  }
  return <><div className="titre"><h1>Restaurants</h1></div><Liste restaurants={tous} /></>;
}
