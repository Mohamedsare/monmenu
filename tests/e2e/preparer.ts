import { service } from "./outils";
export default async function preparer() { await service.from("limites").delete().neq("cle", ""); }
