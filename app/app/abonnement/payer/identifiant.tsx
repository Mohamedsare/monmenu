"use client";
import { useState } from "react";
import { declarerPaiement } from "@/app/actions/restaurant";
import { Champ } from "@/components/champ";
import { useEnvoi } from "@/components/envoi";
import { zTransaction } from "@/lib/validations";

export function Identifiant({ formule, actuel }: { formule: string; actuel?: string }) {
  const [id, setId] = useState(actuel ?? "");
  const [local, setLocal] = useState("");
  const { envoi, champs, envoyer } = useEnvoi();
  return <form noValidate onSubmit={(e) => {
    e.preventDefault();
    const v = zTransaction.safeParse(id);
    setLocal(v.success ? "" : v.error.issues[0].message);
    if (v.success) envoyer(() => declarerPaiement(formule, id, actuel !== undefined));
  }}>
    <Champ label="ID de la transaction" placeholder="Recopiez l’ID du SMS" autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={60} value={id} erreur={local || champs.transaction} onChange={(e) => setId(e.target.value)} />
    <button className="btn plein" disabled={envoi}>{envoi ? "Envoi…" : actuel === undefined ? "Valider mon paiement" : "Corriger l’identifiant"}</button>
  </form>;
}
