"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clientService } from "@/lib/supabase/admin";
import { clientSession } from "@/lib/supabase/serveur";
import { message, messageErreur } from "@/lib/erreurs";
import { estActif, monRestaurant } from "@/lib/session";
import { emailTechnique } from "@/lib/compte";
import { erreurs, zMotif, zPlat, zReglages, zTransaction } from "@/lib/validations";
import { photo } from "@/lib/format";
import type { Resultat, Statut } from "@/lib/types";

const ID = z.string().uuid();
const non = (erreur: string, champs?: Record<string, string>): Resultat<never> => ({ ok: false, erreur, champs });
const aujourdhui = () => new Date().toISOString().slice(0, 10);

export async function enregistrerPlat(d: z.input<typeof zPlat>): Promise<Resultat> {
  const r = await monRestaurant();
  if (!estActif(r)) return non(message("ABONNEMENT_REQUIS"));
  const v = zPlat.safeParse(d);
  if (!v.success) return non("Vérifiez le formulaire.", erreurs(v.error));
  const { id, au_menu, ...plat } = v.data;
  const valeurs = { ...plat, photo_url: photo(plat.photo_url) };
  const sb = await clientSession();
  let platId = id;
  if (id) {
    const { data, error } = await sb.from("plats").update(valeurs).eq("id", id).eq("restaurant_id", r.id).select("id");
    if (error || !data?.length) return non(messageErreur(error));
  } else {
    const { data, error } = await sb.from("plats").insert({ ...valeurs, restaurant_id: r.id }).select("id").single();
    if (error) return non(messageErreur(error));
    platId = data.id;
  }
  const menu = au_menu
    ? await sb.from("menu_du_jour").upsert({ restaurant_id: r.id, jour: aujourdhui(), plat_id: platId }, { onConflict: "restaurant_id,jour,plat_id", ignoreDuplicates: true })
    : await sb.from("menu_du_jour").delete().eq("restaurant_id", r.id).eq("jour", aujourdhui()).eq("plat_id", platId!);
  if (menu.error) return non("Le plat est enregistré, mais pas le menu du jour. Ouvrez « Menu du jour » pour le cocher.");
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function archiverPlat(id: string): Promise<Resultat> {
  const r = await monRestaurant();
  if (!ID.safeParse(id).success) return non(message("INTERDIT"));
  const sb = await clientSession();
  const { data, error } = await sb.from("plats").update({ archive: true }).eq("id", id).eq("restaurant_id", r.id).select("id");
  if (error || !data?.length) return non(messageErreur(error));
  await sb.from("menu_du_jour").delete().eq("restaurant_id", r.id).eq("plat_id", id).gte("jour", aujourdhui());
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function publierMenu(plats: string[]): Promise<Resultat<number>> {
  if (!z.array(ID).max(1000).safeParse(plats).success) return non(message("INTERDIT"));
  const { data, error } = await (await clientSession()).rpc("publier_menu", { p_plats: plats });
  if (error) return non(messageErreur(error));
  revalidatePath("/app", "layout");
  return { ok: true, donnees: data as number };
}

export async function marquerEpuise(plat: string, epuise: boolean): Promise<Resultat> {
  const r = await monRestaurant();
  if (!ID.safeParse(plat).success) return non(message("INTERDIT"));
  const { data, error } = await (await clientSession()).from("menu_du_jour").update({ epuise: !!epuise })
    .eq("restaurant_id", r.id).eq("jour", aujourdhui()).eq("plat_id", plat).select("plat_id");
  if (error) return non(messageErreur(error));
  if (!data?.length) return non("Ce plat n’est plus au menu publié. Publiez de nouveau le menu.");
  return { ok: true };
}

export async function avancer(id: string, depuis: Statut): Promise<Resultat<Statut>> {
  if (!ID.safeParse(id).success || !["attente", "preparation"].includes(depuis)) return non(message("INTERDIT"));
  const { data, error } = await (await clientSession()).rpc("avancer_commande", { p_id: id, p_depuis: depuis });
  revalidatePath("/app", "layout");
  return error ? non(messageErreur(error)) : { ok: true, donnees: data as Statut };
}

export async function annuler(id: string, motif: string): Promise<Resultat> {
  const m = zMotif.safeParse(motif);
  if (!m.success) return non(m.error.issues[0].message);
  if (!ID.safeParse(id).success) return non(message("INTERDIT"));
  const { error } = await (await clientSession()).rpc("annuler_commande", { p_id: id, p_motif: m.data });
  revalidatePath("/app", "layout");
  return error ? non(messageErreur(error)) : { ok: true };
}

export async function enregistrerReglages(d: z.input<typeof zReglages>): Promise<Resultat> {
  const r = await monRestaurant();
  const v = zReglages.safeParse(d);
  if (!v.success) return non("Vérifiez le formulaire.", erreurs(v.error));
  const service = clientService();
  // Le numéro sert à se connecter : le compte doit changer en même temps que la fiche.
  const change = v.data.telephone !== r.telephone;
  if (change) {
    const { error } = await service.auth.admin.updateUserById(r.proprietaire_id, {
      email: emailTechnique(v.data.telephone), email_confirm: true, user_metadata: { telephone: v.data.telephone },
    });
    if (error) {
      const m = error.code === "email_exists" ? "Ce numéro a déjà un compte." : messageErreur(error);
      return non(m, { telephone: m });
    }
  }
  const { error } = await (await clientSession()).from("restaurants")
    .update({ ...v.data, logo_url: photo(v.data.logo_url) }).eq("id", r.id);
  if (error) {
    if (change) await service.auth.admin.updateUserById(r.proprietaire_id, { email: emailTechnique(r.telephone), email_confirm: true, user_metadata: { telephone: r.telephone } });
    return non(messageErreur(error));
  }
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function declarerPaiement(formule: string, transaction: string, correction: boolean): Promise<Resultat> {
  await monRestaurant();
  const v = zTransaction.safeParse(transaction);
  if (!v.success) return non("Vérifiez l’ID.", { transaction: v.error.issues[0].message });
  if (!correction && formule !== "mensuel" && formule !== "annuel") return non(message("FORMULE_INVALIDE"));
  const sb = await clientSession();
  const { error } = correction
    ? await sb.rpc("corriger_paiement", { p_transaction: v.data })
    : await sb.rpc("declarer_paiement", { p_formule: formule, p_transaction: v.data });
  if (error?.code === "23505") {
    if (error.message.includes("transaction_id")) {
      const m = "Cet ID a déjà été utilisé. Vérifiez votre SMS Orange Money.";
      return non(m, { transaction: m });
    }
    return non("Vous avez déjà un paiement en vérification.");
  }
  if (error) return non(messageErreur(error));
  revalidatePath("/app", "layout");
  redirect("/app/abonnement");
}
