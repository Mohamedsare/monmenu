import type { ReactNode } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { Coque } from "@/components/coque";
import { Direct } from "@/components/direct";
import { Logo } from "@/components/image";
import { clientSession } from "@/lib/supabase/serveur";
import { estActif, monRestaurant } from "@/lib/session";
import { dateCourte, joursRestants } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Mon espace", template: "%s | MonMenu" }, robots: { index: false } };

export default async function Espace({ children }: { children: ReactNode }) {
  const r = await monRestaurant();
  const sb = await clientSession();
  const [{ count }, { data: enAttente }] = await Promise.all([
    sb.from("commandes").select("id", { count: "exact", head: true }).eq("statut", "attente"),
    sb.from("paiements").select("id").eq("statut", "attente").maybeSingle(),
  ]);
  const actif = estActif(r), j = joursRestants(r.acces_jusqu_au), essai = r.formule === "essai";
  const etat = r.suspendu ? "Restaurant suspendu" : enAttente ? "Paiement en vérification"
    : !actif ? (essai ? "Essai terminé" : "Abonnement terminé")
    : essai ? `Essai, il reste ${j} jour${j > 1 ? "s" : ""}` : `Abonnement jusqu’au ${dateCourte(r.acces_jusqu_au)}`;
  // Rappel : 3 jours avant la fin d'un abonnement, 1 jour avant la fin de l'essai.
  const rappel = actif && !enAttente && j <= (essai ? 1 : 3);
  return (
    <Coque nom={r.nom} etat={etat} nb={actif ? count ?? 0 : 0} pastille={<Logo nom={r.nom} url={r.logo_url} taille={40} />}>
      {rappel && <div className="note mb-4"><Clock className="ic" /><span><b>{essai ? "Votre essai se termine bientôt" : "Votre abonnement se termine bientôt"}</b><br />Il finit le {dateCourte(r.acces_jusqu_au)}. <Link className="font-semibold underline underline-offset-3" href="/app/abonnement?choisir=1">{essai ? "Choisir une formule" : "Renouveler"}</Link></span></div>}
      {children}
      {actif && <Direct table="commandes" filtre={`restaurant_id=eq.${r.id}`} message="Nouvelle commande" />}
    </Coque>
  );
}
