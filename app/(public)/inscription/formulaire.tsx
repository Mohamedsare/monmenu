"use client";
import { useEffect, useState } from "react";
import { inscrire, lienPropose } from "@/app/actions/compte";
import { Champ, ChampTelephone } from "@/components/champ";
import { useEnvoi } from "@/components/envoi";
import { erreurs, zInscription } from "@/lib/validations";

export function Formulaire({ site }: { site: string }) {
  const [d, setD] = useState({ nom: "", telephone: "", motdepasse: "" });
  const [lien, setLien] = useState("");
  const [local, setLocal] = useState<Record<string, string>>({});
  const { envoi, champs, envoyer } = useEnvoi();
  const e = { ...champs, ...local };
  useEffect(() => {
    if (d.nom.trim().length < 2) { setLien(""); return; }
    let actif = true;
    const id = setTimeout(() => lienPropose(d.nom).then((l) => actif && setLien(l)).catch(() => {}), 450);
    return () => { actif = false; clearTimeout(id); };
  }, [d.nom]);
  return (
    <form noValidate onSubmit={(ev) => {
      ev.preventDefault();
      const v = zInscription.safeParse(d);
      setLocal(v.success ? {} : erreurs(v.error));
      if (v.success) envoyer(() => inscrire(d));
    }}>
      <Champ label="Nom du restaurant" value={d.nom} maxLength={60} autoComplete="organization" erreur={e.nom} onChange={(x) => setD({ ...d, nom: x.target.value })} />
      {lien && <p className="pt mu -mt-2.5 mb-[18px]" aria-live="polite">Votre lien : <b className="text-bissap wrap-anywhere">{site}/{lien}</b></p>}
      <ChampTelephone value={d.telephone} erreur={e.telephone} onChange={(telephone) => setD({ ...d, telephone })} />
      <Champ label="Mot de passe" type="password" autoComplete="new-password" value={d.motdepasse} erreur={e.motdepasse} aide="8 caractères au minimum" onChange={(x) => setD({ ...d, motdepasse: x.target.value })} />
      <button className="btn plein" disabled={envoi}>{envoi ? "Création…" : "Continuer"}</button>
      <p className="mt-3">Déjà inscrit ? <a className="lien" href="/connexion">Se connecter</a></p>
    </form>
  );
}
