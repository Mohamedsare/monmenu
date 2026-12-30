import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, CircleX, Gift, Share2 } from "lucide-react";
import { Camembert, Graphique, Periodes } from "@/components/graphiques";
import { IlYA } from "@/components/ilya";
import { PhotoPlat } from "@/components/image";
import { clientSession } from "@/lib/supabase/serveur";
import { estActif, monRestaurant } from "@/lib/session";
import { court, dateCourte, francs, jourCourt, joursRestants, nombre, pluriel } from "@/lib/format";
import type { Categorie, Restaurant } from "@/lib/types";

type Stats = {
  ca_jour: number; ca_hier: number; commandes: number; expediees: number; heures_ca: { h: number; v: number }[]; jours_ca: { j: string; v: number }[];
  heures_nb: { h: number; v: number }[]; categories: { c: Categorie; v: number }[]; top: { nom: string; n: number; photo: string | null }[];
};
/** Garde les heures utiles : ouverture, fermeture et toute heure avec une vente. */
function heuresUtiles(d: { h: number; v: number }[], r: Restaurant) {
  const o = +r.ouverture.slice(0, 2), f = +r.fermeture.slice(0, 2), avec = d.filter((x) => x.v).map((x) => x.h);
  const [a, b] = o < f ? [Math.min(o, ...avec), Math.max(f, ...avec)] : [0, 23];
  return d.filter((x) => x.h >= a && x.h <= b).map((x) => ({ l: `${x.h}h`, nom: `${x.h} h`, v: x.v }));
}

