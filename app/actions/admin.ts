"use server";
import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clientService } from "@/lib/supabase/admin";
import { clientSession } from "@/lib/supabase/serveur";
import { message, messageErreur } from "@/lib/erreurs";
import { estAdmin } from "@/lib/session";
import { erreurs, zMotif, zParametres } from "@/lib/validations";
import { site, whatsapp } from "@/lib/format";
import type { Resultat } from "@/lib/types";

const ID = z.string().uuid();
const non = (erreur: string, champs?: Record<string, string>): Resultat<never> => ({ ok: false, erreur, champs });

export async function traiterPaiement(id: string, valide: boolean, motif?: string): Promise<Resultat> {
  if (!ID.safeParse(id).success) return non(message("INTERDIT"));
  if (!valide && !zMotif.safeParse(motif).success) return non(message("MOTIF_REQUIS"));
  // La base vérifie elle-même est_admin() avec la session.
  const { error } = await (await clientSession()).rpc("traiter_paiement", { p_id: id, p_valide: !!valide, p_motif: motif ?? null });
  revalidatePath("/admin", "layout");
  return error ? non(messageErreur(error)) : { ok: true };
}

export async function suspendre(id: string, suspendu: boolean): Promise<Resultat> {
  if (!(await estAdmin()) || !ID.safeParse(id).success) return non(message("INTERDIT"));
  const { error } = await clientService().from("restaurants").update({ suspendu: !!suspendu }).eq("id", id);
  revalidatePath("/admin", "layout");
  return error ? non(messageErreur(error)) : { ok: true };
}

export async function offrirJours(id: string, jours: number): Promise<Resultat> {
  if (!(await estAdmin()) || !ID.safeParse(id).success) return non(message("INTERDIT"));
  if (!Number.isInteger(jours) || jours < 1 || jours > 366) return non("Choisissez entre 1 et 366 jours.");
  const { error } = await clientService().rpc("offrir_jours", { p_restaurant: id, p_jours: jours });
  revalidatePath("/admin", "layout");
  return error ? non(messageErreur(error)) : { ok: true };
}

/** Lien à usage unique, valable 1 heure, à envoyer au numéro enregistré. */
export async function creerLienMotDePasse(id: string): Promise<Resultat<{ lien: string; whatsapp: string }>> {
  if (!(await estAdmin()) || !ID.safeParse(id).success) return non(message("INTERDIT"));
  const service = clientService();
  const { data: r } = await service.from("restaurants").select("nom, telephone, proprietaire_id").eq("id", id).maybeSingle();
  if (!r) return non(message("INTERDIT"));
  const jeton = randomBytes(24).toString("base64url");
  await service.from("liens_mdp").delete().eq("user_id", r.proprietaire_id);
  const { error } = await service.from("liens_mdp").insert({ empreinte: createHash("sha256").update(jeton).digest("hex"), user_id: r.proprietaire_id });
  if (error) return non(messageErreur(error));
  await service.from("demandes_mdp").delete().eq("restaurant_id", id);
  const lien = `${site()}/motdepasse/${jeton}`;
  revalidatePath("/admin", "layout");
  return { ok: true, donnees: { lien, whatsapp: whatsapp(r.telephone, `Bonjour ${r.nom}, voici le lien pour choisir un nouveau mot de passe MonMenu. Il sert une seule fois et reste valable 1 heure : ${lien}`) } };
}

export async function enregistrerParametres(d: z.input<typeof zParametres>): Promise<Resultat> {
  if (!(await estAdmin())) return non(message("INTERDIT"));
  const v = zParametres.safeParse(d);
  if (!v.success) return non("Vérifiez le formulaire.", erreurs(v.error));
  const { error } = await (await clientSession()).from("parametres").update(v.data).eq("id", true);
  if (error) return non(messageErreur(error));
  revalidatePath("/", "layout");
  return { ok: true };
}
