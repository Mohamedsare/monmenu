import { createBrowserClient } from "@supabase/ssr";

/** Seulement dans les espaces restaurant et administrateur : temps réel et envoi des photos. */
export const clientNavigateur = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
