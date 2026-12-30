"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { francs, nombre } from "@/lib/format";
import type { Barre } from "./recharts";

const attente = (h: number) => function Attente() { return <div className="attente" style={{ height: `${h / 16}rem` }} />; };
const Courbe = dynamic(() => import("./recharts").then((m) => m.Courbe), { ssr: false, loading: attente(230) });
const Histogramme = dynamic(() => import("./recharts").then((m) => m.Histogramme), { ssr: false, loading: attente(210) });
const Rond = dynamic(() => import("./recharts").then((m) => m.Rond), { ssr: false, loading: attente(136) });

const COULEURS = ["var(--color-bissap)", "var(--color-mangue-graph)", "var(--color-feuille)"];
type Unite = "F" | "commande" | "restaurant";
const dire = (v: number, u: Unite) => (u === "F" ? francs(v) : `${nombre(v)} ${u}${v > 1 ? "s" : ""}`);

function Chiffres({ d, u, titre }: { d: Barre[]; u: Unite; titre: string }) {
  return <details className="donnees"><summary>Voir les chiffres</summary><table className="tab"><caption className="sr-only">{titre}</caption><tbody>{d.map((x) => <tr key={x.nom + x.l}><td>{x.nom}</td><td className="d">{dire(x.v, u)}</td></tr>)}</tbody></table></details>;
}

export function Graphique({ type, d, u, titre, vide }: { type: "courbe" | "barres"; d: Barre[]; u: Unite; titre: string; vide: string }) {
  if (!d.some((x) => x.v > 0)) return <p className="mu py-10 text-center">{vide}</p>;
  const f = (v: number) => dire(v, u);
  return <><div role="img" aria-label={`${titre}. Les valeurs sont dans le tableau « Voir les chiffres ».`}>{type === "courbe" ? <Courbe d={d} dire={f} /> : <Histogramme d={d} dire={f} />}</div><Chiffres d={d} u={u} titre={titre} /></>;
}

export function Periodes({ jour, jours }: { jour: Barre[]; jours: Barre[] }) {
  const [p, setP] = useState<1 | 7 | 30>(7);
  const d = p === 1 ? jour : jours.slice(-p);
  const total = d.reduce((a, x) => a + x.v, 0);
  return <>
    <div className="titre mb-2!"><div><h2>Chiffre d’affaires</h2><p className="mu pt" aria-live="polite">{francs(total)} {p === 1 ? "aujourd’hui" : `sur ${p} jours`}</p></div>
      <div className="seg m-0!">{([[1, "Jour"], [7, "7 jours"], [30, "30 jours"]] as const).map(([v, t]) => <button key={v} className={p === v ? "on" : ""} aria-pressed={p === v} onClick={() => setP(v)}>{t}</button>)}</div></div>
    <Graphique key={p} type="courbe" d={d} u="F" titre="Chiffre d’affaires" vide="Aucune commande expédiée sur cette période." />
  </>;
}

/** Couleur liée au nom, pour qu'une catégorie garde toujours la même. */
export function Camembert({ d, centre, sous, pourcent, vide }: { d: { nom: string; v: number }[]; centre: string; sous: string; pourcent: boolean; vide: string }) {
  const total = d.reduce((a, x) => a + x.v, 0);
  if (!total) return <p className="mu py-10 text-center">{vide}</p>;
  const parts = d.map((x, i) => ({ ...x, c: COULEURS[i], t: pourcent ? `${Math.round((x.v / total) * 100)}\u00a0%` : nombre(x.v) }));
  return <div className="camembert"><div className="gr" aria-hidden="true"><Rond d={parts} centre={centre} sous={sous} /></div>
    <div className="leg">{parts.map((x) => <div key={x.nom}><i style={{ background: x.c }} />{x.nom}<b className="num">{x.t}</b></div>)}</div></div>;
}
