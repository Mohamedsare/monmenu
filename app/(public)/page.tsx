import { ChartColumn, Check, ListChecks, MapPin, PackageCheck, type LucideIcon } from "lucide-react";
import { clientService } from "@/lib/supabase/admin";
import { francs, siteCourt } from "@/lib/format";
import type { Parametres } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "MonMenu, votre menu du jour tient dans un lien" } };

const APERCU = [["riz-gras", "Riz gras au poulet", 2000], ["poulet-braise", "Poulet braisé", 3500], ["attieke-poisson", "Attiéké poisson", 2500], ["to-gombo", "Tô sauce gombo", 1000]] as const;
const ATOUTS: [LucideIcon, string, string][] = [
  [ListChecks, "Le menu du jour en quelques touches", "Vous avez 100 plats ? Cochez seulement ceux du jour."],
  [MapPin, "La position arrive avec la commande", "Plus besoin d’appeler pour demander le chemin."],
  [PackageCheck, "Un code sur chaque colis", "Le client reconnaît sa commande à ses 4 chiffres."],
  [ChartColumn, "Votre chiffre d’affaires, chaque jour", "Courbes, camemberts et plats les plus vendus."],
];

export default async function Accueil() {
  const { data } = await clientService().from("parametres").select("*").maybeSingle();
  const p = data as Parametres | null;
  const essai = p?.jours_essai ?? 0;
  const mois = p ? Math.round((p.prix_mensuel * 12 - p.prix_annuel) / p.prix_mensuel) : 0;
  return (
    <>
      <header className="nav"><img src="/img-monmenu/monmenu-logo.svg" alt="MonMenu" /><a className="btn ligne petit" href="/connexion">Se connecter</a></header>
      <main>
        <section className="hero"><div>
          <div className="pb-7">
            <h1>Votre menu du jour tient dans un lien.</h1>
            <p>Vos clients l’ouvrent sur leur téléphone, choisissent et commandent. Vous recevez la commande avec leur position exacte.</p>
            <a className="btn mangue" href="/inscription">{essai ? `Essayer ${essai} jour${essai > 1 ? "s" : ""} gratuitement` : "Créer mon restaurant"}</a>
          </div>
          <div className="tel" aria-hidden="true">
            <div className="enseigne px-[14px]! py-[18px]!"><b className="font-titre text-[1.125rem] font-bold">Petit Paris</b><br /><span className="pt">Menu du mercredi</span></div>
            <ul className="plats m-0! block! px-[14px]! text-encre">
              {APERCU.map(([img, nom, prix]) => <li className="lg" key={img}><img src={`/img-monmenu/plats/${img}.svg`} alt="" width={60} height={60} /><div className="m"><b>{nom}</b><br /><span className="num">{francs(prix)}</span></div></li>)}
            </ul>
          </div>
        </div></section>

        <section className="sect pt-[110px]!"><h2>Fini les photos envoyées une par une</h2>
          <div className="g2">
            <div className="rounded-grand bg-fond p-5"><h3 className="mb-[14px]">Avant</h3>
              <div className="conv"><div className="moi">Bonjour, vous avez quoi aujourd’hui ?</div><div>Bonjour, je vous envoie les photos</div><div>Photo 1, riz gras {francs(2000)}</div><div>Photo 2, poulet {francs(3500)}</div><div className="moi">Et l’alloco c’est combien ?</div><div>Vous êtes où pour la livraison ?</div></div></div>
            <div className="rounded-grand bg-bissap-clair p-5"><h3 className="mb-[14px]">Avec MonMenu</h3>
              <div className="conv"><div className="moi">Bonjour, vous avez quoi aujourd’hui ?</div><div>Bonjour, tout est ici :<br /><b className="text-bissap wrap-anywhere">{siteCourt()}/petitparis</b></div></div>
              <div className="note ok mt-4"><Check className="ic" /><span><b>Nouvelle commande</b><br />2 riz gras, 1 bissap, livraison à Karpala</span></div></div>
          </div>
        </section>

        <section className="bg-fond"><div className="sect"><h2>Ce qui change dans votre journée</h2><div className="g2">
          {ATOUTS.map(([I, t, d]) => <div key={t} className="flex gap-[14px] py-1.5"><span className="rond cursor-default!"><I className="ic" /></span><div><h3>{t}</h3><p className="mu">{d}</p></div></div>)}
        </div></div></section>

        {p && <section className="sect" id="tarifs"><h2>Un prix fixe, aucune commission</h2>
          <div className="formules">
            <div className="bloc"><h3>Mensuel</h3><p className="prix text-[2.25rem]!">{francs(p.prix_mensuel)}</p><p className="mu">par mois</p><a className="btn sec plein mt-[18px]" href="/inscription">Commencer l’essai</a></div>
            <div className="bloc border-mangue! bg-mangue-clair!"><h3>Annuel</h3><p className="prix text-[2.25rem]!">{francs(p.prix_annuel)}</p><p>par an{mois > 0 && `, soit ${mois} mois offerts`}</p><a className="btn plein mt-[18px]" href="/inscription">Commencer l’essai</a></div>
          </div>
          <p className="mu">{essai > 0 && `Essai de ${essai} jour${essai > 1 ? "s" : ""} sans payer. Ensuite, paiement`}{essai === 0 && "Paiement"} par Orange Money.</p>
        </section>}
      </main>
      <footer className="bg-encre text-white"><div className="sect py-8!"><img src="/img-monmenu/monmenu-logo-blanc.svg" alt="MonMenu" className="mb-3 h-9" /><p>Le menu en ligne des restaurants du Burkina Faso</p><a className="inline-flex min-h-11 items-center underline underline-offset-3" href="/confidentialite">Confidentialité</a></div></footer>
    </>
  );
}
