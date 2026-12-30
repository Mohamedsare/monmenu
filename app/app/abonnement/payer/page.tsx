import { redirect } from "next/navigation";
import { Copy, Phone } from "lucide-react";
import { Copier } from "@/components/copier";
import { Retour } from "@/components/coque";
import { clientSession } from "@/lib/supabase/serveur";
import { monRestaurant, parametres } from "@/lib/session";
import { francs } from "@/lib/format";
import { Identifiant } from "./identifiant";

export const metadata = { title: "Payer" };
export default async function Page({ searchParams }: { searchParams: Promise<{ formule?: string }> }) {
  await monRestaurant();
  const [p, { formule }, { data: attente }] = await Promise.all([parametres(), searchParams, (await clientSession()).from("paiements").select("transaction_id").eq("statut", "attente").maybeSingle()]);
  if (attente) return <><div className="titre"><Retour href="/app/abonnement" titre="Corriger l’identifiant" /></div><div className="max-w-[620px]"><section className="bloc"><p className="mu mb-[14px]">Recopiez l’ID de la transaction tel qu’il est écrit dans le SMS d’Orange.</p><Identifiant formule="" actuel={attente.transaction_id} /></section></div></>;
  if (formule !== "mensuel" && formule !== "annuel") redirect("/app/abonnement");
  const montant = formule === "annuel" ? p.prix_annuel : p.prix_mensuel;
  const code = `*144*10*${p.numero_orange}*${montant}`;
  return <>
    <div className="titre"><Retour href="/app/abonnement?choisir=1" titre={`Payer ${francs(montant)}`} /></div>
    <div className="max-w-[620px]">
      <section className="bloc"><h2 className="mb-3">1. Composez ce code</h2><p className="ussd" data-test="ussd">*144*10*{p.numero_orange}*<b>{montant}</b>#</p>
        <div className="g2 mt-3 gap-2.5!"><a className="btn" href={`tel:${code}%23`}><Phone className="ic" />Composer</a><Copier className="btn sec" texte={`${code}#`}><Copy className="ic" />Copier</Copier></div>
        <p className="mu pt mt-3">Si « Composer » ne marche pas sur votre téléphone, copiez le code et collez-le dans le clavier d’appel.</p>
        <p className="mu pt mt-2">Validez avec votre code secret Orange Money. MonMenu ne vous le demandera jamais.</p></section>
      <section className="bloc"><h2 className="mb-3">2. Saisissez l’identifiant</h2><p className="mu mb-[14px]">Orange vous envoie un SMS avec l’ID de la transaction.</p><Identifiant formule={formule} /></section>
    </div>
  </>;
}
