"use client";
import { useState } from "react";
import { enregistrerLieu } from "@/app/actions/compte";
import { Champ } from "@/components/champ";
import { ChoixPhoto } from "@/components/photo-choix";
import { useEnvoi } from "@/components/envoi";

export function Formulaire(p: { id: string; ville: string; quartier: string; logo: string | null }) {
  const [d, setD] = useState({ ville: p.ville, quartier: p.quartier, logo_url: p.logo });
  const { envoi, champs, envoyer } = useEnvoi();
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); envoyer(() => enregistrerLieu(d)); }}>
      <Champ label="Ville" value={d.ville} placeholder="Exemple : Ouagadougou" maxLength={60} erreur={champs.ville} onChange={(e) => setD({ ...d, ville: e.target.value })} />
      <Champ label="Quartier" value={d.quartier} placeholder="Exemple : Zogona" maxLength={80} erreur={champs.quartier} onChange={(e) => setD({ ...d, quartier: e.target.value })} />
      <ChoixPhoto logo restaurant={p.id} url={d.logo_url} onChange={(logo_url) => setD((x) => ({ ...x, logo_url }))} />
      <button className="btn plein" disabled={envoi}>{envoi ? "Ouverture…" : "Ouvrir mon espace"}</button>
    </form>
  );
}
