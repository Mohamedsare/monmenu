"use client";
import Link from "next/link";
import { useState } from "react";
import { ETATS, etatResto, dateFin, type EtatResto } from "@/lib/admin";
import { chercher, FORMULES } from "@/lib/format";
import type { Restaurant } from "@/lib/types";

const FILTRES: { v: EtatResto | ""; t: string }[] = [{ v: "", t: "Tous" }, { v: "actif", t: "Actifs" }, { v: "essai", t: "En essai" }, { v: "expire", t: "Expirés" }, { v: "suspendu", t: "Suspendus" }];
export function Liste({ restaurants }: { restaurants: Restaurant[] }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<EtatResto | "">("");
  const [max, setMax] = useState(100);
  const chiffres = q.replace(/\D/g, "");
  const l = restaurants.map((r) => ({ r, e: etatResto(r) })).filter(({ r, e }) => (!f || e === f) && (!q || chercher(`${r.nom} ${r.slug}`, q) || (chiffres.length >= 2 && r.telephone.includes(chiffres))));
  const vus = l.slice(0, max), lieu = (r: Restaurant) => r.quartier || r.ville || "Lieu à compléter";
  return <>
    <div className="champ mb-3!"><input type="search" placeholder="Chercher un restaurant ou un numéro" aria-label="Chercher un restaurant ou un numéro" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div className="seg" role="group" aria-label="Filtrer">{FILTRES.map((x) => <button key={x.v} className={f === x.v ? "on" : ""} aria-pressed={f === x.v} onClick={() => setF(x.v)}>{x.t}</button>)}</div>
    <section className="bloc">
      {!l.length ? <p className="mu py-8 text-center">{restaurants.length ? "Aucun restaurant trouvé." : "Aucun restaurant inscrit pour le moment."}</p> : <>
        <div className="masq-ord">{vus.map(({ r, e }) => <Link className="fiche rang" key={r.id} prefetch={false} href={`/admin/restaurants/${r.id}`}><span className="min-w-0 wrap-anywhere"><b>{r.nom}</b><br /><span className="mu pt">{lieu(r)}, {FORMULES[r.formule].toLowerCase()}</span></span><span className={`st ${ETATS[e].classe}`}>{ETATS[e].nom}</span></Link>)}</div>
        <table className="tab masq-tel"><thead><tr><th>Restaurant</th><th>Lieu</th><th>Formule</th><th>Fin</th><th>État</th><th><span className="sr-only">Action</span></th></tr></thead><tbody>{vus.map(({ r, e }) => <tr key={r.id}><td className="wrap-anywhere"><b>{r.nom}</b></td><td className="wrap-anywhere">{lieu(r)}</td><td>{FORMULES[r.formule]}</td><td>{dateFin(r.acces_jusqu_au)}</td><td><span className={`st ${ETATS[e].classe}`}>{ETATS[e].nom}</span></td><td className="d"><Link className="lien" prefetch={false} href={`/admin/restaurants/${r.id}`} aria-label={`Ouvrir ${r.nom}`}>Ouvrir</Link></td></tr>)}</tbody></table>
        {l.length > max && <button className="btn ligne plein mt-4" onClick={() => setMax(max + 100)}>Afficher la suite ({l.length - max})</button>}</>}
    </section>
  </>;
}
