import { PageAuth } from "@/components/auth";
import { monRestaurant } from "@/lib/session";
import { Formulaire } from "./formulaire";

export const metadata = { title: "Où êtes-vous ?" };
export default async function Page() {
  const r = await monRestaurant();
  return <PageAuth><p className="mu">Étape 2 sur 2</p><h1>Où êtes-vous ?</h1><p className="mu mb-6">Vos clients verront cette adresse.</p>
    <Formulaire id={r.id} ville={r.ville} quartier={r.quartier} logo={r.logo_url} /></PageAuth>;
}
