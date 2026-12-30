import Link from "next/link";
import { clientSession } from "@/lib/supabase/serveur";
import { restaurantActif } from "@/lib/session";
import { dateCourte, dateJour, majuscule } from "@/lib/format";
import type { Plat } from "@/lib/types";
import { MenuDuJour } from "./menu-du-jour";

export const metadata = { title: "Menu du jour" };
export default async function Page() {
  await restaurantActif();
  const sb = await clientSession();
  const jour = new Date().toISOString().slice(0, 10);
  const [plats, menu, dernier] = await Promise.all([
    sb.from("plats").select("id, nom, description, prix, categorie, photo_url, archive").eq("archive", false).order("categorie").order("nom").limit(1000),
    sb.from("menu_du_jour").select("plat_id, epuise").eq("jour", jour),
    sb.from("menu_du_jour").select("jour").lt("jour", jour).order("jour", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (plats.error || menu.error) throw new Error("Lecture du menu impossible");
  if (!plats.data.length) return <div className="vide"><img src="/img-monmenu/assiette.svg" alt="" /><h1>Ajoutez d’abord vos plats</h1><p className="mu">Vous pourrez ensuite cocher ceux du jour.</p><Link className="btn" href="/app/plats/nouveau">Ajouter un plat</Link></div>;
  let avant: string[] = [];
  if (dernier.data) avant = ((await sb.from("menu_du_jour").select("plat_id").eq("jour", dernier.data.jour)).data ?? []).map((x) => x.plat_id);
  const hier = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  return <MenuDuJour date={majuscule(dateJour(new Date()))} plats={plats.data as Plat[]} publies={menu.data} avant={avant} avantNom={!dernier.data ? "" : dernier.data.jour === hier ? "d’hier" : `du ${dateCourte(dernier.data.jour)}`} />;
}
