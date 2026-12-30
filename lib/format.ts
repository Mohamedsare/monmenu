import type { Categorie, Formule, Statut } from "./types";

const FIN = "\u202f", INS = "\u00a0";
const TZ = "Africa/Ouagadougou";

export const nombre = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, FIN);
export const francs = (n: number) => nombre(n) + INS + "F";
export const court = (n: number) =>
  n >= 1_000_000 ? (n / 1_000_000).toFixed(1).replace(".0", "").replace(".", ",") + "M"
  : n >= 1000 ? (n / 1000).toFixed(1).replace(".0", "").replace(".", ",") + "k" : String(n);

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...o });
const premier = (s: string) => s.replace(/(^|\s)1 (?=\p{L})/u, "$11er ");
export const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const dateLongue = (d: string | Date) => premier(f({ day: "numeric", month: "long", year: "numeric" }).format(new Date(d)));
export const dateCourte = (d: string | Date) => premier(f({ day: "numeric", month: "long" }).format(new Date(d)));
export const dateJour = (d: string | Date) => premier(f({ weekday: "long", day: "numeric", month: "long" }).format(new Date(d)));
export const jourCourt = (d: string | Date) => majuscule(f({ weekday: "short" }).format(new Date(d)).replace(".", ""));
export const moisCourt = (d: string | Date) => majuscule(f({ month: "short" }).format(new Date(d)).replace(".", ""));
export const moisLong = (d: string | Date) => f({ month: "long" }).format(new Date(d));
export const heure = (d: string | Date) => {
  const p = f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(d));
  const v = (t: string) => p.find((x) => x.type === t)!.value;
  return `${+v("hour")}${INS}h${INS}${v("minute")}`;
};
/** « 10:00:00 » devient « 10 h », « 18:30:00 » devient « 18 h 30 ». */
export const heureTexte = (t: string) => {
  const [h, m] = t.split(":");
  return `${+h}${INS}h${m === "00" ? "" : INS + m}`;
};
export const ilYA = (d: string | Date, maintenant = Date.now()) => {
  const min = Math.floor((maintenant - +new Date(d)) / 60000);
  if (min < 1) return "à l’instant";
  if (min < 60) return `il y a ${min}${INS}min`;
  if (min < 1440) return `il y a ${Math.floor(min / 60)}${INS}h`;
  const j = Math.floor(min / 1440);
  return `il y a ${j}${INS}jour${j > 1 ? "s" : ""}`;
};
export const joursRestants = (fin: string) => Math.max(0, Math.ceil((+new Date(fin) - Date.now()) / 86_400_000));
export const pluriel = (n: number, mot: string) => `${nombre(n)} ${mot}${n > 1 ? "s" : ""}`;
export const dansJours = (fin: string) => { const n = joursRestants(fin); return n <= 1 ? "finit demain" : `finit dans ${n} jours`; };

export const telephone = (t: string) => t.replace(/^\+226(\d\d)(\d\d)(\d\d)(\d\d)$/, `+226${INS}$1${INS}$2${INS}$3${INS}$4`);
export const whatsapp = (t: string, texte?: string) => `https://wa.me/${t.replace(/\D/g, "")}${texte ? "?text=" + encodeURIComponent(texte) : ""}`;
export const itineraire = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
export const initiales = (nom: string) =>
  nom.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]).join("").toUpperCase();

export const CATEGORIES: { v: Categorie; nom: string }[] = [
  { v: "plat", nom: "Plats" }, { v: "accompagnement", nom: "Accompagnements" }, { v: "boisson", nom: "Boissons" },
];
export const STATUTS: Record<Statut, { nom: string; classe: string }> = {
  attente: { nom: "En attente", classe: "att" }, preparation: { nom: "En préparation", classe: "pre" },
  expediee: { nom: "Expédiée", classe: "exp" }, annulee: { nom: "Annulée", classe: "ann" },
};
export const FORMULES: Record<Formule, string> = { essai: "Essai", mensuel: "Mensuel", annuel: "Annuel" };

export const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
export const siteCourt = () => site().replace(/^https?:\/\//, "");

/** Même règle que passer_commande : heures UTC, fermeture après minuit possible. */
export function estOuvert(r: { ouverture: string; fermeture: string }, d = new Date()) {
  const h = d.toISOString().slice(11, 19), o = r.ouverture, f2 = r.fermeture;
  if (o < f2) return h >= o && h <= f2;
  if (o > f2) return !(h >= f2 && h <= o);
  return true;
}
/** N'affiche que les photos venant de notre propre stockage. */
export const photo = (u: string | null | undefined) =>
  u && u.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/`) ? u : null;
const plat = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Recherche sans tenir compte des accents ni des majuscules. */
export const chercher = (texte: string, q: string) => plat(q).split(/\s+/).every((m) => plat(texte).includes(m));
