import { z } from "zod";

/** 8 chiffres saisis après +226, espaces tolérés. Rend « +226XXXXXXXX ». */
export const zTelephone = z.string().transform((s) => s.replace(/[\s.\-]/g, "").replace(/^(\+|00)226(?=\d{8}$)/, ""))
  .superRefine((s, c) => {
    if (/\D/.test(s)) c.addIssue({ code: "custom", message: "Écrivez seulement des chiffres." });
    else if (s.length < 8) c.addIssue({ code: "custom", message: "Il manque des chiffres. Un numéro du Burkina en compte 8." });
    else if (s.length > 8) c.addIssue({ code: "custom", message: "Il y a trop de chiffres. Un numéro du Burkina en compte 8." });
  }).transform((s) => "+226" + s);

const texte = (min: number, max: number, vide: string) =>
  z.string().trim().min(min, vide).max(max, `${max} caractères au maximum.`);

export const zMotDePasse = z.string().min(8, "8 caractères au minimum.").max(72, "72 caractères au maximum.");
export const zNomRestaurant = texte(2, 60, "Écrivez le nom du restaurant.");
export const zQuartier = texte(2, 80, "Écrivez le quartier.");

export const zInscription = z.object({ nom: zNomRestaurant, telephone: zTelephone, motdepasse: zMotDePasse });
export const zConnexion = z.object({ telephone: zTelephone, motdepasse: z.string().min(1, "Écrivez votre mot de passe.") });
export const zLieu = z.object({ ville: texte(2, 60, "Écrivez la ville."), quartier: zQuartier, logo_url: z.string().url().nullable() });

export const zPlat = z.object({
  id: z.string().uuid().nullable(),
  nom: texte(2, 80, "Écrivez le nom du plat."),
  prix: z.string().transform((s) => s.replace(/\s/g, "")).pipe(z.string().regex(/^\d+$/, "Écrivez le prix en chiffres."))
    .transform(Number).pipe(z.number().max(1_000_000, "1 000 000 F au maximum.")),
  categorie: z.enum(["plat", "accompagnement", "boisson"]),
  description: z.string().trim().max(300, "300 caractères au maximum."),
  photo_url: z.string().url().nullable(),
  au_menu: z.boolean(),
});

const zHeure = z.string().regex(/^\d\d:\d\d/, "Choisissez une heure.");
export const zReglages = z.object({
  nom: zNomRestaurant, telephone: zTelephone, quartier: zQuartier, ville: texte(2, 60, "Écrivez la ville."),
  ouverture: zHeure, fermeture: zHeure, prend_commandes: z.boolean(), vitrine: z.boolean(), logo_url: z.string().url().nullable(),
});

export const zClient = z.object({
  nom: texte(2, 80, "Écrivez votre nom complet."),
  telephone: zTelephone,
  quartier: zQuartier,
});
export const zCommande = zClient.extend({
  slug: z.string().regex(/^[a-z0-9]{3,40}$/),
  cle: z.string().uuid(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  precision: z.number().int().min(0).max(1_000_000).nullable(),
  manuelle: z.boolean(),
  lignes: z.array(z.object({
    plat_id: z.string().uuid(), quantite: z.number().int().min(1).max(50), note: z.string().trim().max(200),
  })).min(1).max(50),
});

export const zTransaction = z.string().transform((s) => s.replace(/\s/g, "").toUpperCase())
  .pipe(z.string().min(6, "L’ID est trop court. Recopiez-le en entier.").max(40, "L’ID est trop long.")
    .regex(/^[A-Z0-9._\-/]+$/, "L’ID contient seulement des lettres, des chiffres et des points."));
export const zMotif = texte(2, 200, "Indiquez un motif.");

const entier = (min: number, max: number, m: string) =>
  z.string().transform((s) => s.replace(/\s/g, "")).pipe(z.string().regex(/^\d+$/, m)).transform(Number)
    .pipe(z.number().min(min, m).max(max, m));
export const zParametres = z.object({
  prix_mensuel: entier(1, 10_000_000, "Écrivez un prix en chiffres."),
  prix_annuel: entier(1, 10_000_000, "Écrivez un prix en chiffres."),
  jours_essai: entier(0, 365, "Écrivez un nombre de jours, de 0 à 365."),
  numero_orange: z.string().transform((s) => s.replace(/\s/g, "")).pipe(z.string().regex(/^\d{8}$/, "Le numéro compte 8 chiffres.")),
});

/** Première erreur de chaque champ. */
export function erreurs(e: z.ZodError): Record<string, string> {
  const o: Record<string, string> = {};
  for (const i of e.issues) o[String(i.path[0] ?? "")] ??= i.message;
  return o;
}

export const slugDepuis = (nom: string) => {
  const s = nom.replace(/œ/gi, "oe").replace(/æ/gi, "ae").normalize("NFD").replace(/[^\x00-\x7f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 36);
  return s.length >= 3 ? s : (s + "resto").slice(0, 36);
};
