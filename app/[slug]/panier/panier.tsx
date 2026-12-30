"use client";
import { ArrowLeft, Clock } from "lucide-react";
import { PhotoPlat } from "@/components/image";
import { francs } from "@/lib/format";
import { chiffrer, usePanier } from "@/lib/panier";
import type { PlatDuJour } from "@/lib/types";

export function Panier({ slug, plats, blocage }: { slug: string; plats: PlatDuJour[]; blocage: string | null }) {
  const panier = usePanier(slug);
  const { l, total, absents } = chiffrer(panier.lignes, plats);
  const bloque = !!blocage || !!absents.length;
  return (
    <>
      <header className="retour"><a className="rond" href={`/${slug}`} aria-label="Retour au menu"><ArrowLeft className="ic" /></a><h1>Votre commande</h1></header>
      {!panier.pret ? <main className="etroit" aria-busy="true"><div className="attente mb-3 h-20" /><div className="attente h-20" /></main>
        : !l.length ? <main className="vide"><img src="/img-monmenu/assiette.svg" alt="" /><h2>Votre commande est vide</h2><p className="mu">Choisissez un plat du jour pour commencer.</p><a className="btn" href={`/${slug}`}>Voir le menu</a></main>
        : <>
          <main className="etroit">
            {blocage && <div className="note mb-3"><Clock className="ic" /><span><b>Commandes fermées</b><br />{blocage}</span></div>}
            {l.map((x) => (
              <div className="lg" key={x.i}><PhotoPlat url={x.plat?.photo_url ?? null} taille={60} />
                <div className="m wrap-anywhere"><b>{x.plat?.nom ?? x.nom}</b><br />{x.dispo ? <span className="mu num">{francs(x.plat!.prix)}</span> : <span className="st ko">Plus disponible</span>}{x.note && <span className="pt mu block">{x.note}</span>}</div>
                {x.dispo ? <div className="qte"><button aria-label={`Moins de ${x.plat!.nom}`} onClick={() => panier.changer(x.i, -1)}>−</button><b aria-live="polite">{x.quantite}</b><button aria-label={`Plus de ${x.plat!.nom}`} onClick={() => panier.changer(x.i, 1)}>+</button></div>
                  : <button className="btn danger petit" onClick={() => panier.retirer([x.plat_id])}>Retirer</button>}
              </div>
            ))}
            <a className="lien" href={`/${slug}`}>Ajouter un autre plat</a>
            <div className="tot g mt-[14px] border-t-2 border-encre"><span>Total des plats</span><span className="num">{francs(total)}</span></div>
            <p className="mu">La livraison est à régler avec le restaurant. Vous payez à la réception.</p>
          </main>
          <div className="barre">{bloque ? <button className="btn plein" disabled>{blocage ? "Commandes fermées" : "Retirez d’abord le plat indisponible"}</button> : <a className="btn plein" href={`/${slug}/commander`}>Continuer</a>}</div>
        </>}
    </>
  );
}
