import { Check, LogIn } from "lucide-react";
import { ApercuCommande, ApercuLien, ApercuMenu, Assiettes, PlanQuartier, PlatEpuise, Scene, Semaine } from "@/components/accueil";
import { EnTete, libelleEssai, Pied } from "@/components/site";
import { GrillePlats } from "@/components/vitrine";
import { clientService } from "@/lib/supabase/admin";
import { francs, siteCourt } from "@/lib/format";
import { vitrine } from "@/lib/menu";
import type { Parametres } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "MonMenu, votre menu du jour tient dans un lien" } };

const ETAPES = [
  { t: "Cochez les plats du jour", d: "Vous enregistrez vos plats une seule fois. Le matin, vous cochez ceux que vous servez, ou vous reprenez le menu d’hier.", V: ApercuMenu },
  { t: "Envoyez votre lien", d: "Par WhatsApp, dans votre statut, ou avec un code QR posé sur les tables. Le lien ne change jamais.", V: ApercuLien },
  { t: "Préparez et livrez", d: "La commande arrive toute seule, avec le nom, le numéro et la position du client.", V: ApercuCommande },
];
const INCLUS = ["Votre menu du jour, à changer quand vous voulez", "Votre lien, votre code QR et l’affiche à imprimer", "Les commandes avec la position du client", "Le suivi de votre chiffre d’affaires"];

