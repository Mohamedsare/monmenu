import type { ReactNode } from "react";
export const metadata = { title: "Confidentialité" };
const P = ({ t, children }: { t: string; children: ReactNode }) => <section className="mb-7"><h2 className="mb-2">{t}</h2>{children}</section>;
export default function Page() {
  return (
    <>
      <header className="nav"><a href="/"><img src="/img-monmenu/monmenu-logo.svg" alt="MonMenu, accueil" /></a></header>
      <main className="etroit pb-16!">
        <h1 className="mb-6">Confidentialité</h1>
        <P t="Quand vous commandez"><p>Le restaurant reçoit votre nom, votre numéro WhatsApp, votre quartier et votre position. Ces informations servent à préparer et à livrer votre commande, à rien d’autre. Elles ne sont ni vendues ni utilisées pour de la publicité.</p></P>
        <P t="Votre position"><p>Elle est demandée seulement quand vous appuyez sur « Partager ma position ». Vous pouvez refuser et placer vous-même le point sur la carte. Seul le restaurant qui livre votre commande la voit. L’administrateur de MonMenu n’y a pas accès.</p></P>
        <P t="Combien de temps"><p>90 jours après la commande, votre nom, votre numéro et votre position sont effacés. Le quartier, les plats et les montants sont gardés pour les comptes du restaurant.</p></P>
        <P t="Pour les restaurants"><p>MonMenu garde le nom, le numéro WhatsApp, l’adresse, les plats, les commandes et les identifiants de paiement Orange Money du restaurant. MonMenu ne demande jamais le code secret Orange Money.</p></P>
        <P t="Dans votre navigateur"><p>Votre commande en cours est gardée dans votre téléphone jusqu’à son envoi. L’espace des restaurants utilise un cookie de connexion. Il n’y a aucun cookie publicitaire.</p></P>
        <P t="Carte"><p>Pour afficher la carte, votre navigateur charge des images chez un fournisseur de cartes. Celui-ci voit la zone affichée, mais ni votre nom ni votre commande.</p></P>
        <P t="Vos droits"><p>Vous pouvez demander à voir, corriger ou effacer vos informations en écrivant au restaurant qui a reçu votre commande. Vous pouvez aussi saisir la Commission de l’informatique et des libertés (CIL) du Burkina Faso.</p></P>
      </main>
    </>
  );
}
