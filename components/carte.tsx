"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";

const TUILES = process.env.NEXT_PUBLIC_TUILES_URL || (process.env.NODE_ENV !== "production" ? "https://tile.openstreetmap.org/{z}/{x}/{y}.png" : "");
export type Point = { lat: number; lng: number };

const REPERE = L.divIcon({
  className: "", iconSize: [40, 48], iconAnchor: [20, 46],
  html: '<svg width="40" height="48" viewBox="0 0 40 48" aria-hidden="true"><ellipse cx="20" cy="45" rx="8" ry="3" fill="#2B0B1B" opacity=".25"/><path d="M20 2C10.6 2 3 9.5 3 18.8 3 31 20 45 20 45s17-14 17-26.2C37 9.5 29.4 2 20 2Z" fill="#B0175A" stroke="#fff" stroke-width="3"/><circle cx="20" cy="19" r="6" fill="#fff"/></svg>',
});

/**
 * « suivre » : le point reste au centre et on déplace la carte dessous (position refusée).
 * Sinon, le client tire le point ou touche la carte. Sans « deplacer », la carte est en lecture seule.
 */
export default function Carte({ point, deplacer, suivre = false, precision }: { point: Point; deplacer?: (p: Point) => void; suivre?: boolean; precision?: number | null }) {
  const boite = useRef<HTMLDivElement>(null);
  const o = useRef<{ carte: L.Map; repere: L.Marker; cercle: L.Circle } | null>(null);
  const rappel = useRef(deplacer);
  const mode = useRef(suivre);
  useEffect(() => { rappel.current = deplacer; mode.current = suivre; });

  useEffect(() => {
    const carte = L.map(boite.current!, { zoomControl: true, attributionControl: true, scrollWheelZoom: "center" }).setView([point.lat, point.lng], suivre ? 14 : 17);
    carte.attributionControl.setPrefix(false);
    if (TUILES) L.tileLayer(TUILES, { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(carte);
    const cercle = L.circle([point.lat, point.lng], { radius: precision ?? 0, stroke: false, fillColor: "#B0175A", fillOpacity: 0.12, interactive: false }).addTo(carte);
    const repere = L.marker([point.lat, point.lng], { icon: REPERE, draggable: !!deplacer, title: "Point de livraison", alt: "Point de livraison" }).addTo(carte);
    const dire = (p: L.LatLng) => rappel.current?.({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
    if (deplacer) {
      repere.on("dragend", () => dire(repere.getLatLng()));
      carte.on("click", (e) => { repere.setLatLng(e.latlng); dire(e.latlng); });
      carte.on("move", () => { if (mode.current) repere.setLatLng(carte.getCenter()); });
      let main = false;
      carte.on("dragstart", () => { main = true; }).on("keydown", () => { main = true; });
      carte.on("moveend", () => { if (mode.current && main) { main = false; dire(carte.getCenter()); } });
    }
    o.current = { carte, repere, cercle };
    return () => { carte.remove(); o.current = null; };
    // La carte est créée une seule fois ; l'effet suivant la met à jour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = o.current; if (!c) return;
    const p = L.latLng(point.lat, point.lng);
    c.cercle.setLatLng(p).setRadius(precision ?? 0);
    if (c.repere.getLatLng().distanceTo(p) > 0.5) { c.repere.setLatLng(p); c.carte.setView(p, Math.max(c.carte.getZoom(), 16)); }
  }, [point.lat, point.lng, precision]);

  return <div ref={boite} className="h-full w-full bg-[#EEF1EA]!" role="application" aria-label="Carte du point de livraison" />;
}