export default async function Accueil() {
  // Si la lecture des plats échoue, l'accueil s'affiche quand même.
  const [{ data }, plats] = await Promise.all([clientService().from("parametres").select("*").maybeSingle(), vitrine().catch(() => [])]);
  const p = data as Parametres | null;
  const essai = p?.jours_essai ?? 0;
  const mois = p ? Math.round((p.prix_mensuel * 12 - p.prix_annuel) / p.prix_mensuel) : 0;
  const jours = `${essai} jour${essai > 1 ? "s" : ""}`;
  const essayer = libelleEssai(essai);
  const questions = [
    ["Mes clients doivent-ils installer une application ?", "Non. Le lien s’ouvre dans le navigateur de leur téléphone, et ils commandent sans créer de compte."],
    ["Comment mes clients me paient-ils ?", "À la livraison, directement à vous. MonMenu ne touche pas à cet argent et ne prend aucune commission."],
    ["Et si un client ne veut pas partager sa position ?", "Il place lui-même le point sur la carte, devant sa porte. Vous recevez toujours un endroit précis."],
    ["Je n’ai pas de photos de mes plats. C’est possible ?", "Oui. La photo est facultative, et vous pouvez l’ajouter plus tard."],
    ...(essai ? [["Que se passe-t-il après l’essai ?", "Vous choisissez une formule et vous payez par Orange Money. Sans abonnement, vos clients ne voient plus votre menu."]] : []),
  ];
  return (
    <>
      <div className="hero">
        <EnTete essai={essai} tarifs={!!p} />
        <section className="in">
          <div className="mots">
            <h1>Votre menu du jour tient dans un lien.</h1>
            <p>Vos clients commandent depuis leur téléphone.</p>
            <div className="flex flex-wrap gap-3"><a className="btn mangue" href="/plats-du-jour">Plats du jour</a><a className="btn clair" href="/connexion"><LogIn className="ic size-4.5" />Se connecter</a></div>          </div>
          <Scene />
        </section>
        <div className="pagne" aria-hidden="true" />
      </div>
      <main>
        <section className="bg-fond" id="plats"><div className="sect">
          <div className="tete-sect"><div><h2>Au menu aujourd’hui</h2><p className="mu">{plats.length ? "Les plats du jour des restaurants MonMenu. Touchez un plat pour commander." : "Les plats s’affichent ici dès qu’un restaurant publie son menu du jour."}</p></div>
            {!!plats.length && <a className="btn sec" href="/plats-du-jour">Voir tous les plats</a>}</div>
          {plats.length ? <GrillePlats plats={plats.slice(0, 8)} />
            : <div className="attend"><img src="/img-monmenu/assiette.svg" alt="" width={120} height={120} loading="lazy" /><div><h3>Pas encore de menu aujourd’hui</h3><p>Vous avez un restaurant&nbsp;? Vos plats peuvent être les premiers.</p></div><a className="btn" href="/inscription">Publier mon menu</a></div>}
        </div></section>

        <section className="sect"><h2>Fini les photos envoyées une par une</h2>
          <div className="g2">
            <div className="echange bg-fond"><h3>Avant</h3>
              <div className="conv"><div className="moi">Bonjour, vous avez quoi aujourd’hui&nbsp;?</div>
                <div className="photos"><span><img src="/img-monmenu/plats/riz-gras.svg" alt="" width={150} height={96} loading="lazy" />Riz gras {francs(2000)}</span><span><img src="/img-monmenu/plats/poulet-braise.svg" alt="" width={150} height={96} loading="lazy" />Poulet {francs(3500)}</span></div>
                <div className="moi">Et l’attiéké c’est combien&nbsp;?</div><div>Je cherche la photo, un instant</div><div>Vous êtes où pour la livraison&nbsp;?</div></div></div>
            <div className="echange bg-bissap-clair"><h3>Avec MonMenu</h3>
              <div className="conv"><div className="moi">Bonjour, vous avez quoi aujourd’hui&nbsp;?</div><div>Bonjour, tout est ici&nbsp;:<br /><b className="text-bissap wrap-anywhere">{siteCourt()}/petitparis</b><br />Vous avez les photos et les prix.</div><div className="moi">Merci, c’est commandé&nbsp;!</div></div>
              <div className="note ok"><Check className="ic" /><span><b>Nouvelle commande</b><br />2 riz gras, 1 bissap, livraison à Karpala<br />{francs(4500)} à encaisser, position reçue</span></div></div>
          </div>
        </section>

        <section className="bg-fond" id="etapes"><div className="sect"><h2>Comment ça marche</h2>
          <ol className="pas">{ETAPES.map(({ t, d, V }, i) => <li key={t}><V /><div className="flex gap-3.5"><span className="no" aria-hidden="true">{i + 1}</span><div><h3>{t}</h3><p className="mu mt-1.5">{d}</p></div></div></li>)}</ol>
        </div></section>

        <section className="sect"><h2>Ce qui change dans votre journée</h2>
          <div className="mosaique">
            <div className="large bg-feuille-clair p-0!"><PlanQuartier /><div className="p-6"><h3>La position arrive avec la commande</h3><p>Plus besoin d’appeler pour demander le chemin. Le livreur va directement à la bonne porte.</p></div></div>
            <div className="bg-bissap-fonce text-white"><div className="chiffres" aria-hidden="true">{[..."4719"].map((c) => <span key={c}>{c}</span>)}</div><h3>Un code sur chaque colis</h3><p>Le client reconnaît sa commande à ses 4 chiffres avant de payer.</p></div>
            <div className="bg-mangue-clair"><PlatEpuise /><h3>Un plat est fini ? Une touche suffit</h3><p>Vos clients le voient épuisé et ne peuvent plus le commander.</p></div>
            <div className="large bg-fond"><Semaine /><h3>Votre chiffre d’affaires, chaque jour</h3><p>Courbes, camemberts et plats les plus vendus.</p></div>
          </div>
        </section>

        {p && <section className="bg-bissap-clair" id="tarifs"><div className="sect tarifs">
          <div><h2>Un prix fixe, aucune commission</h2>
            <ul className="inclus">{INCLUS.map((x) => <li key={x}><Check className="ic" />{x}</li>)}</ul></div>
          <div><div className="formules">
            <div className="bloc"><h3>Mensuel</h3><p className="prix text-[2.25rem]!">{francs(p.prix_mensuel)}</p><p className="mu">par mois</p><a className="btn sec plein mt-4.5" href="/inscription">{essai ? "Commencer l’essai" : "Créer mon restaurant"}</a></div>
            <div className="bloc border-mangue! bg-mangue-clair!"><h3>Annuel</h3><p className="prix text-[2.25rem]!">{francs(p.prix_annuel)}</p><p>par an{mois > 0 && `, soit ${mois} mois offerts`}</p><a className="btn plein mt-4.5" href="/inscription">{essai ? "Commencer l’essai" : "Créer mon restaurant"}</a></div>
          </div>
            <p className="mu">{essai > 0 && `Essai de ${jours} sans payer. Ensuite, paiement`}{essai === 0 && "Paiement"} par Orange Money.</p></div>
        </div></section>}

        <section className="sect questions" id="questions"><h2>Vos questions</h2>
          <div>{questions.map(([q, r]) => <details key={q}><summary>{q.replace(/ \?/g, "\u00a0?")}</summary><p className="mu">{r}</p></details>)}</div>
        </section>

        <section className="final"><div className="in"><div><h2>Publiez votre premier menu aujourd’hui</h2><a className="btn bg-encre!" href="/inscription">{essayer}</a></div><Assiettes /></div></section>
      </main>
      <Pied tarifs={!!p} />
    </>
  );
}
