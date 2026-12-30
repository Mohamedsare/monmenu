"use client";
import { useState } from "react";
import { enregistrerParametres } from "@/app/actions/admin";
import { Champ } from "@/components/champ";
import { useEnvoi } from "@/components/envoi";
import { toast } from "@/components/toast";
import type { Parametres } from "@/lib/types";
import { erreurs, zParametres } from "@/lib/validations";

export function Reglages({ p }: { p: Parametres }) {
  const [d, setD] = useState({ prix_mensuel: String(p.prix_mensuel), prix_annuel: String(p.prix_annuel), jours_essai: String(p.jours_essai), numero_orange: p.numero_orange });
  const [local, setLocal] = useState<Record<string, string>>({});
  const { envoi, champs, envoyer } = useEnvoi();
  const e = { ...champs, ...local };
  const c = (k: keyof typeof d, label: string) => <Champ label={label} inputMode="numeric" value={d[k]} erreur={e[k]} onChange={(x) => setD({ ...d, [k]: x.target.value.replace(/[^\d ]/g, "") })} />;
  return <form className="g2" noValidate onSubmit={(x) => { x.preventDefault(); const v = zParametres.safeParse(d); setLocal(v.success ? {} : erreurs(v.error)); if (v.success) envoyer(() => enregistrerParametres(d), () => toast("Réglages enregistrés")); }}>
    <section className="bloc"><h2 className="mb-[14px]">Formules</h2>{c("prix_mensuel", "Prix mensuel en FCFA")}{c("prix_annuel", "Prix annuel en FCFA")}{c("jours_essai", "Durée de l’essai en jours")}<p className="mu pt">Les restaurants déjà inscrits gardent leur date de fin.</p></section>
    <section className="bloc"><h2 className="mb-[14px]">Orange Money</h2>{c("numero_orange", "Numéro qui reçoit")}<p className="mu pt">Code affiché aux restaurants</p><p className="ussd mt-1.5 mb-[18px]">*144*10*{d.numero_orange.replace(/\s/g, "")}*<b>montant</b>#</p><button className="btn plein" disabled={envoi}>{envoi ? "Enregistrement…" : "Enregistrer"}</button></section>
  </form>;
}
