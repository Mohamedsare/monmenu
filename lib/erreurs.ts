const MESSAGES: Record<string, string> = {
  RESTAURANT_INDISPONIBLE: "Ce restaurant ne prend pas de commandes pour le moment.",
  RESTAURANT_FERME: "Le restaurant est fermé pour le moment.",
  PLAT_INDISPONIBLE: "Un plat de votre commande n’est plus disponible.",
  PANIER_VIDE: "Votre commande est vide.",
  CHAMP_MANQUANT: "Il manque une information. Vérifiez le formulaire.",
  TROP_DE_COMMANDES: "Vous avez déjà envoyé plusieurs commandes. Attendez quelques minutes.",
  ETAT_DEJA_CHANGE: "Cette commande a déjà changé d’état. La liste est à jour.",
  MOTIF_REQUIS: "Indiquez un motif.",
  COMMANDE_INTROUVABLE: "Cette commande est introuvable ou déjà annulée.",
  ABONNEMENT_REQUIS: "Votre accès est terminé. Choisissez une formule pour continuer.",
  PAIEMENT_DEJA_TRAITE: "Ce paiement a déjà été traité.",
  LIEN_RESERVE: "Ce nom ne peut pas servir de lien. Choisissez un autre nom.",
  INTERDIT: "Vous n’avez pas accès à cette action.",
  NON_CONNECTE: "Votre session est terminée. Reconnectez-vous.",
  FORMULE_INVALIDE: "Choisissez une formule.",
};
export const codeErreur = (e: { message?: string } | null | undefined) =>
  Object.keys(MESSAGES).find((k) => e?.message?.includes(k));
export function messageErreur(e: { message?: string; code?: string } | null | undefined) {
  const c = codeErreur(e);
  if (c) return MESSAGES[c];
  if (e?.code === "42501") return MESSAGES.ABONNEMENT_REQUIS;
  return "Un problème est survenu. Réessayez dans un instant.";
}
export const message = (code: string) => MESSAGES[code] ?? MESSAGES.INTERDIT;
export const HORS_LIGNE = "Pas de réseau. Vérifiez votre connexion, puis réessayez.";
