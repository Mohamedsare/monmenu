import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { clientService } from "./supabase/admin";

/**
 * Adresse IP donnée par l'hébergeur. Vercel remplace ces en-têtes. Sur un autre serveur,
 * le proxy devant Next.js doit écrire lui-même X-Real-IP, sinon la limite peut être contournée.
 */
async function ip() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "inconnue";
}
/** Vrai si l'action est permise. L'adresse n'est jamais gardée en clair. */
export async function permis(action: string, max: number, secondes: number, suffixe = "") {
  const cle = createHash("sha256").update(`${process.env.SUPABASE_SERVICE_ROLE_KEY}|${action}|${await ip()}|${suffixe}`).digest("hex");
  const { data, error } = await clientService().rpc("consommer_limite", { p_cle: cle, p_max: max, p_secondes: secondes });
  if (error) throw new Error("Limite indisponible");
  return data === true;
}
