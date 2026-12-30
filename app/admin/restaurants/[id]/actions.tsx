"use client";
import { useState } from "react";
import { Copy, MessageCircle } from "lucide-react";
import { creerLienMotDePasse, offrirJours, suspendre } from "@/app/actions/admin";
import { Champ } from "@/components/champ";
import { Copier } from "@/components/copier";
import { Dialogue } from "@/components/dialogue";
import { useEnvoi } from "@/components/envoi";
import { toast } from "@/components/toast";

export function Offrir({ id, nom }: { id: string; nom: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [j, setJ] = useState("7");
  const { envoi, envoyer } = useEnvoi();
  const n = Number(j);
  return <><button className="btn sec plein mt-3" onClick={() => setOuvert(true)}>Offrir des jours</button>
    {ouvert && <Dialogue titre="Offrir des jours" fermer={() => setOuvert(false)}><p className="mu mb-3">Ils s’ajoutent aux jours restants de {nom}.</p>
      <div className="mb-4 flex flex-wrap gap-2">{["3", "7", "15", "30"].map((x) => <button key={x} type="button" className={j === x ? "repere on min-h-[44px]" : "repere min-h-[44px]"} aria-pressed={j === x} onClick={() => setJ(x)}>{x} jours</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); envoyer(() => offrirJours(id, n), () => { setOuvert(false); toast(`${n} jour${n > 1 ? "s" : ""} offert${n > 1 ? "s" : ""}`); }); }}>
        <Champ label="Nombre de jours" inputMode="numeric" value={j} onChange={(e) => setJ(e.target.value.replace(/\D/g, "").slice(0, 3))} /><button className="btn plein" disabled={envoi || n < 1 || n > 366}>{envoi ? "Un instant…" : `Offrir ${n || 0} jour${n > 1 ? "s" : ""}`}</button></form></Dialogue>}</>;
}

export function Acces({ id, nom, suspendu }: { id: string; nom: string; suspendu: boolean }) {
  const [confirme, setConfirme] = useState(false);
  const [lien, setLien] = useState<{ lien: string; whatsapp: string } | null>(null);
  const { envoi, envoyer } = useEnvoi();
  return <>
    <div className="g2 gap-2.5!"><button className="btn ligne" disabled={envoi} onClick={() => envoyer(() => creerLienMotDePasse(id), (d) => setLien(d ?? null))}>Nouveau mot de passe</button>
      {suspendu ? <button className="btn vert" disabled={envoi} onClick={() => envoyer(() => suspendre(id, false), () => toast("Restaurant réactivé"))}>Réactiver le restaurant</button> : <button className="btn danger" disabled={envoi} onClick={() => setConfirme(true)}>Suspendre le restaurant</button>}</div>
    {confirme && <Dialogue titre={`Suspendre ${nom} ?`} fermer={() => setConfirme(false)}><p className="mu mb-4">Son menu disparaît tout de suite et son espace se ferme. Vous pourrez le réactiver.</p><div className="flex gap-2"><button className="btn ligne flex-1" onClick={() => setConfirme(false)}>Retour</button><button className="btn flex-1" disabled={envoi} onClick={() => envoyer(() => suspendre(id, true), () => { setConfirme(false); toast("Restaurant suspendu"); })}>Suspendre</button></div></Dialogue>}
    {lien && <Dialogue titre="Lien de mot de passe" fermer={() => setLien(null)}><p className="mu mb-3">Il sert une seule fois, pendant 1 heure. Envoyez-le au numéro enregistré. Vous ne pourrez plus le revoir ici.</p><p className="mb-4 rounded-petit bg-fond p-3 text-[.9375rem] wrap-anywhere" data-test="lien-mdp">{lien.lien}</p><div className="grid gap-2"><a className="btn vert" href={lien.whatsapp} target="_blank" rel="noreferrer"><MessageCircle className="ic" />Envoyer sur WhatsApp</a><Copier className="btn sec" texte={lien.lien}><Copy className="ic" />Copier le lien</Copier></div></Dialogue>}
  </>;
}
