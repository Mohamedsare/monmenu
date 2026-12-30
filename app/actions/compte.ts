"use server";
import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { clientService } from "@/lib/supabase/admin";
import { clientSession } from "@/lib/supabase/serveur";
import { permis } from "@/lib/limites";
import { codeErreur, messageErreur } from "@/lib/erreurs";
import { monRestaurant } from "@/lib/session";
import { emailTechnique } from "@/lib/compte";
import { erreurs, slugDepuis, zConnexion, zInscription, zLieu, zMotDePasse, zTelephone } from "@/lib/validations";
import { photo } from "@/lib/format";
import type { Resultat } from "@/lib/types";

const TROP: Resultat = { ok: false, erreur: "Trop d’essais. Attendez quelques minutes, puis réessayez." };

export async function inscrire(d: { nom: string; telephone: string; motdepasse: string }): Promise<Resultat> {
  const v = zInscription.safeParse(d);
  if (!v.success) return { ok: false, erreur: "Vérifiez le formulaire.", champs: erreurs(v.error) };
  if (!(await permis("inscription", 10, 3600))) return TROP;
  const { nom, telephone, motdepasse } = v.data;

  const service = clientService();
  const { data, error } = await service.auth.admin.createUser({
    email: emailTechnique(telephone), password: motdepasse, email_confirm: true, user_metadata: { telephone },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists") {
      const m = "Ce numéro a déjà un compte. Connectez-vous.";
      return { ok: false, erreur: m, champs: { telephone: m } };
    }
    return { ok: false, erreur: messageErreur(error) };
  }

  const sb = await clientSession();
  let echec: { message?: string; code?: string } | null = (await sb.auth.signInWithPassword({ email: emailTechnique(telephone), password: motdepasse })).error;
  if (!echec) {
    // Le lien vient du nom ; un chiffre est ajouté s'il est déjà pris ou réservé.
    const base = slugDepuis(nom);
    for (let i = 1; i <= 60; i++) {
      const slug = i === 1 ? base : base + (i < 40 ? i : Math.floor(Math.random() * 9000) + 1000);
      echec = (await sb.rpc("creer_restaurant", { p_nom: nom, p_slug: slug, p_telephone: telephone })).error;
      if (!echec || !(echec.code === "23505" || codeErreur(echec) === "LIEN_RESERVE")) break;
    }
  }
  if (echec) {
    await sb.auth.signOut();
    await service.auth.admin.deleteUser(data.user.id);
    return { ok: false, erreur: messageErreur(echec) };
  }
  redirect("/inscription/lieu");
}

/** Premier lien libre, pour l'aperçu pendant la saisie du nom. */
export async function lienPropose(nom: string): Promise<string> {
  const base = slugDepuis(nom);
  if (!(await permis("lien", 120, 600))) return base;
  const { data } = await clientService().from("restaurants").select("slug").like("slug", `${base}%`).limit(200);
  const pris = new Set((data ?? []).map((r) => r.slug));
  let i = 1;
  while (pris.has(i === 1 ? base : base + i)) i++;
  return i === 1 ? base : base + i;
}

export async function enregistrerLieu(d: { ville: string; quartier: string; logo_url: string | null }): Promise<Resultat> {
  const r = await monRestaurant();
  const v = zLieu.safeParse(d);
  if (!v.success) return { ok: false, erreur: "Vérifiez le formulaire.", champs: erreurs(v.error) };
  const { error } = await (await clientSession()).from("restaurants")
    .update({ ...v.data, logo_url: photo(v.data.logo_url) }).eq("id", r.id);
  if (error) return { ok: false, erreur: messageErreur(error) };
  redirect("/app");
}

export async function connecter(d: { telephone: string; motdepasse: string }): Promise<Resultat> {
  const v = zConnexion.safeParse(d);
  if (!v.success) return { ok: false, erreur: "Vérifiez le formulaire.", champs: erreurs(v.error) };
  if (!(await permis("connexion", 30, 900)) || !(await permis("connexion", 8, 900, v.data.telephone))) return TROP;
  const sb = await clientSession();
  const { data, error } = await sb.auth.signInWithPassword({ email: emailTechnique(v.data.telephone), password: v.data.motdepasse });
  if (error || !data.user) {
    return { ok: false, erreur: error?.code === "invalid_credentials" ? "Numéro ou mot de passe incorrect." : messageErreur(error) };
  }
  const { data: admin } = await sb.rpc("est_admin");
  redirect(admin ? "/admin" : "/app");
}

export async function deconnecter() {
  await (await clientSession()).auth.signOut({ scope: "local" });
  redirect("/connexion");
}

export async function demanderMotDePasse(telephone: string): Promise<Resultat> {
  const v = zTelephone.safeParse(telephone);
  if (!v.success) return { ok: false, erreur: "Vérifiez le numéro.", champs: { telephone: v.error.issues[0].message } };
  if (!(await permis("motdepasse", 5, 3600))) return TROP;
  const service = clientService();
  const { data } = await service.from("restaurants").select("id").eq("telephone", v.data).limit(1).maybeSingle();
  if (data) await service.from("demandes_mdp").upsert({ restaurant_id: data.id, created_at: new Date().toISOString() }, { onConflict: "restaurant_id" });
  // Même réponse dans tous les cas : on ne dit pas si le numéro existe.
  return { ok: true };
}

export async function choisirMotDePasse(jeton: string, motdepasse: string): Promise<Resultat> {
  const v = zMotDePasse.safeParse(motdepasse);
  if (!v.success) return { ok: false, erreur: "Vérifiez le mot de passe.", champs: { motdepasse: v.error.issues[0].message } };
  if (!(await permis("nouveau-mdp", 10, 3600))) return TROP;
  const service = clientService();
  const { data: id } = await service.rpc("consommer_lien_mdp", { p_empreinte: createHash("sha256").update(String(jeton)).digest("hex") });
  if (!id) return { ok: false, erreur: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau." };
  const { error } = await service.auth.admin.updateUserById(id, { password: v.data });
  if (error) return { ok: false, erreur: "Ce mot de passe n’a pas été accepté. Demandez un nouveau lien et choisissez-en un autre." };
  return { ok: true };
}
