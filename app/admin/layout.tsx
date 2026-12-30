import type { ReactNode } from "react";
import { Coque } from "@/components/coque";
import { Direct } from "@/components/direct";
import { clientSession } from "@/lib/supabase/serveur";
import { exigerAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Administration", template: "%s | MonMenu" }, robots: { index: false } };
export default async function Espace({ children }: { children: ReactNode }) {
  await exigerAdmin();
  const { count } = await (await clientSession()).from("paiements").select("id", { count: "exact", head: true }).eq("statut", "attente");
  return <Coque admin nom="Administrateur" etat="Gestion de MonMenu" nb={count ?? 0} pastille={<span className="rond h-10! w-10! cursor-default! bg-mangue! font-bold text-encre!">A</span>}>{children}<Direct table="paiements" message="Nouveau paiement à vérifier" /></Coque>;
}
