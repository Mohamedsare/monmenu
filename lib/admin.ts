import { dateCourte, dateLongue } from "./format";
import type { Restaurant } from "./types";

export type EtatResto = "actif" | "essai" | "expire" | "suspendu";
export const ETATS: Record<EtatResto, { nom: string; classe: string }> = { actif: { nom: "Actif", classe: "exp" }, essai: { nom: "Essai", classe: "att" }, expire: { nom: "Expiré", classe: "ko" }, suspendu: { nom: "Suspendu", classe: "ann" } };
export const etatResto = (r: Pick<Restaurant, "suspendu" | "acces_jusqu_au" | "formule">): EtatResto =>
  r.suspendu ? "suspendu" : +new Date(r.acces_jusqu_au) <= Date.now() ? "expire" : r.formule === "essai" ? "essai" : "actif";
/** L'année seulement si ce n'est pas l'année en cours. */
export const dateFin = (d: string) => (new Date(d).getUTCFullYear() === new Date().getUTCFullYear() ? dateCourte(d) : dateLongue(d));
