import { Menu, X } from "lucide-react";

/* En-tête et pied de page communs à l'accueil et à la page des plats du jour. */

/** Libellé du bouton d'inscription. La durée de l'essai vient des réglages de l'administrateur. */
export const libelleEssai = (jours: number) => (jours > 0 ? `Essayer gratuitement ${jours} jour${jours > 1 ? "s" : ""}` : "Créer mon restaurant");

const Liens = ({ tarifs }: { tarifs: boolean }) => <><a href="/#etapes">Comment ça marche</a>{tarifs && <a href="/#tarifs">Tarifs</a>}<a href="/#questions">Questions</a><a className="phare" href="/plats-du-jour">Plats du jour</a></>;

/** À placer dans .hero : il prend la couleur de la bannière. Sous 1024 px, les liens passent dans un menu qui s'ouvre sans JavaScript, et le bouton d'essai perd son icône, la même que celle du menu. */
export const EnTete = ({ essai, tarifs = true }: { essai: number; tarifs?: boolean }) => (
  <header className="nav">
    <a className="logo" href="/"><picture><source media="(max-width:319px)" srcSet="/img-monmenu/monmenu-symbole-blanc.svg" /><img src="/img-monmenu/monmenu-logo-blanc.svg" alt="MonMenu, accueil" /></picture></a>
    <nav className="liens" aria-label="Navigation"><Liens tarifs={tarifs} /></nav>
    <a className="btn mangue petit essai" href="/inscription"><Menu className="ic hidden size-4.5 ord:block" strokeWidth={3} /><span>{essai > 0 ? <>Essayer <span className="hidden tab:inline">gratuitement </span>{essai} jour{essai > 1 && "s"}</> : libelleEssai(essai)}</span></a>
    <details className="menu-tel"><summary aria-label="Menu"><Menu className="ic" /><X className="ic" /></summary>
      <nav aria-label="Navigation"><Liens tarifs={tarifs} /></nav></details>
  </header>
);

export const Pied = ({ tarifs = true }: { tarifs?: boolean }) => (
  <>
    <div className="pagne" aria-hidden="true" />
    <footer className="pied"><div className="in"><div><img src="/img-monmenu/monmenu-logo-blanc.svg" alt="MonMenu" className="mb-3 h-[36px]" /><p>Le menu en ligne des restaurants du Burkina Faso</p></div>
      <nav aria-label="Pied de page"><Liens tarifs={tarifs} /><a href="/connexion">Se connecter</a><a href="/confidentialite">Confidentialité</a></nav></div></footer>
  </>
);
