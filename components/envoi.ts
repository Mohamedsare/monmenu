"use client";
import { useRef, useState } from "react";
import { HORS_LIGNE } from "@/lib/erreurs";
import type { Resultat } from "@/lib/types";
import { toast } from "./toast";

/** Appelle une action serveur : bloque le double appui, garde les erreurs de champs, gère la coupure réseau. */
export function useEnvoi() {
  const [envoi, setEnvoi] = useState(false);
  const [champs, setChamps] = useState<Record<string, string>>({});
  const verrou = useRef(false);
  async function envoyer<T>(action: () => Promise<Resultat<T>>, siOk?: (d: T | undefined) => void) {
    if (verrou.current) return false;
    verrou.current = true; setEnvoi(true); setChamps({});
    try {
      const r = await action();
      if (!r) return true; // redirection
      if (r.ok) { siOk?.(r.donnees); return true; }
      setChamps(r.champs ?? {}); toast(r.erreur);
    } catch (e) {
      // Next.js signale ses redirections par une exception : on la laisse passer.
      if (String((e as { digest?: string })?.digest).startsWith("NEXT_")) throw e;
      toast(HORS_LIGNE);
    } finally { verrou.current = false; setEnvoi(false); }
    return false;
  }
  return { envoi, champs, envoyer };
}
