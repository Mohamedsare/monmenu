import { BoutonSon } from "@/components/direct";
import { clientSession } from "@/lib/supabase/serveur";
import { restaurantActif } from "@/lib/session";
import type { Commande } from "@/lib/types";
import { Liste } from "./liste";

export const metadata = { title: "Commandes" };
export default async function Page() {
  await restaurantActif();
  // Les commandes des dernières 24 heures, et toutes celles qui ne sont pas finies.
  const depuis = new Date(Date.now() - 86_400_000).toISOString();
  const { data, error } = await (await clientSession()).from("commandes")
    .select("id, code, client_nom, client_quartier, total, statut, created_at, commande_lignes(id, nom, quantite)")
    .or(`created_at.gte.${depuis},statut.in.(attente,preparation)`).order("created_at", { ascending: false }).limit(300);
  if (error) throw new Error("Lecture des commandes impossible");
  return <><div className="titre"><h1>Commandes</h1><BoutonSon /></div><Liste commandes={data as unknown as Commande[]} /></>;
}
