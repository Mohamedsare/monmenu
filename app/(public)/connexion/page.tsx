import { redirect } from "next/navigation";
import { PageAuth } from "@/components/auth";
import { clientSession } from "@/lib/supabase/serveur";
import { estAdmin, utilisateur } from "@/lib/session";
import { Formulaire } from "./formulaire";

export const metadata = { title: "Se connecter" };
export default async function Page() {
  const u = await utilisateur();
  if (u) {
    if (await estAdmin()) redirect("/admin");
    const { data } = await (await clientSession()).from("restaurants").select("id").eq("proprietaire_id", u.id).maybeSingle();
    if (data) redirect("/app");
  }
  return <PageAuth><h1>Bon retour</h1><p className="mu mb-6">Connectez-vous avec votre numéro WhatsApp.</p><Formulaire /></PageAuth>;
}
