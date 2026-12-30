"use client";
import Link from "next/link";
import { useState } from "react";
import { Smartphone } from "lucide-react";
import { francs } from "@/lib/format";

export function Formules({ mensuel, annuel, economie }: { mensuel: number; annuel: number; economie: number }) {
  const [f, setF] = useState("annuel");
  return <>
    <div className="formules" role="radiogroup" aria-label="Formule">
      <label className="formule"><span className="rang"><b>Mensuel</b><input type="radio" name="f" checked={f === "mensuel"} onChange={() => setF("mensuel")} /></span><span className="v">{francs(mensuel)}</span><br /><span className="mu">par mois</span></label>
      <label className="formule"><span className="rang"><b>Annuel</b><input type="radio" name="f" checked={f === "annuel"} onChange={() => setF("annuel")} /></span><span className="v">{francs(annuel)}</span><br /><span>par an{economie > 0 && `, vous économisez ${francs(economie)}`}</span></label>
    </div>
    <div className="bloc rang"><span><b>Orange Money</b><br /><span className="mu pt">Moyen de paiement</span></span><Smartphone className="ic" /></div>
    <Link className="btn plein mb-5" href={`/app/abonnement/payer?formule=${f}`}>S’abonner</Link>
  </>;
}
