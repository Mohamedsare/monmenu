"use client";
import { useState } from "react";
import { connecter } from "@/app/actions/compte";
import { Champ, ChampTelephone } from "@/components/champ";
import { useEnvoi } from "@/components/envoi";
import { erreurs, zConnexion } from "@/lib/validations";

export function Formulaire() {
  const [d, setD] = useState({ telephone: "", motdepasse: "" });
  const [local, setLocal] = useState<Record<string, string>>({});
  const { envoi, champs, envoyer } = useEnvoi();
  const e = { ...champs, ...local };
  return (
    <form noValidate onSubmit={(ev) => {
      ev.preventDefault();
      const v = zConnexion.safeParse(d);
      setLocal(v.success ? {} : erreurs(v.error));
      if (v.success) envoyer(() => connecter(d));
    }}>
      <ChampTelephone value={d.telephone} erreur={e.telephone} onChange={(telephone) => setD({ ...d, telephone })} />
      <Champ label="Mot de passe" type="password" autoComplete="current-password" value={d.motdepasse} erreur={e.motdepasse} onChange={(x) => setD({ ...d, motdepasse: x.target.value })} />
      <button className="btn plein" disabled={envoi}>{envoi ? "Connexion…" : "Se connecter"}</button>
      <div className="rang mt-2.5 flex-wrap"><a className="lien" href="/motdepasse">Mot de passe oublié</a><a className="lien" href="/inscription">Créer un compte</a></div>
    </form>
  );
}
