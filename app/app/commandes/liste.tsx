"use client";
import Link from "next/link";
import { useState } from "react";
import { Gestes } from "@/components/gestes";
import { IlYA } from "@/components/ilya";
import { francs, STATUTS } from "@/lib/format";
import type { Commande, Statut } from "@/lib/types";

const ONGLETS: { v: Statut | ""; t: string; n?: boolean }[] = [{ v: "", t: "Toutes" }, { v: "attente", t: "En attente", n: true }, { v: "preparation", t: "En préparation", n: true }, { v: "expediee", t: "Expédiées" }, { v: "annulee", t: "Annulées" }];
const ORDRE: Record<Statut, number> = { attente: 0, preparation: 1, expediee: 2, annulee: 3 };

export function Liste({ commandes }: { commandes: Commande[] }) {
  const [f, setF] = useState<Statut | "">("");
  const nb = (s: string) => commandes.filter((c) => c.statut === s).length;
  const l = commandes.filter((c) => !f || c.statut === f).sort((a, b) => ORDRE[a.statut] - ORDRE[b.statut]);
  return <>
    <div className="seg" role="group" aria-label="Filtrer les commandes">{ONGLETS.map((o) => <button key={o.v} className={f === o.v ? "on" : ""} aria-pressed={f === o.v} onClick={() => setF(o.v)}>{o.t}{o.n && ` ${nb(o.v)}`}</button>)}</div>
    {l.length ? <div className="liste-cmd">{l.map((c) => <article className="cmd min-w-0" key={c.id} aria-label={`Commande ${c.code}`}>
      <div className="h"><span className="code">{c.code}</span><span className={`st ${STATUTS[c.statut].classe}`}>{STATUTS[c.statut].nom}</span></div>
      <Link href={`/app/commandes/${c.id}`} className="block no-underline"><b className="wrap-anywhere">{c.commande_lignes.sort((a, b) => a.id - b.id).map((x) => `${x.quantite} ${x.nom}`).join(", ")}</b>
        <div className="rang mu mt-2"><span className="min-w-0 wrap-anywhere">{[c.client_nom, c.client_quartier].filter(Boolean).join(", ")}</span><span className="prix text-encre">{francs(c.total)}</span></div><span className="pt mu"><IlYA date={c.created_at} /></span></Link>
      <Gestes id={c.id} statut={c.statut} />
    </article>)}</div>
      : <div className="vide"><img src="/img-monmenu/assiette.svg" alt="" /><h2>{f ? "Aucune commande ici" : "Aucune commande pour le moment"}</h2><p className="mu">Les nouvelles commandes arrivent ici toutes seules. Partagez votre lien pour en recevoir.</p><Link className="btn sec" href="/app/partager">Partager mon menu</Link></div>}
  </>;
}
