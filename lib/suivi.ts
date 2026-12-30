import "server-only";
import { clientService } from "./supabase/admin";
import type { Statut } from "./types";

export type Suivi = {
  code: string; statut: Statut; motif: string | null; total: number; recue: string; preparee: string | null; expediee: string | null; annulee: string | null;
  lignes: { nom: string; quantite: number; prix: number }[]; restaurant: { nom: string; slug: string; telephone: string };
};
/** Ni la position ni le numéro du client ne sortent d'ici (9.4). */
export async function lireSuivi(jeton: string): Promise<Suivi | null> {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(jeton)) return null;
  const { data: c, error } = await clientService().from("commandes")
    .select("code, statut, motif_annulation, total, created_at, preparee_le, expediee_le, annulee_le, commande_lignes(nom, quantite, prix, id), restaurants(nom, slug, telephone)").eq("jeton", jeton).maybeSingle();
  if (error) throw new Error("Lecture du suivi impossible");
  if (!c) return null;
  return {
    code: c.code, statut: c.statut, motif: c.motif_annulation, total: c.total, recue: c.created_at, preparee: c.preparee_le, expediee: c.expediee_le, annulee: c.annulee_le,
    lignes: c.commande_lignes.sort((a, b) => a.id - b.id).map(({ nom, quantite, prix }) => ({ nom, quantite, prix })),
    restaurant: c.restaurants as unknown as Suivi["restaurant"],
  };
}
