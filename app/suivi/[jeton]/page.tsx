import { notFound } from "next/navigation";
import { Copy } from "lucide-react";
import { Copier } from "@/components/copier";
import { francs } from "@/lib/format";
import { lireSuivi } from "@/lib/suivi";
import { EtatSuivi } from "./etat";

export const dynamic = "force-dynamic";
export const metadata = { title: "Votre commande", robots: { index: false, follow: false } };

export default async function Page({ params, searchParams }: { params: Promise<{ jeton: string }>; searchParams: Promise<{ nouveau?: string }> }) {
  const { jeton } = await params;
  const s = await lireSuivi(jeton);
  if (!s) notFound();
  if ((await searchParams).nouveau !== "1") return <EtatSuivi jeton={jeton} initial={s} />;
  return (
    <main className="etroit pb-16!">
      <h1 className="mt-2.5 mb-5 text-center">Commande envoyée</h1>
      <section className="ticket">
        <p className="text-[1.125rem] font-semibold">Gardez ce code pour recevoir votre commande</p>
        <span className="sr-only">Votre code : {s.code.split("").join(" ")}</span>
        <div className="chiffres" aria-hidden="true">{s.code.split("").map((c, i) => <span key={i}>{c}</span>)}</div>
        <div className="border-t-2 border-dashed border-white/33 pt-5"><p>Il sera écrit sur votre colis. Vérifiez que ce sont les mêmes chiffres avant de payer.</p></div>
      </section>
      <div className="my-5 grid gap-2.5">
        <Copier className="btn sec" texte={s.code}><Copy className="ic" />Copier le code</Copier>
        <a className="btn" href={`/suivi/${jeton}`}>Suivre ma commande</a>
      </div>
      <h2>{s.restaurant.nom}</h2>
      {s.lignes.map((l, i) => <div className="tot" key={i}><span>{l.quantite} × {l.nom}</span><b className="num whitespace-nowrap">{francs(l.quantite * l.prix)}</b></div>)}
      <div className="tot g"><span>À payer à la livraison</span><span className="num">{francs(s.total)}</span></div>
    </main>
  );
}
