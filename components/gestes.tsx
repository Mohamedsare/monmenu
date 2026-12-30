"use client";
import { useState } from "react";
import { annuler, avancer } from "@/app/actions/restaurant";
import type { Statut } from "@/lib/types";
import { DemandeMotif } from "./dialogue";
import { useEnvoi } from "./envoi";
import { toast } from "./toast";

const MOTIFS = ["Un plat n’est plus disponible", "Adresse trop éloignée", "Client injoignable", "Trop de commandes en ce moment"];

/** Deux gestes : Préparer, puis Expédier. */
export function Gestes({ id, statut, large = false }: { id: string; statut: Statut; large?: boolean }) {
  const { envoi, envoyer } = useEnvoi();
  const [motif, setMotif] = useState(false);
  if (statut === "annulee") return null;
  const peut = statut === "attente" || statut === "preparation";
  if (!peut && !large) return null;
  const refus = statut === "attente";
  return (
    <div className={large ? "grid gap-1" : "act"}>
      {peut && <button className={`btn ${statut === "preparation" ? "vert" : ""} ${large ? "plein" : ""}`} disabled={envoi}
        onClick={() => envoyer(() => avancer(id, statut), (s) => toast(s === "expediee" ? "Commande expédiée" : "Commande en préparation"))}>{envoi ? "Un instant…" : refus ? "Préparer" : "Expédier"}</button>}
      {(refus || large) && <button className={large ? "btn danger plein" : "btn danger petit"} disabled={envoi} onClick={() => setMotif(true)}>{refus ? (large ? "Refuser la commande" : "Refuser") : "Annuler la commande"}</button>}
      {motif && <DemandeMotif titre={refus ? "Refuser la commande" : "Annuler la commande"} aide="Le client verra ce motif sur sa page de suivi." choix={MOTIFS} bouton={refus ? "Refuser" : "Annuler la commande"} fermer={() => setMotif(false)}
        valider={(m) => envoyer(() => annuler(id, m), () => { setMotif(false); toast(refus ? "Commande refusée" : "Commande annulée"); })} />}
    </div>
  );
}
