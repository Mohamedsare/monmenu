"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BellOff, BellRing } from "lucide-react";
import { clientNavigateur } from "@/lib/supabase/navigateur";
import { toast } from "./toast";

/* ---------- Son : le navigateur exige un premier appui ---------- */
const SON = "monmenu:son", EVT = "monmenu:son-change";
let audio: AudioContext | undefined;
export const sonVoulu = () => { try { return localStorage.getItem(SON) !== "non"; } catch { return true; } };
export const reglerSon = (oui: boolean) => { try { localStorage.setItem(SON, oui ? "oui" : "non"); } catch {} dispatchEvent(new Event(EVT)); };
async function debloquer() {
  try { audio ??= new AudioContext(); if (audio.state !== "running") await audio.resume(); } catch {}
  dispatchEvent(new Event(EVT));
}
function sonner() {
  if (!audio || audio.state !== "running" || !sonVoulu()) return;
  [880, 1175, 880, 1175].forEach((f, i) => {
    const t = audio!.currentTime + i * 0.22, o = audio!.createOscillator(), g = audio!.createGain();
    o.frequency.value = f; o.type = "triangle"; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(audio!.destination); o.start(t); o.stop(t + 0.21);
  });
}

/** Écoute la base en temps réel. Si la liaison se coupe, relit toutes les 15 secondes. */
export function Direct({ table, filtre, message }: { table: "commandes" | "paiements"; filtre?: string; message: string }) {
  const router = useRouter();
  const relie = useRef(false);
  const vus = useRef<Set<string> | null>(null);
  useEffect(() => {
    const sb = clientNavigateur();
    let id: ReturnType<typeof setTimeout>;
    let fini = false;
    const relire = () => { clearTimeout(id); id = setTimeout(() => router.refresh(), 250); };
    const arrivee = () => { toast(message); sonner(); navigator.vibrate?.(200); };
    // Compte ce qui attend : repère aussi les arrivées manquées pendant une coupure.
    const verifier = async (annoncer: boolean) => {
      const { data } = await sb.from(table).select("id").eq("statut", "attente").limit(200);
      if (!data || fini) return;
      const nouveaux = vus.current ? data.filter((x) => !vus.current!.has(x.id)) : [];
      vus.current = new Set([...(vus.current ?? []), ...data.map((x) => x.id)]);
      if (nouveaux.length && annoncer) arrivee();
    };
    let canal: ReturnType<typeof sb.channel> | undefined;
    (async () => {
      const { data } = await sb.auth.getSession();
      if (fini) return;
      await sb.realtime.setAuth(data.session?.access_token);
      if (fini) return;
      canal = sb.channel(`${table}-${filtre ?? "tous"}`)
        .on("postgres_changes", { event: "*", schema: "public", table, ...(filtre ? { filter: filtre } : {}) }, (p) => {
          const n = p.new as { id?: string };
          if (p.eventType === "INSERT" && n.id && !vus.current?.has(n.id)) { (vus.current ??= new Set()).add(n.id); arrivee(); }
          relire();
        })
        .subscribe((s) => { const ok = s === "SUBSCRIBED"; if (ok && !relie.current) { verifier(true); relire(); } relie.current = ok; document.documentElement.dataset.direct = ok ? "oui" : "non"; });
      await verifier(false);
    })();
    const secours = setInterval(() => { if (!relie.current && navigator.onLine) { verifier(true).catch(() => {}); router.refresh(); } }, 15_000);
    const retour = () => { if (!document.hidden) { verifier(true).catch(() => {}); relire(); } };
    document.addEventListener("visibilitychange", retour); addEventListener("online", retour);
    const appui = () => { if (sonVoulu()) debloquer(); };
    addEventListener("pointerdown", appui, { once: true }); addEventListener("keydown", appui, { once: true });
    return () => {
      fini = true; clearTimeout(id); clearInterval(secours); if (canal) sb.removeChannel(canal);
      document.removeEventListener("visibilitychange", retour); removeEventListener("online", retour);
      removeEventListener("pointerdown", appui); removeEventListener("keydown", appui);
    };
  }, [table, filtre, message, router]);
  return null;
}

export function BoutonSon() {
  const [actif, setActif] = useState<boolean | null>(null);
  useEffect(() => {
    const f = () => setActif(sonVoulu() && audio?.state === "running");
    f(); addEventListener(EVT, f); return () => removeEventListener(EVT, f);
  }, []);
  if (actif === null) return null;
  return actif ? <button className="pt mu flex min-h-[44px] items-center gap-1.5 border-0 bg-transparent" onClick={() => { reglerSon(false); toast("Son coupé"); }}><BellRing width="1.125rem" height="1.125rem" />Son activé</button>
    : <button className="btn sec petit" onClick={async () => { reglerSon(true); await debloquer(); sonner(); }}><BellOff width="1.125rem" height="1.125rem" />Activer le son</button>;
}
