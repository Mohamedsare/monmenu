"use client";
import { useEffect, useState } from "react";
import { enregistrerReglages } from "@/app/actions/restaurant";
import { Champ, ChampTelephone, telSaisie } from "@/components/champ";
import { reglerSon, sonVoulu } from "@/components/direct";
import { useEnvoi } from "@/components/envoi";
import { ChoixPhoto } from "@/components/photo-choix";
import { toast } from "@/components/toast";
import type { Restaurant } from "@/lib/types";
import { erreurs, zReglages } from "@/lib/validations";

export function Reglages({ r }: { r: Restaurant }) {
  const [d, setD] = useState({ nom: r.nom, telephone: telSaisie(r.telephone), ville: r.ville, quartier: r.quartier, ouverture: r.ouverture.slice(0, 5), fermeture: r.fermeture.slice(0, 5), prend_commandes: r.prend_commandes, vitrine: r.vitrine, logo_url: r.logo_url });
  const [son, setSon] = useState(true);
  const [local, setLocal] = useState<Record<string, string>>({});
  const { envoi, champs, envoyer } = useEnvoi();
  const e = { ...champs, ...local };
  useEffect(() => setSon(sonVoulu()), []);
  return <form className="g2" noValidate onSubmit={(x) => {
    x.preventDefault();
    const v = zReglages.safeParse(d);
    setLocal(v.success ? {} : erreurs(v.error));
    if (v.success) envoyer(() => enregistrerReglages(d), () => { reglerSon(son); toast("Réglages enregistrés"); });
  }}>
    <section className="bloc">
      <label className="rang mb-4.5 cursor-pointer"><span><b>Prendre des commandes</b><br /><span className="mu pt">Coupez si la cuisine est débordée</span></span><input className="inter" type="checkbox" role="switch" checked={d.prend_commandes} onChange={(x) => setD({ ...d, prend_commandes: x.target.checked })} /></label>
      <label className="rang mb-4.5 cursor-pointer"><span><b>Montrer mes plats sur MonMenu</b><br /><span className="mu pt">Vos plats du jour apparaissent sur la page « Plats du jour » et sur l’accueil. Si vous coupez, votre lien marche toujours.</span></span><input className="inter" type="checkbox" role="switch" checked={d.vitrine} onChange={(x) => setD({ ...d, vitrine: x.target.checked })} /></label>
      <Champ label="Nom du restaurant" maxLength={60} value={d.nom} erreur={e.nom} onChange={(x) => setD({ ...d, nom: x.target.value })} />
      <ChampTelephone value={d.telephone} erreur={e.telephone} onChange={(telephone) => setD({ ...d, telephone })} />
      <p className="pt mu -mt-2.5 mb-4.5">Ce numéro sert aussi à vous connecter.</p>
      <Champ label="Ville" maxLength={60} value={d.ville} erreur={e.ville} onChange={(x) => setD({ ...d, ville: x.target.value })} />
      <Champ label="Quartier" maxLength={80} value={d.quartier} erreur={e.quartier} onChange={(x) => setD({ ...d, quartier: x.target.value })} />
      <ChoixPhoto logo restaurant={r.id} url={d.logo_url} onChange={(logo_url) => setD((o) => ({ ...o, logo_url }))} />
    </section>
    <section className="bloc"><h2 className="mb-3.5">Horaires</h2>
      <div className="grid grid-cols-2 gap-4"><Champ label="Ouverture" type="time" value={d.ouverture} erreur={e.ouverture} onChange={(x) => setD({ ...d, ouverture: x.target.value })} /><Champ label="Fermeture" type="time" value={d.fermeture} erreur={e.fermeture} onChange={(x) => setD({ ...d, fermeture: x.target.value })} /></div>
      <label className="rang mt-1.5 mb-4.5 min-h-[44px] cursor-pointer"><b>Son à chaque commande</b><input className="inter" type="checkbox" role="switch" checked={son} onChange={(x) => setSon(x.target.checked)} /></label>
      <button className="btn plein" disabled={envoi}>{envoi ? "Enregistrement…" : "Enregistrer"}</button></section>
  </form>;
}
