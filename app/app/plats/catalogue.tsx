"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { PhotoPlat } from "@/components/image";
import { CATEGORIES, chercher, francs } from "@/lib/format";
import type { Categorie, Plat } from "@/lib/types";

export function Catalogue({ plats }: { plats: Plat[] }) {
  const [q, setQ] = useState("");
  const [c, setC] = useState<Categorie | "">("");
  const l = plats.filter((p) => (!c || p.categorie === c) && chercher(p.nom, q));
  return <>
    <div className="champ mb-3!"><input type="search" placeholder="Chercher parmi vos plats" aria-label="Chercher parmi vos plats" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div className="seg" role="group" aria-label="Catégories">{[{ v: "" as const, nom: "Tous" }, ...CATEGORIES].map((x) => <button key={x.v} className={c === x.v ? "on" : ""} aria-pressed={c === x.v} onClick={() => setC(x.v)}>{x.nom}</button>)}</div>
    <section className="bloc">{l.map((p) => <Link className="lg no-underline" key={p.id} href={`/app/plats/${p.id}`} prefetch={false}><PhotoPlat url={p.photo_url} taille={60} /><div className="m wrap-anywhere"><b>{p.nom}</b><br /><span className="mu num">{francs(p.prix)}</span></div><ChevronRight className="ic" /></Link>)}
      {!l.length && <p className="mu py-8 text-center">Aucun plat trouvé.</p>}</section>
  </>;
}
