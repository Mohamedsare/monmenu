export type Categorie = "plat" | "accompagnement" | "boisson";
export type Statut = "attente" | "preparation" | "expediee" | "annulee";
export type Formule = "essai" | "mensuel" | "annuel";
export type StatutPaiement = "attente" | "valide" | "refuse";

export type Restaurant = {
  id: string; proprietaire_id: string; nom: string; slug: string; telephone: string; ville: string; quartier: string;
  logo_url: string | null; ouverture: string; fermeture: string; prend_commandes: boolean; vitrine: boolean; suspendu: boolean;
  formule: Formule; acces_jusqu_au: string; created_at: string;
};
export type Plat = {
  id: string; nom: string; description: string; prix: number; categorie: Categorie; photo_url: string | null; archive: boolean;
};
export type PlatDuJour = Omit<Plat, "archive"> & { epuise: boolean };
export type Ligne = { id: number; nom: string; categorie: Categorie; prix: number; quantite: number; note: string };
export type Commande = {
  id: string; code: string; client_nom: string | null; client_telephone: string | null; client_quartier: string;
  latitude: number | null; longitude: number | null; precision_m: number | null; position_manuelle: boolean;
  total: number; statut: Statut; motif_annulation: string | null; created_at: string; commande_lignes: Ligne[];
};
export type Paiement = {
  id: string; restaurant_id: string; formule: Formule; montant: number; transaction_id: string; statut: StatutPaiement;
  motif_refus: string | null; created_at: string; traite_le: string | null;
};
export type Parametres = { prix_mensuel: number; prix_annuel: number; jours_essai: number; numero_orange: string };

/** Réponse de toutes les actions serveur. */
export type Resultat<T = undefined> = { ok: true; donnees?: T } | { ok: false; erreur: string; champs?: Record<string, string> };
