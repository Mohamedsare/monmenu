"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { traiterPaiement } from "@/app/actions/admin";
import { DemandeMotif } from "@/components/dialogue";
import { useEnvoi } from "@/components/envoi";
import { toast } from "@/components/toast";

export function Decision({ id, restaurant }: { id: string; restaurant: string }) {
  const { envoi, envoyer } = useEnvoi();
  const [refus, setRefus] = useState(false);
  const router = useRouter();
  return <div className="grid gap-2">
    <button className="btn vert" disabled={envoi} onClick={() => envoyer(() => traiterPaiement(id, true), () => { toast("Compte activé"); router.push(`/admin/restaurants/${restaurant}`); })}>{envoi ? "Un instant…" : "Valider et activer le compte"}</button>
    <button className="btn danger" disabled={envoi} onClick={() => setRefus(true)}>Refuser ce paiement</button>
    {refus && <DemandeMotif titre="Refuser ce paiement" aide="Le restaurant verra ce motif dans son espace." bouton="Refuser" choix={["ID introuvable dans les SMS Orange", "Le montant reçu est différent", "ID incomplet ou mal recopié"]} fermer={() => setRefus(false)}
      valider={(m) => envoyer(() => traiterPaiement(id, false, m), () => { toast("Paiement refusé"); router.push("/admin/paiements"); })} />}
  </div>;
}
