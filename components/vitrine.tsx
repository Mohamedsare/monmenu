import { Logo, PhotoPlat } from "@/components/image";
import { francs } from "@/lib/format";
import type { PlatVitrine } from "@/lib/menu";

/** Les plats du jour de plusieurs restaurants. Chaque carte ouvre le menu du restaurant. */
export const GrillePlats = ({ plats, titre: T = "h3", prioritaires = 0 }: { plats: PlatVitrine[]; titre?: "h2" | "h3"; prioritaires?: number }) => (
  <ul className="vitrine">{plats.map(({ restaurant: r, ...p }, i) => (
    <li key={p.id} id={`p${i + 1}`}><a href={`/${r.slug}`}>
      <span className="ph"><PhotoPlat url={p.photo_url} taille={320} tout prioritaire={i < prioritaires} /></span>
      <span className="corps-plat"><T>{p.nom}</T><span className="prix">{francs(p.prix)}</span>
        <span className="chez"><Logo nom={r.nom} url={r.logo_url} taille={32} /><span className="min-w-0"><b>{r.nom}</b>{(r.quartier || r.ville) && <span className="mu">{r.quartier || r.ville}</span>}</span></span>
        <span className={r.ouvert ? "etat-resto ouvert" : "etat-resto"}>{r.etat}</span></span>
    </a></li>
  ))}</ul>
);
