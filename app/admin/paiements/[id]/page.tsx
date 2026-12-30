import { notFound } from "next/navigation";
import { MessageSquareText } from "lucide-react";
import { Retour } from "@/components/coque";
import { clientSession } from "@/lib/supabase/serveur";
import { exigerAdmin } from "@/lib/session";
import { dateLongue, FORMULES, francs, telephone } from "@/lib/format";
import type { Paiement } from "@/lib/types";
import { Decision } from "./decision";

export const metadata = { title: "Vérifier un paiement" };
const ETAT = { attente: ["att", "À vérifier"], valide: ["exp", "Validé"], refuse: ["ko", "Refusé"] } as const;
/** Même calcul que Postgres : le 31 janvier + 1 mois donne le dernier jour de février. */
function ajouterMois(d: Date, n: number) { const x = new Date(d), j = x.getUTCDate(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + n); x.setUTCDate(Math.min(j, new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate())); return x; }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await exigerAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data, error } = await (await clientSession()).from("paiements").select("*, restaurants(id, nom, telephone, acces_jusqu_au)").eq("id", id).maybeSingle();
  if (error) throw new Error("Lecture du paiement impossible");
  if (!data) notFound();
  const p = data as Paiement & { fin_acces: string | null; restaurants: { id: string; nom: string; telephone: string; acces_jusqu_au: string } }, r = p.restaurants;
  const fin = p.statut === "attente" ? ajouterMois(new Date(Math.max(Date.now(), +new Date(r.acces_jusqu_au))), p.formule === "annuel" ? 12 : 1) : p.fin_acces;
  return <>
    <div className="titre"><Retour href="/admin/paiements" titre={r.nom} /><span className={`st ${ETAT[p.statut][0]}`}>{ETAT[p.statut][1]}</span></div>
    <div className="max-w-[620px]">
      <section className="bloc"><p className="mu">ID de la transaction</p><p className="mb-[14px] font-titre text-[1.375rem] font-bold wrap-anywhere">{p.transaction_id}</p>
        <div className="tot"><span>Montant attendu</span><b className="num">{francs(p.montant)}</b></div><div className="tot"><span>Formule</span><b>{FORMULES[p.formule]}</b></div><div className="tot"><span>Numéro du restaurant</span><b className="num">{telephone(r.telephone)}</b></div>
        {fin && <div className="tot"><span>Actif jusqu’au</span><b>{dateLongue(fin)}</b></div>}{p.motif_refus && <div className="tot"><span>Motif du refus</span><b className="text-right wrap-anywhere">{p.motif_refus}</b></div>}</section>
      {p.statut === "attente" && <><div className="note mb-4"><MessageSquareText className="ic" /><span>Retrouvez cet ID et ce montant dans vos SMS Orange Money avant de valider.</span></div><Decision id={p.id} restaurant={r.id} /></>}
    </div>
  </>;
}
