import { notFound } from "next/navigation";
import { CircleX, MessageCircle, Navigation } from "lucide-react";
import { CarteLecture } from "@/components/carte-lecture";
import { Copier } from "@/components/copier";
import { Retour } from "@/components/coque";
import { Gestes } from "@/components/gestes";
import { Imprimer } from "@/components/imprimer";
import { clientSession } from "@/lib/supabase/serveur";
import { restaurantActif } from "@/lib/session";
import { francs, itineraire, STATUTS, telephone, whatsapp } from "@/lib/format";
import type { Commande } from "@/lib/types";

export const metadata = { title: "Commande" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const r = await restaurantActif();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data, error } = await (await clientSession()).from("commandes").select("*, commande_lignes(*)").eq("id", id).maybeSingle();
  if (error) throw new Error("Lecture de la commande impossible");
  if (!data) notFound();
  const c = data as Commande;
  const lien = c.latitude !== null && c.longitude !== null ? itineraire(c.latitude, c.longitude) : null;
  return <>
    <div className="titre"><Retour href="/app/commandes" titre={c.code} code /><span className={`st ${STATUTS[c.statut].classe}`}>{STATUTS[c.statut].nom}</span></div>
    {c.statut === "annulee" && <div className="note ko mb-4"><CircleX className="ic" /><span><b>Commande annulée</b><br />Motif : {c.motif_annulation}</span></div>}
    <div className="cote-large"><div className="min-w-0">
      <section className="bloc"><h2>À préparer</h2>
        {c.commande_lignes.sort((a, b) => a.id - b.id).map((l) => <div key={l.id}><div className="tot"><span className="wrap-anywhere">{l.quantite} × {l.nom}</span><b className="num whitespace-nowrap">{francs(l.quantite * l.prix)}</b></div>{l.note && <p className="note px-3! py-2! wrap-anywhere">{l.note}</p>}</div>)}
        <div className="tot g"><span>À encaisser</span><span className="num">{francs(c.total)}</span></div></section>
      <section className="bloc"><h2 className="wrap-anywhere">{c.client_nom ?? "Client"}</h2><p className="mu mb-3">{[c.client_quartier, c.client_telephone && telephone(c.client_telephone)].filter(Boolean).join(", ")}</p>
        {lien ? <><div className="carte"><CarteLecture point={{ lat: c.latitude!, lng: c.longitude! }} precision={c.precision_m} /><span className="bulle z-[1000]">{c.position_manuelle ? "Point placé à la main" : `Précision : ${c.precision_m ?? 0} mètres`}</span></div>
          <div className="g2 mt-3 gap-2.5!"><a className="btn sec" href={lien} target="_blank" rel="noreferrer"><Navigation className="ic" />Itinéraire</a>{c.client_telephone && <a className="btn ligne" href={whatsapp(c.client_telephone, `Bonjour, ici ${r.nom}, pour votre commande ${c.code}.`)} target="_blank" rel="noreferrer"><MessageCircle className="ic" />WhatsApp</a>}</div>
          <Copier className="lien mt-1.5 border-0 bg-transparent" texte={lien}>Copier la position pour le livreur</Copier></>
          : <p className="mu">Le nom, le numéro et la position sont effacés 90 jours après la commande.</p>}</section>
    </div><div className="min-w-0">
      <section className="bloc"><h2>Étiquette du colis</h2><p className="mu pt mb-[14px]">Collez-la, ou écrivez le code au marqueur.</p>
        <div className="etiq rounded-petit border-2 border-encre bg-white p-4 text-center"><b>{r.nom}</b><div className="font-titre text-[4rem] leading-[1.1] font-extrabold tracking-[.06em]">{c.code}</div><p className="wrap-anywhere">{[c.client_nom, c.client_quartier].filter(Boolean).join(", ")}</p><b className="num">À encaisser : {francs(c.total)}</b></div>
        <Imprimer /></section>
      <Gestes id={c.id} statut={c.statut} large />
    </div></div>
  </>;
}
