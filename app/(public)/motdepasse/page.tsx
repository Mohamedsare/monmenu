import { PageAuth } from "@/components/auth";
import { Demande } from "./formulaires";

export const metadata = { title: "Mot de passe oublié" };
export default function Page() {
  return <PageAuth><h1>Mot de passe oublié</h1><p className="mu mb-6">Indiquez votre numéro. Nous vous enverrons sur WhatsApp un lien pour choisir un nouveau mot de passe.</p><Demande /></PageAuth>;
}
