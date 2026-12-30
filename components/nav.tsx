"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, ClipboardList, CreditCard, House, ListChecks, Menu, Settings, Share2, Store, Utensils, type LucideIcon } from "lucide-react";

type Lien = { h: string; t: string; I: LucideIcon; bad?: boolean };
const RESTO: Lien[] = [
  { h: "/app", t: "Accueil", I: House }, { h: "/app/commandes", t: "Commandes", I: ClipboardList, bad: true }, { h: "/app/menu", t: "Menu du jour", I: ListChecks },
  { h: "/app/plats", t: "Plats", I: Utensils }, { h: "/app/partager", t: "Partager", I: Share2 }, { h: "/app/abonnement", t: "Abonnement", I: CreditCard }, { h: "/app/reglages", t: "Réglages", I: Settings },
];
const ADMIN: Lien[] = [
  { h: "/admin", t: "Accueil", I: House }, { h: "/admin/paiements", t: "Paiements", I: BadgeCheck, bad: true }, { h: "/admin/restaurants", t: "Restaurants", I: Store }, { h: "/admin/reglages", t: "Réglages", I: Settings },
];
const actif = (chemin: string, h: string) => (h === "/app" || h === "/admin" ? chemin === h : chemin.startsWith(h));

export function Cote({ admin = false, nb }: { admin?: boolean; nb: number }) {
  const c = usePathname();
  return <nav aria-label="Navigation">{(admin ? ADMIN : RESTO).map(({ h, t, I, bad }) => {
    const on = actif(c, h);
    return <Link key={h} href={h} className={on ? "on" : ""} aria-current={on ? "page" : undefined}><I className="ic" />{t}{bad && nb > 0 && <span className="bad">{nb}<span className="sr-only"> à traiter</span></span>}</Link>;
  })}</nav>;
}
export function Onglets({ admin = false, nb }: { admin?: boolean; nb: number }) {
  const c = usePathname();
  const liens = admin ? ADMIN : [...RESTO.slice(0, 4), { h: "/app/plus", t: "Plus", I: Menu } as Lien];
  const plus = ["/app/plus", "/app/partager", "/app/abonnement", "/app/reglages"].some((x) => c.startsWith(x));
  return <nav className="onglets" aria-label="Navigation">{liens.map(({ h, t, I, bad }) => {
    const on = h === "/app/plus" ? plus : actif(c, h);
    return <Link key={h} href={h} className={on ? "on" : ""} aria-current={on ? "page" : undefined}><I width="1.5rem" height="1.5rem" />{t}{bad && nb > 0 && <span className="bad">{nb}<span className="sr-only"> à traiter</span></span>}</Link>;
  })}</nav>;
}
