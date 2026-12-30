/**
 * Supabase demande un fournisseur de SMS pour la connexion par téléphone (vérifié en décembre 2026).
 * On utilise donc un e-mail technique, invisible, construit avec le numéro (cahier des charges, 9.3).
 * Le domaine « .invalid » est réservé : aucun message ne peut partir vers cette adresse.
 */
export const emailTechnique = (telephone: string) => `${telephone.replace(/\D/g, "")}@telephone.invalid`;
