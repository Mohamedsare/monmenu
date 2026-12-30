import type { ReactNode } from "react";
import Link from "next/link";
import { deconnecter } from "@/app/actions/compte";
import { Cote, Onglets } from "./nav";

export function Coque({ admin = false, nom, etat, nb, pastille, children }: { admin?: boolean; nom: string; etat: string; nb: number; pastille: ReactNode; children: ReactNode }) {
  return (
    <div className="app min-h-screen">
      <aside className="cote"><img src="/img-monmenu/monmenu-logo.svg" alt="MonMenu" /><Cote admin={admin} nb={nb} />
        <div className="bas"><b className="wrap-anywhere">{nom}</b><p className="pt mu">{etat}</p><form action={deconnecter}><button className="deco">Se déconnecter</button></form></div></aside>
      <div className="corps">
        <header className="tete"><Link href={admin ? "/admin" : "/app"}><img src="/img-monmenu/monmenu-symbole.svg" alt="MonMenu, accueil" /></Link><b className="min-w-0 truncate">{nom}</b>{pastille}</header>
        <main>{children}</main>
        <Onglets admin={admin} nb={nb} />
      </div>
    </div>
  );
}
export { Retour } from "./coque-client";
export const Chargement = () => <div aria-busy="true"><span className="sr-only" role="status">Chargement…</span><div className="attente mb-5 h-9 w-56" /><div className="attente mb-4 h-44" /><div className="attente mb-4 h-32" /><div className="attente h-32" /></div>;
