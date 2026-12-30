import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Client avec la session de l'utilisateur : protégé par les règles RLS. */
export async function clientSession() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (liste) => {
        // Dans un composant serveur, l'écriture est refusée : proxy.ts renouvelle déjà la session.
        try { liste.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
      },
    },
  });
}
