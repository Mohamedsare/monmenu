"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type Mesure = { lat: number; lng: number; precision: number };
type Etat = "repos" | "recherche" | "trouvee" | "refusee";

/** Garde la meilleure mesure. S'arrête à 15 m de précision, sinon après 20 secondes. */
export function usePosition(recevoir: (m: Mesure) => void) {
  const [etat, setEtat] = useState<Etat>("repos");
  const arret = useRef<() => void>(() => {});
  useEffect(() => () => arret.current(), []);
  const demander = useCallback(() => {
    arret.current();
    if (!("geolocation" in navigator)) { setEtat("refusee"); return; }
    setEtat("recherche");
    let mieux: Mesure | null = null;
    let suivi = 0;
    let delai: ReturnType<typeof setTimeout> | undefined;
    const stop = () => { navigator.geolocation.clearWatch(suivi); clearTimeout(delai); };
    const finir = () => { stop(); setEtat(mieux ? "trouvee" : "refusee"); };
    arret.current = stop;
    delai = setTimeout(finir, 20_000);
    suivi = navigator.geolocation.watchPosition(({ coords: c }) => {
      if (!mieux || c.accuracy < mieux.precision) {
        mieux = { lat: +c.latitude.toFixed(6), lng: +c.longitude.toFixed(6), precision: Math.round(c.accuracy) };
        recevoir(mieux);
      }
      if (mieux.precision <= 15) finir();
    }, (e) => { if (e.code === e.PERMISSION_DENIED) finir(); /* sinon, on attend une autre mesure */ }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 });
  }, [recevoir]);
  const arreter = useCallback(() => { arret.current(); setEtat((e) => (e === "recherche" ? "trouvee" : e)); }, []);
  return { etat, demander, arreter };
}
