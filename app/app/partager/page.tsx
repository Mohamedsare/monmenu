import QRCode from "qrcode";
import { Copy, Eye, MessageCircle } from "lucide-react";
import { Copier } from "@/components/copier";
import { clientSession } from "@/lib/supabase/serveur";
import { restaurantActif } from "@/lib/session";
import { site, siteCourt } from "@/lib/format";
import { Affiche } from "./affiche";

export const metadata = { title: "Partager" };
export default async function Page() {
  const r = await restaurantActif();
  const { count } = await (await clientSession()).from("menu_du_jour").select("plat_id, plats!inner(id)", { count: "exact", head: true }).eq("jour", new Date().toISOString().slice(0, 10)).eq("plats.archive", false);
  const lien = `${site()}/${r.slug}`;
  const svg = await QRCode.toString(lien, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#2B0B1B", light: "#ffffff" } });
  return <>
    <div className="titre"><h1>{count ? "Votre menu est en ligne" : "Partager mon menu"}</h1></div>
    {!count && <div className="note mb-4"><Eye className="ic" /><span><b>Aucun plat au menu aujourd’hui</b><br />Le lien marche déjà, mais publiez le <a className="font-semibold underline" href="/app/menu">menu du jour</a> avant de l’envoyer.</span></div>}
    <div className="g2">
      <section className="bloc"><h2>Votre lien</h2><p className="mt-2.5 mb-4 font-titre text-[1.25rem] font-bold text-bissap wrap-anywhere">{siteCourt()}/{r.slug}</p>
        <div className="grid gap-2.5"><a className="btn vert" href={`https://wa.me/?text=${encodeURIComponent(`Bonjour, voici notre menu du jour : ${lien}`)}`} target="_blank" rel="noreferrer"><MessageCircle className="ic" />Envoyer sur WhatsApp</a><Copier className="btn sec" texte={lien}><Copy className="ic" />Copier le lien</Copier><a className="btn ligne" href={`/${r.slug}`} target="_blank"><Eye className="ic" />Voir comme un client</a></div>
        <p className="mu pt mt-[14px]">Le lien ne change jamais. Mettez-le dans votre statut WhatsApp et sur votre page Facebook.</p></section>
      <section className="bloc text-center"><h2>Code QR</h2><p className="mu pt">À poser sur les tables et au comptoir</p><div className="mx-auto my-4 w-[210px]" role="img" aria-label={`Code QR du lien ${siteCourt()}/${r.slug}`} dangerouslySetInnerHTML={{ __html: svg }} /><Affiche nom={r.nom} lien={lien} court={`${siteCourt()}/${r.slug}`} fichier={r.slug} /></section>
    </div>
  </>;
}
