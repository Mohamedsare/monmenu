import Link from "next/link";
import { Copy } from "lucide-react";
import { Copier } from "@/components/copier";
import { IlYA } from "@/components/ilya";
import { clientSession } from "@/lib/supabase/serveur";
import { exigerAdmin } from "@/lib/session";
import { dateLongue, francs } from "@/lib/format";
import type { Paiement, StatutPaiement } from "@/lib/types";

export const metadata = { title: "Paiements" };
const ONGLETS: { v: StatutPaiement; t: string; vide: string }[] = [{ v: "attente", t: "À vérifier", vide: "Aucun paiement à vérifier" }, { v: "valide", t: "Validés", vide: "Aucun paiement validé" }, { v: "refuse", t: "Refusés", vide: "Aucun paiement refusé" }];

export default async function Page({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  await exigerAdmin();
  const { etat } = await searchParams, o = ONGLETS.find((x) => x.v === etat) ?? ONGLETS[0];
  const sb = await clientSession();
  const [{ data, error }, { count }] = await Promise.all([
    sb.from("paiements").select("*, restaurants(nom)").eq("statut", o.v).order(o.v === "attente" ? "created_at" : "traite_le", { ascending: false }).limit(200),
    sb.from("paiements").select("id", { count: "exact", head: true }).eq("statut", "attente"),
  ]);
  if (error) throw new Error("Lecture des paiements impossible");
  return <>
    <div className="titre"><h1>Paiements</h1></div>
    <nav className="seg" aria-label="État des paiements">{ONGLETS.map((x) => <Link key={x.v} href={`/admin/paiements?etat=${x.v}`} className={x.v === o.v ? "on" : ""} aria-current={x.v === o.v ? "page" : undefined}>{x.t}{x.v === "attente" && ` ${count ?? 0}`}</Link>)}</nav>
    {data.length ? <div className="liste-cmd">{(data as (Paiement & { restaurants: { nom: string } })[]).map((p) => <div className="cmd min-w-0" key={p.id}>
      <div className="h"><h3 className="min-w-0 wrap-anywhere">{p.restaurants.nom}</h3><span className="prix">{francs(p.montant)}</span></div>
      <p className="mu">Formule {p.formule === "annuel" ? "annuelle" : "mensuelle"}, {p.statut === "attente" ? <IlYA date={p.created_at} /> : dateLongue(p.traite_le!)}</p>
      <p className="mt-1 font-[650] wrap-anywhere">{p.transaction_id}</p>{p.motif_refus && <p className="mu pt mt-1">Motif : {p.motif_refus}</p>}
      <div className="act">{p.statut === "attente" && <Link className="btn vert petit" href={`/admin/paiements/${p.id}`}>Vérifier</Link>}<Copier className="btn ligne petit" texte={p.transaction_id}><Copy className="ic" />Copier l’ID</Copier></div>
    </div>)}</div> : <div className="vide"><img src="/img-monmenu/monmenu-symbole.svg" alt="" /><h2>{o.vide}</h2><p className="mu">Les paiements déclarés par les restaurants arrivent ici tout seuls.</p></div>}
  </>;
}