export default async function Accueil() {
  const r = await monRestaurant();
  if (r.suspendu) return <div className="vide pt-5!"><img src="/img-monmenu/monmenu-symbole.svg" alt="" /><h1>Votre restaurant est suspendu</h1><p className="mu">Votre menu n’est plus visible des clients. Vos plats et vos commandes sont gardés. Contactez MonMenu pour le rouvrir.</p></div>;
  if (!estActif(r)) return <div className="vide pt-5!"><img src="/img-monmenu/monmenu-symbole.svg" alt="" /><h1>{r.formule === "essai" ? "Votre essai est terminé" : "Votre abonnement est terminé"}</h1><p className="mu">Vos plats et vos commandes sont gardés. Choisissez une formule pour remettre votre menu en ligne.</p><Link className="btn" href="/app/abonnement">Choisir une formule</Link></div>;
  if (!r.quartier) redirect("/inscription/lieu");

  const sb = await clientSession();
  const { count: plats } = await sb.from("plats").select("id", { count: "exact", head: true });
  if (!plats) {
    const j = joursRestants(r.acces_jusqu_au);
    return <>
      <div className="titre"><h1 className="wrap-anywhere">Bienvenue, {r.nom}</h1></div>
      {r.formule === "essai" && <div className="note ok mb-4"><Gift className="ic" /><span><b>Votre essai gratuit est ouvert</b><br />Il reste {j} jour{j > 1 && "s"}. Tout est accessible.</span></div>}
      <section className="bloc max-w-[640px]"><h2 className="mb-2.5">Recevez votre première commande</h2>
        <ul className="etapes mt-4">
          <li className="ici"><b>Ajoutez vos plats</b><p className="mu">Une photo, un nom, un prix.</p><Link className="btn petit mt-2.5" href="/app/plats/nouveau">Ajouter un plat</Link></li>
          <li><b>Cochez le menu du jour</b><p className="mu">Seuls les plats cochés sont visibles.</p></li>
          <li><b>Partagez votre lien</b><p className="mu">Sur WhatsApp, Facebook ou en affiche.</p></li>
        </ul></section>
    </>;
  }

  const [stats, attente] = await Promise.all([
    sb.rpc("stats_restaurant"),
    sb.from("commandes").select("id, code, client_nom, created_at", { count: "exact" }).eq("statut", "attente").order("created_at", { ascending: false }).limit(3),
  ]);
  if (stats.error || attente.error) throw new Error("Lecture des chiffres impossible");
  const s = stats.data as Stats, ecart = s.ca_jour - s.ca_hier, nb = attente.count ?? 0;
  const total7 = s.categories.reduce((a, x) => a + x.v, 0);
  const cat = (c: Categorie) => s.categories.find((x) => x.c === c)?.v ?? 0;
  const max = s.top[0]?.n ?? 1;
  return <>
    <div className="titre"><h1 className="wrap-anywhere">Bonjour, {r.nom}</h1><Link className="btn petit" href="/app/partager"><Share2 className="ic" />Partager mon menu</Link></div>
    <div className="g-tb">
      <section className="chiffre-cle s5"><p>Chiffre d’affaires aujourd’hui</p><p className="v" data-test="ca-jour">{nombre(s.ca_jour)} <small>FCFA</small></p>
        <p>{ecart === 0 ? "Comme hier" : `${francs(Math.abs(ecart))} de ${ecart > 0 ? "plus" : "moins"} qu’hier`}</p>
        <div className="trois"><div><b>{s.commandes}</b><span>commande{s.commandes > 1 && "s"}</span></div><div><b>{s.expediees}</b><span>expédiée{s.expediees > 1 && "s"}</span></div><div><b>{s.expediees ? francs(s.ca_jour / s.expediees) : "0 F"}</b><span>panier moyen</span></div></div></section>
      <Link className="bloc s7 block border-2! no-underline" style={nb ? { borderColor: "var(--mangue)" } : undefined} href="/app/commandes">
        <div className="rang"><h2>{nb ? `${pluriel(nb, "commande")} en attente` : "Aucune commande en attente"}</h2><ChevronRight className="ic" /></div>
        {nb ? attente.data!.map((c) => <div className="fiche rang" key={c.id}><span className="min-w-0 truncate"><b className="code text-[1.125rem]!">{c.code}</b>&ensp;{c.client_nom}</span><span className="mu pt whitespace-nowrap"><IlYA date={c.created_at} /></span></div>)
          : <p className="mu mt-2">Les nouvelles commandes arrivent ici toutes seules.</p>}</Link>
      <section className="bloc s8"><Periodes jour={heuresUtiles(s.heures_ca, r)} jours={s.jours_ca.map((x, i) => ({ l: i >= 23 ? jourCourt(x.j) : dateCourte(x.j).replace(/ .*/, ""), nom: dateCourte(x.j), v: x.v }))} /></section>
      <section className="bloc s4"><h2>Ce qui se vend</h2><p className="mu pt">Part du chiffre d’affaires, 7 jours</p>
        <Camembert pourcent centre={court(total7)} sous="FCFA" vide="Vos ventes apparaîtront après la première commande expédiée." d={[{ nom: "Plats", v: cat("plat") }, { nom: "Boissons", v: cat("boisson") }, { nom: "À côté", v: cat("accompagnement") }]} /></section>
      <section className="bloc s6"><h2>Commandes par heure</h2><p className="mu pt">Aujourd’hui</p><Graphique type="barres" titre="Commandes par heure" u="commande" d={heuresUtiles(s.heures_nb, r)} vide="Aucune commande aujourd’hui." /></section>
      <section className="bloc s6"><h2>Plats les plus vendus</h2><p className="mu pt mb-1.5">7 jours</p>
        {s.top.length ? s.top.map((p) => <div className="lg py-[9px]!" key={p.nom}><PhotoPlat url={p.photo} taille={60} /><div className="m"><div className="rang"><b className="wrap-anywhere">{p.nom}</b><span className="num">{p.n}</span></div><div className="mt-1.5 h-2 rounded bg-bissap-clair"><div className="h-2 rounded bg-bissap" style={{ width: `${(p.n / max) * 100}%` }} /></div></div></div>)
          : <p className="mu py-10 text-center">Aucune vente sur 7 jours.</p>}</section>
    </div>
  </>;
}
