"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { choisirMotDePasse, demanderMotDePasse } from "@/app/actions/compte";
import { Champ, ChampTelephone } from "@/components/champ";
import { useEnvoi } from "@/components/envoi";
import { zMotDePasse, zTelephone } from "@/lib/validations";

export function Demande() {
  const [tel, setTel] = useState("");
  const [fait, setFait] = useState(false);
  const [local, setLocal] = useState("");
  const { envoi, champs, envoyer } = useEnvoi();
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      const v = zTelephone.safeParse(tel);
      setLocal(v.success ? "" : v.error.issues[0].message);
      if (v.success) envoyer(() => demanderMotDePasse(tel), () => setFait(true));
    }}>
      {fait ? <div className="note ok mb-4" role="status"><Check className="ic" /><span><b>Demande envoyée</b><br />Si ce numéro a un compte, vous recevrez un lien sur WhatsApp. Il sera valable 1 heure.</span></div>
        : <><ChampTelephone value={tel} erreur={local || champs.telephone} onChange={setTel} />
          <button className="btn plein" disabled={envoi}>{envoi ? "Envoi…" : "Demander un nouveau mot de passe"}</button></>}
      <a className="lien" href="/connexion">Revenir à la connexion</a>
    </form>
  );
}

export function Nouveau({ jeton }: { jeton: string }) {
  const [mdp, setMdp] = useState("");
  const [fait, setFait] = useState(false);
  const [local, setLocal] = useState("");
  const { envoi, champs, envoyer } = useEnvoi();
  if (fait) return <><div className="note ok mb-4" role="status"><Check className="ic" /><span><b>Mot de passe changé</b><br />Vous pouvez vous connecter.</span></div><a className="btn plein" href="/connexion">Se connecter</a></>;
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      const v = zMotDePasse.safeParse(mdp);
      setLocal(v.success ? "" : v.error.issues[0].message);
      if (v.success) envoyer(() => choisirMotDePasse(jeton, mdp), () => setFait(true));
    }}>
      <Champ label="Nouveau mot de passe" type="password" autoComplete="new-password" value={mdp} erreur={local || champs.motdepasse} aide="8 caractères au minimum" onChange={(e) => setMdp(e.target.value)} />
      <button className="btn plein" disabled={envoi}>{envoi ? "Enregistrement…" : "Enregistrer"}</button>
      <a className="lien" href="/motdepasse">Demander un autre lien</a>
    </form>
  );
}
