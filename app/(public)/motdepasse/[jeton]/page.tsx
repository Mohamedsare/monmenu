import { PageAuth } from "@/components/auth";
import { Nouveau } from "../formulaires";

export const metadata = { title: "Nouveau mot de passe", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  return <PageAuth><h1>Nouveau mot de passe</h1><p className="mu mb-6">Ce lien sert une seule fois.</p><Nouveau jeton={(await params).jeton} /></PageAuth>;
}
