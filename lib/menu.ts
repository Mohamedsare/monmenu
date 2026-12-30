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
