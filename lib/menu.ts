import "server-only";
import { cache } from "react";
import { clientService } from "./supabase/admin";
import { estOuvert, heureTexte } from "./format";
import type { PlatDuJour } from "./types";

/** Le client n'a aucun accès direct à la base : on ne rend ici que les champs publics (9.4). */
export type MenuPublic = {
  slug: string; nom: string; logo_url: string | null; quartier: string; ville: string; telephone: string;
  ouverture: string; fermeture: string; expire: boolean;
  /** Raison qui bloque l'envoi d'une commande, ou null. */
  blocage: string | null;
  plats: PlatDuJour[];
};

/** Un plat de la vitrine : tous les restaurants réunis, seulement ce qui est déjà public sur leur page. */
export type PlatVitrine = Omit<PlatDuJour, "epuise"> & {
  restaurant: { slug: string; nom: string; logo_url: string | null; quartier: string; ville: string; ouvert: boolean; etat: string };
};
type LigneVitrine = {
  plats: Omit<PlatDuJour, "epuise">;
  restaurants: { slug: string; nom: string; logo_url: string | null; quartier: string; ville: string; ouverture: string; fermeture: string; prend_commandes: boolean };
};

/** Les plats au menu aujourd'hui dans les restaurants actifs qui ont choisi d'y apparaître, sans les plats épuisés. */
export async function vitrine(): Promise<PlatVitrine[]> {
  const jour = new Date().toISOString().slice(0, 10);
  const { data, error } = await clientService().from("menu_du_jour")
    .select("plats!inner(id, nom, description, prix, categorie, photo_url), restaurants!inner(slug, nom, logo_url, quartier, ville, ouverture, fermeture, prend_commandes)")
    .eq("jour", jour).eq("epuise", false).eq("plats.archive", false)
    .eq("restaurants.vitrine", true).eq("restaurants.suspendu", false).gt("restaurants.acces_jusqu_au", new Date().toISOString()).limit(1000);
  if (error) throw new Error("Lecture des plats du jour impossible");

  const parResto = new Map<string, PlatVitrine[]>();
  for (const { plats: p, restaurants: r } of data as unknown as LigneVitrine[]) {
    const horaire = estOuvert(r), ouvert = horaire && r.prend_commandes;
    const etat = !horaire ? `Ouvre à ${heureTexte(r.ouverture)}` : !ouvert ? "En pause" : r.ouverture === r.fermeture ? "Ouvert" : `Ouvert jusqu’à ${heureTexte(r.fermeture)}`;
    const plat = { ...p, restaurant: { slug: r.slug, nom: r.nom, logo_url: r.logo_url, quartier: r.quartier, ville: r.ville, ouvert, etat } };
    parResto.set(r.slug, [...(parResto.get(r.slug) ?? []), plat]);
  }
  // Les restaurants ouverts d'abord. L'ordre change chaque jour, pour que ce ne soit pas toujours les mêmes en tête.
  const rang = (slug: string) => [...(slug + jour)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const ordre = { plat: 0, accompagnement: 1, boisson: 2 };
  const listes = [...parResto.values()]
    .sort(([a], [b]) => Number(b.restaurant.ouvert) - Number(a.restaurant.ouvert) || rang(a.restaurant.slug) - rang(b.restaurant.slug));
  listes.forEach((l) => l.sort((a, b) => ordre[a.categorie] - ordre[b.categorie] || Number(!!b.photo_url) - Number(!!a.photo_url) || a.nom.localeCompare(b.nom, "fr")));
  // Un plat de chaque restaurant à tour de rôle : une longue carte ne cache pas les autres.
  const tours = Math.max(0, ...listes.map((l) => l.length));
  return Array.from({ length: tours }, (_, i) => listes.flatMap((l) => l[i] ?? [])).flat();
}

export const menuPublic = cache(async (slug: string): Promise<MenuPublic | null> => {
  if (!/^[a-z0-9]{3,40}$/.test(slug)) return null;
  const sb = clientService();
  const { data: r, error } = await sb.from("restaurants")
    .select("id, nom, slug, logo_url, quartier, ville, telephone, ouverture, fermeture, prend_commandes, suspendu, acces_jusqu_au").eq("slug", slug).maybeSingle();
  if (error) throw new Error("Lecture du menu impossible");
  if (!r || r.suspendu) return null;
  const expire = +new Date(r.acces_jusqu_au) <= Date.now();
  let plats: PlatDuJour[] = [];
  if (!expire) {
    const m = await sb.from("menu_du_jour").select("epuise, plats!inner(id, nom, description, prix, categorie, photo_url, archive, created_at)")
      .eq("restaurant_id", r.id).eq("jour", new Date().toISOString().slice(0, 10)).eq("plats.archive", false);
    if (m.error) throw new Error("Lecture du menu impossible");
    const ordre = { plat: 0, accompagnement: 1, boisson: 2 };
    plats = (m.data as unknown as { epuise: boolean; plats: PlatDuJour & { created_at: string } }[])
      .sort((a, b) => ordre[a.plats.categorie] - ordre[b.plats.categorie] || a.plats.created_at.localeCompare(b.plats.created_at))
      .map(({ epuise, plats: p }) => ({ id: p.id, nom: p.nom, description: p.description, prix: p.prix, categorie: p.categorie, photo_url: p.photo_url, epuise }));
  }
  const blocage = expire ? "Ce restaurant ne prend pas de commandes pour le moment."
    : !estOuvert(r) ? `Le restaurant est fermé. Il ouvre à ${heureTexte(r.ouverture)}.`
    : !r.prend_commandes ? "La cuisine ne prend plus de commandes pour le moment. Réessayez un peu plus tard." : null;
  return { slug: r.slug, nom: r.nom, logo_url: r.logo_url, quartier: r.quartier, ville: r.ville, telephone: r.telephone, ouverture: r.ouverture, fermeture: r.fermeture, expire, blocage, plats };
});
