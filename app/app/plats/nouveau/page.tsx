import { restaurantActif } from "@/lib/session";
import { FormulairePlat } from "../formulaire";
export const metadata = { title: "Nouveau plat" };
export default async function Page() { return <FormulairePlat restaurant={(await restaurantActif()).id} plat={null} auMenu />; }
