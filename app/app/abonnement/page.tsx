import Link from "next/link";
import { CircleX } from "lucide-react";
import { clientSession } from "@/lib/supabase/serveur";
import { estActif, monRestaurant, parametres } from "@/lib/session";
import { dateLongue, FORMULES, francs, joursRestants } from "@/lib/format";
import type { Paiement } from "@/lib/types";
import { Formules } from "./formules";

export const metadata = { title: "Abonnement" };
const ETAT = { attente: ["att", "À vérifier"], valide: ["exp", "Validé"], refuse: ["ko", "Refusé"] } as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ choisir?: string }> }) {
  const [r, p, { choisir }] = await Promise.all([monRestaurant(), parametres(), searchParams]);
  const { data, error } = await (await clientSession()).from("paiements").select("*").order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error("Lecture des paiements impossible");
  const paiements = data as Paiement[], attente = paiements.find((x) => x.statut === "attente");
  const actif = estActif(r), j = joursRestants(r.acces_jusqu_au), essai = r.formule === "essai";
  const historique = !!paiements.length && <section className="bloc"><h2>Paiements</h2>{paiements.map((x) => <div className="fiche rang" key={x.id}><span className="min-w-0 wrap-anywhere"><b>{dateLongue(x.created_at)}</b><br /><span className="mu pt">{x.transaction_id}{x.motif_refus && <><br />Motif : {x.motif_refus}</>}</span></span><span className="flex-none text-right"><b className="num">{francs(x.montant)}</b><br /><span className={`st ${ETAT[x.statut][0]}`}>{ETAT[x.statut][1]}</span></span></div>)}</section>;

  if (attente) return <div className="max-w-[560px]"><h1 className="mb-[18px]">Paiement en vérification</h1>
    <section className="bloc"><ul className="etapes mt-1.5"><li className="fait"><b>Identifiant reçu</b><p className="mu wrap-anywhere">{attente.transaction_id}</p></li><li className="ici"><b>Vérification par MonMenu</b><p className="mu">Vous serez prévenu ici dès que c’est fait.</p></li><li className="pb-0!"><b>Abonnement {FORMULES[attente.formule].toLowerCase()} activé</b></li></ul></section>
    {!actif && <p className="mu mb-3">Votre menu reste fermé jusqu’à la validation.</p>}
    <p className="mu">Une erreur dans l’identifiant ?</p><Link className="lien" href="/app/abonnement/payer">Le corriger</Link></div>;

  if (actif && !essai && choisir !== "1") return <><div className="titre"><h1>Abonnement</h1></div><div className="max-w-[760px]">
    <section className="chiffre-cle"><p>Formule {r.formule === "annuel" ? "annuelle" : "mensuelle"} active</p><p className="v">{j} jour{j > 1 && "s"}</p><p>jusqu’au {dateLongue(r.acces_jusqu_au)}</p><Link className="btn mangue mt-4" href="/app/abonnement?choisir=1">Renouveler</Link></section>{historique}</div></>;

  const refus = paiements[0]?.statut === "refuse" ? paiements[0] : null;
  const economie = p.prix_mensuel * 12 - p.prix_annuel;
  return <><div className="titre"><div><h1>Abonnement</h1><p className="mu">{r.suspendu ? "Restaurant suspendu" : actif ? `${essai ? "Essai gratuit" : "Abonnement"}, il reste ${j} jour${j > 1 ? "s" : ""}` : essai ? "Votre essai est terminé" : "Votre abonnement est terminé"}</p></div></div>
    <div className="max-w-[760px]">
      {refus && <div className="note ko mb-4"><CircleX className="ic" /><span><b>Votre dernier paiement a été refusé</b><br />Motif : {refus.motif_refus}</span></div>}
      {actif && <p className="mu mb-3">Vos jours restants s’ajoutent à la nouvelle période.</p>}
      <Formules mensuel={p.prix_mensuel} annuel={p.prix_annuel} economie={economie} />{historique}</div></>;
}
