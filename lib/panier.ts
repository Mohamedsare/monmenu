"use client";
import { useCallback, useEffect, useState } from "react";
import type { PlatDuJour } from "./types";

/** Seuls l'identifiant, la quantité et la précision sont gardés : le prix vient toujours du serveur. */
export type LignePanier = { plat_id: string; nom: string; quantite: number; note: string };
type Garde = { lignes: LignePanier[]; cle: string };

const nom = (slug: string) => `monmenu:panier:${slug}`;
const neuf = (lignes: LignePanier[] = []): Garde => ({ lignes, cle: crypto.randomUUID() });
function lire(slug: string): Garde {
  try {
    const g = JSON.parse(localStorage.getItem(nom(slug)) ?? "null");
    if (g && Array.isArray(g.lignes) && typeof g.cle === "string") return g;
  } catch {}
  return neuf();
}

export function usePanier(slug: string) {
  const [g, setG] = useState<Garde | null>(null);
  useEffect(() => {
    setG(lire(slug));
    const relire = () => setG(lire(slug));
    addEventListener("storage", relire); addEventListener("pageshow", relire);
    return () => { removeEventListener("storage", relire); removeEventListener("pageshow", relire); };
  }, [slug]);
  // Un panier modifié est une autre commande : la clé d'envoi change avec lui.
  const ecrire = useCallback((f: (l: LignePanier[]) => LignePanier[]) => {
    const n = neuf(f(lire(slug).lignes));
    try { localStorage.setItem(nom(slug), JSON.stringify(n)); } catch {}
    setG(n);
  }, [slug]);
  const ajouter = useCallback((p: Pick<PlatDuJour, "id" | "nom">, quantite = 1, note = "") => ecrire((l) => {
    const i = l.findIndex((x) => x.plat_id === p.id && x.note === note);
    if (i < 0) return [...l, { plat_id: p.id, nom: p.nom, quantite, note }];
    return l.map((x, j) => (j === i ? { ...x, quantite: Math.min(50, x.quantite + quantite) } : x));
  }), [ecrire]);
  const changer = useCallback((i: number, d: number) => ecrire((l) =>
    l.map((x, j) => (j === i ? { ...x, quantite: Math.min(50, x.quantite + d) } : x)).filter((x) => x.quantite > 0)), [ecrire]);
  const retirer = useCallback((ids: string[]) => ecrire((l) => l.filter((x) => !ids.includes(x.plat_id))), [ecrire]);
  const vider = useCallback(() => { try { localStorage.removeItem(nom(slug)); } catch {} }, [slug]);
  return { pret: g !== null, lignes: g?.lignes ?? [], cle: g?.cle ?? "", ajouter, changer, retirer, vider };
}

/** Rapproche le panier du menu actuel : prix à jour et plats devenus indisponibles. */
export function chiffrer(lignes: LignePanier[], plats: PlatDuJour[]) {
  const par = new Map(plats.map((p) => [p.id, p]));
  const l = lignes.map((x, i) => { const p = par.get(x.plat_id); return { ...x, i, plat: p, dispo: !!p && !p.epuise }; });
  return {
    l, nombre: l.reduce((a, x) => a + x.quantite, 0),
    total: l.reduce((a, x) => a + (x.dispo ? x.quantite * x.plat!.prix : 0), 0),
    absents: l.filter((x) => !x.dispo),
  };
}
