import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Logo } from "@/components/image";
import { menuPublic } from "@/lib/menu";
import { dateJour, heureTexte, photo, whatsapp } from "@/lib/format";
import { Menu } from "./menu";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const m = await menuPublic((await params).slug);
  if (!m) return { title: "Ce menu n’existe pas" };
  const description = m.plats.length ? `Au menu : ${m.plats.slice(0, 4).map((p) => p.nom).join(", ")}. Commandez en ligne, payez à la livraison.` : `Le menu du jour de ${m.nom}, ${m.quartier}.`;
  const image = photo(m.logo_url) ?? photo(m.plats.find((p) => p.photo_url)?.photo_url);
  return { title: { absolute: `${m.nom}, menu du jour` }, description, openGraph: { title: `${m.nom}, menu du jour`, description, locale: "fr_BF", images: image ? [image] : ["/img-monmenu/icone-512.png"] } };
}

export default async function Page({ params }: P) {
  const m = await menuPublic((await params).slug);
  if (!m) notFound();
  if (!m.plats.length) return (
    <>
      <header className="enseigne"><div className="in"><div className="haut"><Logo nom={m.nom} url={m.logo_url} /><div className="min-w-0"><h1 className="wrap-anywhere">{m.nom}</h1><p>{[m.quartier, m.ville].filter(Boolean).join(", ")}</p></div></div></div></header>
      <main className="vide">
        <img src="/img-monmenu/assiette.svg" alt="" />
        {m.expire ? <><h2>Le menu n’est pas disponible pour le moment</h2><p className="mu">Écrivez à {m.nom} pour connaître les plats du jour.</p></>
          : <><h2>Le menu du jour n’est pas encore prêt</h2><p className="mu">{m.ouverture === m.fermeture ? `${m.nom} va bientôt le publier.` : `${m.nom} publie son menu vers ${heureTexte(m.ouverture)}.`} Revenez avec le même lien.</p></>}
        <a className="btn sec" href={whatsapp(m.telephone)}><MessageCircle className="ic" />Écrire au restaurant</a>
      </main>
    </>
  );
  return (
    <>
      <header className="enseigne"><div className="in"><div className="haut"><Logo nom={m.nom} url={m.logo_url} />
        <div className="min-w-0"><h1 className="wrap-anywhere">{m.nom}</h1><p>Menu du {dateJour(new Date())}<br />{[m.quartier, m.blocage ? "fermé pour le moment" : m.ouverture === m.fermeture ? "ouvert" : `ouvert jusqu’à ${heureTexte(m.fermeture)}`].filter(Boolean).join(", ")}</p></div></div></div></header>
      <Menu slug={m.slug} nom={m.nom} plats={m.plats} blocage={m.blocage} />
    </>
  );
}
