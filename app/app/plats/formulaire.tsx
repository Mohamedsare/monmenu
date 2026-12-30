"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { archiverPlat, enregistrerPlat } from "@/app/actions/restaurant";
import { Champ } from "@/components/champ";
import { Retour } from "@/components/coque-client";
import { Dialogue } from "@/components/dialogue";
import { useEnvoi } from "@/components/envoi";
import { ChoixPhoto } from "@/components/photo-choix";
import { toast } from "@/components/toast";
import { CATEGORIES } from "@/lib/format";
import type { Categorie, Plat } from "@/lib/types";
import { erreurs, zPlat } from "@/lib/validations";

export function FormulairePlat({ restaurant, plat, auMenu }: { restaurant: string; plat: Plat | null; auMenu: boolean }) {
  const router = useRouter();
  const [d, setD] = useState({ id: plat?.id ?? null, nom: plat?.nom ?? "", prix: plat ? String(plat.prix) : "", categorie: (plat?.categorie ?? "plat") as Categorie, description: plat?.description ?? "", photo_url: plat?.photo_url ?? null, au_menu: auMenu });
  const [local, setLocal] = useState<Record<string, string>>({});
  const [effacer, setEffacer] = useState(false);
  const { envoi, champs, envoyer } = useEnvoi();
  const e = { ...champs, ...local };
  return <>
    <div className="titre"><Retour href="/app/plats" titre={plat ? "Modifier le plat" : "Nouveau plat"} /></div>
    <form className="max-w-[620px]" noValidate onSubmit={(x) => {
      x.preventDefault();
      const v = zPlat.safeParse(d);
      setLocal(v.success ? {} : erreurs(v.error));
      if (v.success) envoyer(() => enregistrerPlat(d), () => { toast(d.au_menu ? "Plat enregistré, au menu du jour" : "Plat enregistré"); router.push("/app/plats"); });
    }}>
      <section className="bloc">
        <ChoixPhoto restaurant={restaurant} url={d.photo_url} onChange={(photo_url) => setD((o) => ({ ...o, photo_url }))} />
        <Champ label="Nom du plat" placeholder="Exemple : Riz gras au poulet" maxLength={80} value={d.nom} erreur={e.nom} onChange={(x) => setD({ ...d, nom: x.target.value })} />
        <Champ label="Prix en FCFA" inputMode="numeric" placeholder="2 000" value={d.prix.replace(/\s/g, "").replace(/\B(?=(\d{3})+$)/g, " ")} erreur={e.prix} onChange={(x) => setD({ ...d, prix: x.target.value.replace(/\D/g, "").slice(0, 7) })} />
        <div className="champ"><label htmlFor="ca">Catégorie</label><select id="ca" value={d.categorie} onChange={(x) => setD({ ...d, categorie: x.target.value as Categorie })}>{CATEGORIES.map((c) => <option key={c.v} value={c.v}>{c.nom}</option>)}</select></div>
        <div className={e.description ? "champ err" : "champ"}><label htmlFor="de">Description (facultatif)</label><textarea id="de" maxLength={300} placeholder="Ce qu’il y a dans l’assiette" value={d.description} onChange={(x) => setD({ ...d, description: x.target.value })} /></div>
        <label className="rang min-h-[44px] cursor-pointer"><b>{plat ? "Au menu d’aujourd’hui" : "Ajouter au menu d’aujourd’hui"}</b><input className="inter" type="checkbox" role="switch" checked={d.au_menu} onChange={(x) => setD({ ...d, au_menu: x.target.checked })} /></label>
      </section>
      <button className="btn plein" disabled={envoi}>{envoi ? "Enregistrement…" : "Enregistrer le plat"}</button>
      {plat && <button type="button" className="btn danger plein mt-1" onClick={() => setEffacer(true)}>Supprimer ce plat</button>}
    </form>
    {effacer && <Dialogue titre="Supprimer ce plat ?" fermer={() => setEffacer(false)}><p className="mu mb-4">Il disparaît du catalogue et du menu du jour. Les anciennes commandes ne changent pas.</p>
      <div className="flex gap-2"><button className="btn ligne flex-1" onClick={() => setEffacer(false)}>Garder</button><button className="btn flex-1" disabled={envoi} onClick={() => envoyer(() => archiverPlat(plat!.id), () => { toast("Plat supprimé"); router.push("/app/plats"); })}>Supprimer</button></div></Dialogue>}
  </>;
}
