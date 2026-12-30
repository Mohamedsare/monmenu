import { notFound } from "next/navigation";
import { KeyRound, MessageCircle } from "lucide-react";
import { Retour } from "@/components/coque";
import { clientSession } from "@/lib/supabase/serveur";
import { exigerAdmin } from "@/lib/session";
import { ETATS, etatResto } from "@/lib/admin";
import { dateLongue, FORMULES, francs, telephone, whatsapp } from "@/lib/format";
import type { Restaurant } from "@/lib/types";
import { Acces, Offrir } from "./actions";

export const metadata = { title: "Restaurant" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await exigerAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sb = await clientSession();
  const [re, pl, pa, md] = await Promise.all([
    sb.from("restaurants").select("*").eq("id", id).maybeSingle(),
    sb.from("plats").select("id", { count: "exact", head: true }).eq("restaurant_id", id).eq("archive", false),
    sb.from("paiements").select("montant").eq("restaurant_id", id).eq("statut", "valide"),
    sb.from("demandes_mdp").select("id").eq("restaurant_id", id).maybeSingle(),
  ]);
  if (re.error || pa.error) throw new Error("Lecture du restaurant impossible");
  if (!re.data) notFound();
  const r = re.data as Restaurant, e = ETATS[etatResto(r)];
  return <>
    <div className="titre"><Retour href="/admin/restaurants" titre={r.nom} /><span className={`st ${e.classe}`}>{e.nom}</span></div>
    {md.data && <div className="note mb-4"><KeyRound className="ic" /><span><b>Mot de passe oublié</b><br />Ce restaurant demande un nouveau mot de passe. Vérifiez que c’est bien lui, puis envoyez-lui le lien plus bas.</span></div>}
    <div className="g2">
      <section className="bloc"><h2 className="mb-2.5">Abonnement</h2><div className="tot"><span>Formule</span><b>{FORMULES[r.formule]}</b></div><div className="tot"><span>Jusqu’au</span><b>{dateLongue(r.acces_jusqu_au)}</b></div><div className="tot"><span>Total payé</span><b className="num">{francs(pa.data.reduce((a, x) => a + x.montant, 0))}</b></div><Offrir id={r.id} nom={r.nom} /></section>
      <section className="bloc"><h2 className="mb-2.5">Activité</h2><div className="tot items-center p-0!"><span>Lien</span><a className="lien wrap-anywhere" href={`/${r.slug}`} target="_blank">/{r.slug}</a></div><div className="tot"><span>Numéro</span><b className="num">{telephone(r.telephone)}</b></div><div className="tot"><span>Lieu</span><b className="text-right wrap-anywhere">{[r.quartier, r.ville].filter(Boolean).join(", ") || "À compléter"}</b></div><div className="tot"><span>Plats</span><b>{pl.count ?? 0}</b></div><div className="tot"><span>Inscrit le</span><b>{dateLongue(r.created_at)}</b></div><a className="btn ligne plein mt-3" href={whatsapp(r.telephone)} target="_blank" rel="noreferrer"><MessageCircle className="ic" />Écrire sur WhatsApp</a></section>
    </div>
    <section className="bloc"><h2>Accès</h2><p className="mu mb-2.5">Suspendre cache le menu aux clients. Les données restent.</p><Acces id={r.id} nom={r.nom} suspendu={r.suspendu} /></section>
  </>;
}
