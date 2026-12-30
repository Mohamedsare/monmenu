import { redirect } from "next/navigation";
import { PageAuth } from "@/components/auth";
import { clientService } from "@/lib/supabase/admin";
import { siteCourt } from "@/lib/format";
import { utilisateur } from "@/lib/session";
import { Formulaire } from "./formulaire";

export const metadata = { title: "Créer votre restaurant" };
export default async function Page() {
  if (await utilisateur()) redirect("/app");
  const { data } = await clientService().from("parametres").select("jours_essai").maybeSingle();
  const j = data?.jours_essai ?? 0;
  return (
    <PageAuth>
      <p className="mu">Étape 1 sur 2</p><h1>Créez votre restaurant</h1>
      <p className="mu mb-6">{j > 0 ? `${j} jour${j > 1 ? "s" : ""} gratuit${j > 1 ? "s" : ""}, sans payer.` : "Votre espace est prêt en une minute."}</p>
      <Formulaire site={siteCourt()} />
    </PageAuth>
  );
}
