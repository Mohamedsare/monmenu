"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Banknote, Clock, LocateFixed, MapPin, TriangleAlert } from "lucide-react";
import { Champ, ChampTelephone } from "@/components/champ";
import { francs } from "@/lib/format";
import { chiffrer, usePanier } from "@/lib/panier";
import { usePosition, type Mesure } from "@/lib/position";
import type { PlatDuJour } from "@/lib/types";
import { erreurs, zClient } from "@/lib/validations";

const Carte = dynamic(() => import("@/components/carte"), { ssr: false, loading: () => <div className="attente h-full rounded-none!" /> });
const VILLES: Record<string, [number, number]> = { "bobo-dioulasso": [11.1771, -4.2979], koudougou: [12.2526, -2.3627], ouahigouya: [13.5828, -2.4216], banfora: [10.6333, -4.7667], "fada n'gourma": [12.0616, 0.3584], kaya: [13.0917, -1.0844], tenkodogo: [11.78, -0.3697] };
const MOI = "monmenu:client";

type Pos = { lat: number; lng: number; precision: number | null; manuelle: boolean; confirme: boolean };
type Souci = { type: "reseau" | "autre"; texte: string } | { type: "plats"; ids: string[]; noms: string[] };

export function Commander({ slug, ville, plats, blocage: blocageInitial }: { slug: string; ville: string; plats: PlatDuJour[]; blocage: string | null }) {
  const panier = usePanier(slug);
  const [d, setD] = useState({ nom: "", telephone: "", quartier: "" });
  const [e, setE] = useState<Record<string, string>>({});
  const [pos, setPos] = useState<Pos | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [souci, setSouci] = useState<Souci | null>(null);
  const [blocage, setBlocage] = useState(blocageInitial);
  const verrou = useRef(false);
  const { l, total, absents } = chiffrer(panier.lignes, plats);

  const recevoir = useCallback((m: Mesure) => setPos({ ...m, manuelle: false, confirme: false }), []);
  const { etat, demander, arreter } = usePosition(recevoir);
  const centre = VILLES[ville.trim().toLowerCase()] ?? [12.3714, -1.5197];

  // Le formulaire est gardé dans le téléphone, pour ne rien perdre si le réseau coupe.
  useEffect(() => { try { const x = JSON.parse(localStorage.getItem(MOI) ?? "null"); if (x) setD({ nom: x.nom ?? "", telephone: x.telephone ?? "", quartier: x.quartier ?? "" }); } catch {} }, []);
  const saisir = (x: Partial<typeof d>) => { const n = { ...d, ...x }; setD(n); try { localStorage.setItem(MOI, JSON.stringify(n)); } catch {} };

  const imprecise = !!pos && !pos.manuelle && (pos.precision ?? 0) > 50;
  const valide = zClient.safeParse(d);
  const pret = valide.success && !!pos && etat !== "recherche" && (!imprecise || pos.confirme) && !blocage && !absents.length && l.length > 0;

  async function envoyer() {
    if (verrou.current) return;
    if (!valide.success) { setE(erreurs(valide.error)); return; }
    if (!pret || !pos) return;
    verrou.current = true; setEnvoi(true); setSouci(null); setE({});
    let parti = false;
    try {
      const stop = new AbortController();
      const delai = setTimeout(() => stop.abort(), 25_000);
      const r = await fetch("/api/commandes", {
        method: "POST", headers: { "content-type": "application/json" }, signal: stop.signal,
        body: JSON.stringify({ slug, cle: panier.cle, ...d, lat: pos.lat, lng: pos.lng, precision: pos.precision, manuelle: pos.manuelle, lignes: panier.lignes.map(({ plat_id, quantite, note }) => ({ plat_id, quantite, note })) }),
      });
      clearTimeout(delai);
      const rep = await r.json();
      if (r.ok) { parti = true; panier.vider(); location.replace(`/suivi/${rep.jeton}?nouveau=1`); return; }
      if (rep.code === "PLAT_INDISPONIBLE" && rep.plats?.length) setSouci({ type: "plats", ids: rep.plats, noms: panier.lignes.filter((x) => rep.plats.includes(x.plat_id)).map((x) => x.nom) });
      else if (rep.code === "RESTAURANT_FERME") setBlocage(rep.erreur);
      else { if (rep.champs) setE(rep.champs); setSouci({ type: "autre", texte: rep.erreur }); }
    } catch { setSouci({ type: "reseau", texte: "Pas de réseau. Vos informations sont gardées, rien n’est perdu." }); }
    finally { if (!parti) { verrou.current = false; setEnvoi(false); } }
  }

  if (panier.pret && !l.length && !envoi) return <main className="vide"><img src="/img-monmenu/assiette.svg" alt="" /><h1>Votre commande est vide</h1><p className="mu">Choisissez un plat du jour pour commencer.</p><a className="btn" href={`/${slug}`}>Voir le menu</a></main>;

  const manquants = souci?.type === "plats" ? { ids: souci.ids, noms: souci.noms } : absents.length ? { ids: absents.map((x) => x.plat_id), noms: absents.map((x) => x.plat?.nom ?? x.nom) } : null;
  return (
    <form noValidate onSubmit={(x) => { x.preventDefault(); envoyer(); }}>
      <header className="retour"><a className="rond" href={`/${slug}/panier`} aria-label="Retour au panier"><ArrowLeft className="ic" /></a><h1>Où livrer ?</h1></header>
      <main className="etroit">
        {blocage && <div className="note mb-[18px]" role="alert"><Clock className="ic" /><span><b>Commandes fermées</b><br />{blocage}</span></div>}
        <Champ label="Nom complet" name="nom" autoComplete="name" placeholder="Prénom et nom" maxLength={80} value={d.nom} erreur={e.nom} onChange={(x) => saisir({ nom: x.target.value })} />
        <ChampTelephone value={d.telephone} erreur={e.telephone} onChange={(telephone) => saisir({ telephone })} />
        <Champ label="Quartier" name="quartier" autoComplete="address-level3" placeholder="Exemple : Karpala" maxLength={80} value={d.quartier} erreur={e.quartier} onChange={(x) => saisir({ quartier: x.target.value })} />
        <div className="champ" role="group" aria-label="Position exacte">
          <span className="lab">Position exacte</span>
          {etat === "refusee" && <div className="note ko" role="alert"><MapPin className="ic" /><span><b>Position non partagée</b><br />Déplacez la carte pour mettre le point sur votre porte, ou autorisez la position.</span></div>}
          {(pos || etat === "refusee") && <div className="carte">
            <Carte point={pos ?? { lat: centre[0], lng: centre[1] }} suivre={etat === "refusee"} precision={pos?.precision} deplacer={(p) => { arreter(); setPos({ ...p, precision: null, manuelle: true, confirme: true }); }} />
            <span className="bulle pointer-events-none z-[1000]" role="status">{!pos ? "Déplacez la carte" : pos.manuelle ? "Point placé à la main" : `Précision : ${pos.precision} mètre${pos.precision! > 1 ? "s" : ""}`}</span>
          </div>}
          {etat === "recherche" ? <button className="btn sec" type="button" disabled><LocateFixed className="ic" />Recherche de votre position…</button>
            : (etat === "repos" || etat === "refusee") && <button className="btn sec" type="button" onClick={demander}><LocateFixed className="ic" />{etat === "repos" ? "Partager ma position" : "Réessayer"}</button>}
          {!pos && etat !== "refusee" && <span className="pt mu">Le livreur viendra directement chez vous. Votre téléphone va demander votre accord. <a className="underline" href="/confidentialite">À quoi elle sert</a></span>}
          {pos && etat !== "refusee" && <span className="pt mu">Pas tout à fait là ? Déplacez le point sur la carte.</span>}
          {imprecise && etat !== "recherche" && <div className="note"><TriangleAlert className="ic" /><span><b>La position est approximative</b><br />Vérifiez que le point est bien sur votre porte.
            <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2.5 font-semibold"><input type="checkbox" className="h-[22px] w-[22px] flex-none accent-bissap" checked={pos.confirme} onChange={(x) => setPos({ ...pos, confirme: x.target.checked })} />Le point est au bon endroit</label></span></div>}
        </div>
        <div className="note"><Banknote className="ic" /><span><b>Paiement à la livraison</b><br />Préparez {francs(total)} pour les plats.</span></div>
        {manquants && <div className="note ko mt-3" role="alert"><TriangleAlert className="ic" /><span><b>{manquants.noms.join(", ")} : plus disponible</b><br />Retirez {manquants.noms.length > 1 ? "ces plats" : "ce plat"} pour envoyer le reste de la commande.<br />
          <button type="button" className="btn petit mt-2.5" onClick={() => { panier.retirer(manquants.ids); setSouci(null); }}>Retirer et continuer</button></span></div>}
        {souci && souci.type !== "plats" && <div className="note ko mt-3" role="alert"><TriangleAlert className="ic" /><span><b>{souci.type === "reseau" ? "La commande n’est pas partie" : "La commande n’a pas été acceptée"}</b><br />{souci.texte}</span></div>}
      </main>
      <div className="barre"><button className="btn plein" disabled={!pret || envoi}>{envoi ? "Envoi en cours…" : souci?.type === "reseau" ? "Renvoyer la commande" : pos?.manuelle && pret ? "Confirmer ce point et envoyer" : pret ? `Envoyer la commande, ${francs(total)}` : "Envoyer la commande"}</button></div>
    </form>
  );
}
