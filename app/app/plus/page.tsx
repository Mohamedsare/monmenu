import Link from "next/link";
import { ChevronRight, CreditCard, LogOut, Settings, Share2 } from "lucide-react";
import { deconnecter } from "@/app/actions/compte";
export const metadata = { title: "Plus" };
const LIENS = [["/app/partager", "Partager mon menu", Share2], ["/app/abonnement", "Abonnement", CreditCard], ["/app/reglages", "Réglages", Settings]] as const;
export default function Page() {
  return <><h1 className="mb-4">Plus</h1><section className="bloc">
    {LIENS.map(([h, t, I]) => <Link key={h} className="fiche rang" href={h}><span className="flex items-center gap-3"><I className="ic" /><b>{t}</b></span><ChevronRight className="ic" /></Link>)}
    <form action={deconnecter}><button className="fiche rang w-full border-x-0 border-t-0 bg-transparent text-left"><span className="flex items-center gap-3"><LogOut className="ic" /><b>Se déconnecter</b></span><ChevronRight className="ic" /></button></form>
  </section></>;
}
