import { Search } from "lucide-react";
import { EnTete, Pied } from "@/components/site";
import { GrillePlats } from "@/components/vitrine";
import { CATEGORIES, chercher, dateJour, pluriel } from "@/lib/format";
import { clientService } from "@/lib/supabase/admin";
import { vitrine } from "@/lib/menu";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plats du jour", description: "Les plats du jour des restaurants du Burkina Faso. Choisissez, commandez en ligne et payez à la livraison." };

const PAS = 24;
type Recherche = { [k: string]: string | string[] | undefined };
const texte = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim().slice(0, 60) : "");

export default async function Page({ searchParams }: { searchParams: Promise<Recherche> }) {
  const s = await searchParams, q = texte(s.q);
  const cat = CATEGORIES.find((c) => c.v === s.cat)?.v ?? "";
  const n = Math.min(1000, Math.max(PAS, Math.floor(Number(texte(s.n))) || PAS));
  const [tous, { data: reglages }] = await Promise.all([vitrine(), clientService().from("parametres").select("jours_essai").maybeSingle()]);
  const plats = tous.filter((p) => (!cat || p.categorie === cat) && (!q || chercher([p.nom, p.description, p.restaurant.nom, p.restaurant.quartier, p.restaurant.ville].join(" "), q)));
  const restos = new Set(plats.map((p) => p.restaurant.slug)).size;
  const lien = (x: { cat?: string; n?: number }) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (x.cat ?? cat) u.set("cat", x.cat ?? cat);
    if (x.n) u.set("n", String(x.n));
    return `/plats-du-jour${u.size ? `?${u}` : ""}`;
  };
  return (
    <>
      <div className="hero">
        <EnTete essai={reglages?.jours_essai ?? 0} />
        <section className="tete-plats">
          <h1>Les plats du jour</h1>
          <p>{plats.length ? `${pluriel(plats.length, "plat")} dans ${pluriel(restos, "restaurant")}, ${dateJour(new Date())}` : `Au menu ce ${dateJour(new Date())}`}</p>
          {!!tous.length && <form className="cherche" role="search" action="/plats-du-jour">
            {cat && <input type="hidden" name="cat" value={cat} />}
            <input type="search" name="q" defaultValue={q} maxLength={60} placeholder="Plat, restaurant ou quartier" aria-label="Chercher un plat, un restaurant ou un quartier" />
            <button className="btn mangue"><Search className="ic" /><span className="max-tab:sr-only">Chercher</span></button>
          </form>}
        </section>
        <div className="pagne" aria-hidden="true" />
      </div>
      <main className="page-plats">
        {!!tous.length && <nav className="seg" aria-label="Catégories">{[{ v: "", nom: "Tout" }, ...CATEGORIES].map((c) => <a key={c.v} href={lien({ cat: c.v })} className={cat === c.v ? "on" : ""} aria-current={cat === c.v ? "true" : undefined}>{c.nom}</a>)}</nav>}
        {plats.length ? <GrillePlats plats={plats.slice(0, n)} titre="h2" prioritaires={4} />
          : <div className="vide"><img src="/img-monmenu/assiette.svg" alt="" />
            {tous.length ? <><h2 className="wrap-anywhere">{q ? `Aucun plat pour « ${q} »` : "Aucun plat dans cette catégorie"}</h2><p className="mu">Essayez un autre mot, ou regardez tous les plats du jour.</p><a className="btn sec" href="/plats-du-jour">Voir tous les plats</a></>
              : <><h2>Pas encore de menu aujourd’hui</h2><p className="mu">Les plats s’affichent ici dès qu’un restaurant publie son menu. Revenez un peu plus tard.</p><a className="btn sec" href="/inscription">Vous avez un restaurant ? Publiez votre menu</a></>}</div>}
        {plats.length > n && <p className="text-center"><a className="btn sec" href={`${lien({ n: n + PAS })}#p${n + 1}`}>Voir plus de plats</a></p>}
      </main>
      <Pied />
    </>
  );
}
