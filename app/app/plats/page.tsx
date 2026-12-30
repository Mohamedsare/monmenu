import Link from "next/link";
import { Plus } from "lucide-react";
import { clientSession } from "@/lib/supabase/serveur";
import { restaurantActif } from "@/lib/session";
import type { Plat } from "@/lib/types";
import { Catalogue } from "./catalogue";

export const metadata = { title: "Plats" };
export default async function Page() {
  await restaurantActif();
  const { data, error } = await (await clientSession()).from("plats").select("id, nom, description, prix, categorie, photo_url, archive").eq("archive", false).order("nom").limit(1000);
  if (error) throw new Error("Lecture des plats impossible");
  return <><div className="titre"><h1>Plats</h1><Link className="btn petit" href="/app/plats/nouveau"><Plus className="ic" />Ajouter</Link></div>
    {data.length ? <Catalogue plats={data as Plat[]} /> : <div className="vide"><img src="/img-monmenu/assiette.svg" alt="" /><h2>Votre catalogue est vide</h2><p className="mu">Ajoutez vos plats une fois. Ensuite, cochez chaque jour ceux du menu.</p><Link className="btn" href="/app/plats/nouveau">Ajouter un plat</Link></div>}</>;
}
