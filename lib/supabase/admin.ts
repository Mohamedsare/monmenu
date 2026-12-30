import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let c: SupabaseClient | undefined;
/** Clé service_role : contourne les règles RLS. Serveur seulement. */
export function clientService() {
  return (c ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }));
}
