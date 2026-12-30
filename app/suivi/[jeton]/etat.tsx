"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, CircleX, MessageCircle } from "lucide-react";
import { francs, heure, STATUTS, whatsapp } from "@/lib/format";
import type { Suivi } from "@/lib/suivi";

export function EtatSuivi({ jeton, initial }: { jeton: string; initial: Suivi }) {
  const [s, setS] = useState(initial);
  const fini = s.statut === "expediee" || s.statut === "annulee";
  useEffect(() => {
    if (fini) return;
    const lire = async () => {
      if (document.hidden) return;
      try { const r = await fetch(`/api/suivi/${jeton}`, { cache: "no-store" }); if (r.ok) setS(await r.json()); } catch { /* réseau coupé : on réessaie au prochain tour */ }
    };
    const id = setInterval(lire, 10_000);
    document.addEventListener("visibilitychange", lire);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", lire); };
  }, [jeton, fini]);
  const r = s.restaurant, etape = { attente: 0, preparation: 1, expediee: 2, annulee: 0 }[s.statut];
  const cl = (i: number) => (i < etape || s.statut === "expediee" ? "fait" : i === etape ? "ici" : "");
  return (
    <>
      <header className="retour"><a className="rond" href={`/${r.slug}`} aria-label="Retour au menu"><ArrowLeft className="ic" /></a><h1>Votre commande</h1></header>
      <main className="etroit pb-12!">
        <div className="rang mb-[26px]"><div><p className="mu">Votre code</p><span className="code text-[2.25rem]!">{s.code}</span></div><span className={`st ${STATUTS[s.statut].classe}`} role="status">{STATUTS[s.statut].nom}</span></div>
        {s.statut === "annulee" ? <div className="note ko mb-6"><CircleX className="ic" /><span><b>{r.nom} a annulé cette commande</b><br />Motif : {s.motif}{s.annulee && <><br />{heure(s.annulee)}</>}</span></div>
          : <ul className="etapes">
            <li className={etape === 0 ? "ici" : "fait"}><b>Commande reçue</b><p className="mu">{heure(s.recue)}{etape === 0 && `, ${r.nom} va la préparer`}</p></li>
            <li className={cl(1)}><b>En préparation</b><p className="mu">{s.preparee ? heure(s.preparee) + (etape === 1 ? `, ${r.nom} prépare vos plats` : "") : `${r.nom} préparera vos plats`}</p></li>
            <li className={cl(2)}><b>Expédiée</b><p className="mu">{s.expediee ? `${heure(s.expediee)}, le livreur est en route avec votre colis` : "Le livreur sera en route avec votre colis"}</p></li>
          </ul>}
        <div className="mb-6">{s.lignes.map((l, i) => <div className="tot" key={i}><span>{l.quantite} × {l.nom}</span><b className="num whitespace-nowrap">{francs(l.quantite * l.prix)}</b></div>)}
          <div className="tot g"><span>{s.statut === "annulee" ? "Total" : "À payer à la livraison"}</span><span className="num">{francs(s.total)}</span></div></div>
        <a className="btn ligne plein" href={whatsapp(r.telephone, `Bonjour, je vous écris pour ma commande ${s.code}.`)}><MessageCircle className="ic" />Écrire au restaurant sur WhatsApp</a>
      </main>
    </>
  );
}
