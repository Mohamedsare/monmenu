import Link from "next/link";
import { ChevronRight, KeyRound, MessageCircle } from "lucide-react";
import { Camembert, Graphique } from "@/components/graphiques";
import { IlYA } from "@/components/ilya";
import { clientSession } from "@/lib/supabase/serveur";
import { exigerAdmin } from "@/lib/session";
import { dansJours, dateCourte, FORMULES, francs, moisCourt, moisLong, nombre, pluriel, whatsapp } from "@/lib/format";
import type { Paiement } from "@/lib/types";

type Stats = { revenus: { mois: string; v: number }[]; abonnes_mois: { mois: string; v: number }[]; mensuel: number; annuel: number; essai: number; expires: number };

export default async function Accueil() {
  await exigerAdmin();
  const sb = await clientSession(), maintenant = new Date();
  const [st, pa, fin, mdp] = await Promise.all([
    sb.rpc("stats_admin"),
    sb.from("paiements").select("*, restaurants(nom)", { count: "exact" }).eq("statut", "attente").order("created_at", { ascending: false }).limit(3),
    sb.from("restaurants").select("id, nom, telephone, acces_jusqu_au").neq("formule", "essai").eq("suspendu", false).gt("acces_jusqu_au", maintenant.toISOString()).lt("acces_jusqu_au", new Date(+maintenant + 7 * 86_400_000).toISOString()).order("acces_jusqu_au").limit(8),
    sb.from("demandes_mdp").select("created_at, restaurants(id, nom)").order("created_at"),
  ]);
  if (st.error || pa.error || fin.error || mdp.error) throw new Error("Lecture des chiffres impossible");
  const s = st.data as Stats, n = s.revenus.length, ce = s.revenus[n - 1], avant = s.revenus[n - 2], ecart = ce.v - avant.v, nb = pa.count ?? 0;
  const moisAvant = moisLong(avant.mois), mois = (d: { mois: string; v: number }[]) => d.map((x) => ({ l: moisCourt(x.mois), nom: moisLong(x.mois), v: x.v }));
  const demandes = mdp.data as unknown as { created_at: string; restaurants: { id: string; nom: string } }[];
  return <>
    <div className="titre"><h1>MonMenu aujourd’hui</h1></div>
    {!!demandes.length && <section className="bloc border-mangue!"><h2 className="mb-1">{demandes.length > 1 ? `${demandes.length} mots de passe demandés` : "Un mot de passe demandé"}</h2>
      {demandes.map((x) => <Link key={x.restaurants.id} className="fiche rang" href={`/admin/restaurants/${x.restaurants.id}`}><span className="flex items-center gap-3"><KeyRound className="ic" /><span><b>{x.restaurants.nom}</b><br /><span className="mu pt"><IlYA date={x.created_at} /></span></span></span><ChevronRight className="ic" /></Link>)}</section>}
    <div className="g-tb">
      <section className="chiffre-cle s5"><p>Abonnements encaissés en {moisLong(ce.mois)}</p><p className="v" data-test="revenus-mois">{nombre(ce.v)} <small>FCFA</small></p>
        <p>{ecart === 0 ? `Comme en ${moisAvant}` : `${francs(Math.abs(ecart))} de ${ecart > 0 ? "plus" : "moins"} qu’en ${moisAvant}`}</p>
        <div className="trois"><div><b>{s.mensuel + s.annuel}</b><span>abonné{s.mensuel + s.annuel > 1 && "s"}</span></div><div><b>{s.essai}</b><span>en essai</span></div><div><b>{s.expires}</b><span>expiré{s.expires > 1 && "s"}</span></div></div></section>
      <section className="bloc s7 border-2!" style={nb ? { borderColor: "var(--mangue)" } : undefined}><div className="rang"><h2>{nb ? `${pluriel(nb, "paiement")} à vérifier` : "Aucun paiement à vérifier"}</h2><Link className="lien" href="/admin/paiements">Tout voir</Link></div>
        {(pa.data as (Paiement & { restaurants: { nom: string } })[]).map((p) => <Link className="fiche rang" key={p.id} href={`/admin/paiements/${p.id}`}><span><b>{p.restaurants.nom}</b><br /><span className="mu pt">{FORMULES[p.formule]}, <IlYA date={p.created_at} /></span></span><b className="num whitespace-nowrap">{francs(p.montant)}</b></Link>)}</section>
      <section className="bloc s7"><h2>Revenus par mois</h2><p className="mu pt">Paiements validés, 6 derniers mois</p><Graphique type="barres" titre="Revenus par mois" u="F" d={mois(s.revenus)} vide="Aucun paiement validé pour le moment." /></section>
      <section className="bloc s5"><h2>Formules</h2><p className="mu pt">Restaurants actifs</p><Camembert pourcent={false} centre={String(s.mensuel + s.annuel + s.essai)} sous="actifs" vide="Aucun restaurant actif." d={[{ nom: "Mensuel", v: s.mensuel }, { nom: "Annuel", v: s.annuel }, { nom: "Essai", v: s.essai }]} /></section>
      <section className="bloc s7"><h2>Restaurants abonnés</h2><p className="mu pt">À la fin de chaque mois</p><Graphique type="courbe" titre="Restaurants abonnés" u="restaurant" d={mois(s.abonnes_mois)} vide="Aucun abonné pour le moment." /></section>
      <section className="bloc s5"><h2>À relancer</h2><p className="mu pt">L’abonnement finit bientôt</p>
        {fin.data.length ? fin.data.map((r) => <div className="fiche rang" key={r.id}><Link className="min-w-0 no-underline" href={`/admin/restaurants/${r.id}`}><b className="wrap-anywhere">{r.nom}</b><br /><span className="mu pt">{dansJours(r.acces_jusqu_au)}</span></Link><a className="rond" target="_blank" rel="noreferrer" aria-label={`Écrire à ${r.nom}`} href={whatsapp(r.telephone, `Bonjour ${r.nom}, votre abonnement MonMenu finit le ${dateCourte(r.acces_jusqu_au)}. Renouvelez-le dans votre espace pour garder votre menu en ligne.`)}><MessageCircle className="ic" /></a></div>)
          : <p className="mu py-6">Aucun abonnement ne finit dans les 7 jours.</p>}</section>
    </div>
  </>;
}
