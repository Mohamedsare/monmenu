import { restaurantActif } from "@/lib/session";
import { Reglages } from "./reglages";
export const metadata = { title: "Réglages" };
export default async function Page() { const r = await restaurantActif(); return <><div className="titre"><h1>Réglages</h1></div><Reglages r={r} /></>; }
