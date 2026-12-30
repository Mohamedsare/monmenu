"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { History } from "lucide-react";
import { marquerEpuise, publierMenu } from "@/app/actions/restaurant";
import { PhotoPlat } from "@/components/image";
import { toast } from "@/components/toast";
import { useEnvoi } from "@/components/envoi";
import { chercher, francs } from "@/lib/format";
import type { Plat } from "@/lib/types";

export function MenuDuJour({ date, plats, publies, avant, avantNom }: { date: string; plats: Plat[]; publies: { plat_id: string; epuise: boolean }[]; avant: string[]; avantNom: string }) {
  const router = useRouter();
  const visibles = useMemo(() => new Set(plats.map((p) => p.id)), [plats]);
  const enLigne = useMemo(() => new Set(publies.filter((p) => visibles.has(p.plat_id)).map((p) => p.plat_id)), [publies, visibles]);
  const [coches, setCoches] = useState(enLigne);
  const [epuises, setEpuises] = useState(() => new Set(publies.filter((p) => p.epuise).map((p) => p.plat_id)));
  const [q, setQ] = useState("");
  const { envoi, envoyer } = useEnvoi();
  useEffect(() => { setEpuises(new Set(publies.filter((p) => p.epuise).map((p) => p.plat_id))); }, [publies]);
  const change = coches.size !== enLigne.size || [...coches].some((id) => !enLigne.has(id));
  const basculer = (id: string) => setCoches((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const epuiser = (id: string) => {
    const v = !epuises.has(id);
    const appliquer = (oui: boolean) => setEpuises((s) => { const n = new Set(s); if (oui) n.add(id); else n.delete(id); return n; });
    appliquer(v);
    envoyer(() => marquerEpuise(id, v), () => toast(v ? "Marqué épuisé pour les clients" : "De nouveau disponible")).then((ok) => { if (!ok) appliquer(!v); });
  };
  const liste = plats.filter((p) => chercher(p.nom, q)), n = coches.size;
  return <>
    <div className="titre"><div><h1>Menu du jour</h1><p className="mu">{date}</p></div>
      {avantNom && <button className="btn sec petit" onClick={() => { setCoches(new Set(avant.filter((id) => visibles.has(id)))); toast(`Menu ${avantNom} repris. Publiez-le pour le mettre en ligne.`); }}><History className="ic" />Reprendre {avantNom === "d’hier" ? "hier" : `le menu ${avantNom}`}</button>}</div>
    <div className="cote-large">
      <section className="bloc"><div className="champ mb-3!"><input type="search" placeholder="Chercher un plat" aria-label="Chercher un plat" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {liste.map((p) => <div className="lg" key={p.id}><PhotoPlat url={p.photo_url} taille={60} /><div className="m wrap-anywhere"><b>{p.nom}</b><br /><span className="mu num">{francs(p.prix)}</span>
          {coches.has(p.id) && enLigne.has(p.id) && <><br /><button className="epui min-h-[44px]!" aria-pressed={epuises.has(p.id)} disabled={envoi} onClick={() => epuiser(p.id)}>{epuises.has(p.id) ? "Épuisé" : "Marquer épuisé"}</button></>}</div>
          <label className="grid min-h-[44px] cursor-pointer place-items-center"><input className="inter" type="checkbox" role="switch" checked={coches.has(p.id)} onChange={() => basculer(p.id)} aria-label={`${p.nom} au menu du jour`} /></label></div>)}
        {!liste.length && <p className="mu py-8 text-center">Aucun plat ne correspond à « {q} ».</p>}</section>
      <div className="bloc sticky top-8 bottom-20 border-bissap!"><p className="mb-3"><b>{n} plat{n > 1 && "s"} au menu</b><br /><span className="mu pt">{!change && enLigne.size ? "Ce menu est en ligne." : !n && enLigne.size ? "Publier retirera le menu en ligne." : "En ligne dès que vous publiez."}</span></p>
        <button className="btn plein" disabled={envoi || (!n && !enLigne.size)} onClick={() => envoyer(() => publierMenu([...coches]), (nb) => { if (nb) router.push("/app/partager?publie=1"); else toast("Le menu du jour est vide"); })}>{envoi ? "Un instant…" : "Publier le menu"}</button></div>
    </div>
  </>;
}
