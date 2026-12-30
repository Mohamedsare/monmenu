import { BellRing, MapPin, Plus } from "lucide-react";
import { francs, siteCourt } from "@/lib/format";

/* Aperçus de la page d'accueil. Une même commande (4719) est suivie du début à la fin. Tout est décoratif : aria-hidden, rien de cliquable. */

const PLATS = [["riz-gras", "Riz gras au poulet", 2000], ["poulet-braise", "Poulet braisé", 3500], ["attieke-poisson", "Attiéké poisson", 2500], ["to-gombo", "Tô sauce gombo", 1000]] as const;
const TOTAL = 4500;
const image = (nom: string) => `/img-monmenu/plats/${nom}.svg`;

/** Bannière : le menu vu par le client, et la commande qui arrive chez le restaurateur. */
export const Scene = () => (
  <div className="scene" aria-hidden="true">
    <div className="tel">
      <div className="enseigne"><div className="haut"><span className="logo-r">PP</span><div><b className="text-[1.1875rem]">Petit Paris</b><br /><span className="pt">Menu du mercredi</span></div></div></div>
      <div className="px-3.5 text-encre">
        {PLATS.map(([img, nom, prix], i) => <div className="lg" key={img}><img src={image(img)} alt="" width={60} height={60} /><div className="m"><b>{nom}</b><br /><span className="num">{francs(prix)}</span></div><span className={i ? "ajout" : "ajout on"}>{i ? <Plus className="ic" /> : 2}</span></div>)}
      </div>
    </div>
    <div className="flot un"><span className="rond bg-mangue! text-encre!"><BellRing className="ic" /></span><div><b>Nouvelle commande</b><br />2 riz gras, 1 bissap<br /><span className="prix">{francs(TOTAL)}</span></div></div>
    <div className="flot deux"><span className="rond bg-feuille-clair! text-feuille-fonce!"><MapPin className="ic" /></span><div><b>Livraison à Karpala</b><br /><span className="mu pt">Position reçue</span></div></div>
  </div>
);

/** Étape 1 : les plats du jour à cocher. */
export const ApercuMenu = () => (
  <div className="apercu bg-mangue-clair" aria-hidden="true"><div className="feuillet">
    {PLATS.map(([img, nom, prix], i) => <div className="lg" key={img}><img src={image(img)} alt="" width={44} height={44} loading="lazy" /><div className="m"><b>{nom}</b><br /><span className="mu num pt">{francs(prix)}</span></div><span className={i === 1 ? "bascule" : "bascule on"} /></div>)}
  </div></div>
);

/** Étape 2 : le lien tel qu'il s'affiche dans une conversation. */
export const ApercuLien = () => (
  <div className="apercu bg-feuille-clair" aria-hidden="true"><div className="bulle-lien">
    <img src={image("attieke-poisson")} alt="" width={280} height={130} loading="lazy" />
    <div className="p-3"><b>Petit Paris, menu du jour</b><p className="mu pt">Au menu : Riz gras au poulet, Attiéké poisson, Tô sauce gombo.</p></div>
    <p className="px-3 pb-3">Bonjour, voici notre menu du jour : <b className="text-feuille-fonce wrap-anywhere">{siteCourt()}/petitparis</b></p>
  </div></div>
);

/** Étape 3 : la commande chez le restaurateur. */
export const ApercuCommande = () => (
  <div className="apercu bg-bissap-clair" aria-hidden="true"><div className="feuillet py-4!">
    <div className="rang mb-2.5"><span className="code">4719</span><span className="st att">En attente</span></div>
    <b>2 Riz gras au poulet, 1 Bissap</b>
    <div className="rang mu mt-2"><span>Awa Ouédraogo, Karpala</span><span className="prix text-encre">{francs(TOTAL)}</span></div>
    <div className="mt-4 flex gap-2"><span className="btn petit flex-1">Préparer</span><span className="btn danger petit">Refuser</span></div>
  </div></div>
);

/** Un quartier dessiné, avec le trajet jusqu'à la porte du client. */
export const PlanQuartier = () => (
  <svg className="plan" viewBox="0 0 640 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="640" height="260" fill="#CFE9DB" />
    <g fill="#E2F4EB"><rect x="24" y="-30" width="126" height="92" rx="10" /><rect x="178" y="-30" width="150" height="92" rx="10" /><rect x="356" y="-30" width="96" height="92" rx="10" /><rect x="480" y="-30" width="190" height="92" rx="10" /><rect x="-40" y="90" width="190" height="78" rx="10" /><rect x="178" y="90" width="150" height="78" rx="10" /><rect x="480" y="90" width="190" height="78" rx="10" /><rect x="24" y="196" width="126" height="100" rx="10" /><rect x="178" y="196" width="274" height="100" rx="10" /><rect x="480" y="196" width="190" height="100" rx="10" /></g>
    <rect x="356" y="90" width="96" height="78" rx="10" fill="#A9D8BF" />
    <path d="M76 182H342V76H466V120" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M76 182H342V76H466V120" fill="none" stroke="#B0175A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 11" />
    <circle cx="76" cy="182" r="15" fill="#FFB51F" stroke="#fff" strokeWidth="4" />
    <g transform="translate(442 68) scale(1.2)"><path d="M20 2C10.6 2 3 9.5 3 18.8 3 31 20 45 20 45s17-14 17-26.2C37 9.5 29.4 2 20 2Z" fill="#B0175A" stroke="#fff" strokeWidth="3" /><circle cx="20" cy="19" r="6" fill="#fff" /></g>
  </svg>
);

export const PlatEpuise = () => (
  <div className="feuillet" aria-hidden="true">
    <div className="lg opacity-60"><img src={image("poulet-braise")} alt="" width={60} height={60} loading="lazy" /><div className="m"><b>Poulet braisé</b><br /><span className="num">{francs(3500)}</span></div><span className="st ann">Épuisé</span></div>
    <div className="lg"><img src={image("to-gombo")} alt="" width={60} height={60} loading="lazy" /><div className="m"><b>Tô sauce gombo</b><br /><span className="num">{francs(1000)}</span></div><span className="ajout"><Plus className="ic" /></span></div>
  </div>
);

// Hauteur des barres en %. 84 au plus : le reste est pris par le nom du jour.
const JOURS = [["Lun", 38], ["Mar", 48], ["Mer", 43], ["Jeu", 58], ["Ven", 71], ["Sam", 84], ["Dim", 53]] as const;
export const Semaine = () => (
  <div className="semaine" aria-hidden="true">{JOURS.map(([j, h]) => <div key={j} className={j === "Sam" ? "haut" : ""}><i style={{ height: `${h}%` }} /><span>{j}</span></div>)}</div>
);

export const Assiettes = () => (
  <div className="assiettes" aria-hidden="true">{PLATS.map(([img]) => <span key={img}><img src={image(img)} alt="" width={200} height={200} loading="lazy" /></span>)}</div>
);
