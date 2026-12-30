import { deconnecter } from "@/app/actions/compte";
import { exigerAdmin, parametres } from "@/lib/session";
import { Reglages } from "./reglages";
export const metadata = { title: "Réglages" };
export default async function Page() {
  await exigerAdmin();
  return <><div className="titre"><h1>Réglages</h1></div><Reglages p={await parametres()} /><form action={deconnecter} className="masq-ord mt-2"><button className="btn ligne plein">Se déconnecter</button></form></>;
}
