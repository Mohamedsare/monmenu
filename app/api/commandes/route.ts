import { NextResponse } from "next/server";
import { codeErreur, message, messageErreur } from "@/lib/erreurs";
import { permis } from "@/lib/limites";
import { menuPublic } from "@/lib/menu";
import { clientService } from "@/lib/supabase/admin";
import { erreurs, zCommande } from "@/lib/validations";

const non = (statut: number, code: string, erreur: string, plus: object = {}) => NextResponse.json({ code, erreur, ...plus }, { status: statut });

export async function POST(req: Request) {
  let corps: unknown;
  try {
    const t = await req.text();
    if (t.length > 40_000) return non(413, "CHAMP_MANQUANT", message("CHAMP_MANQUANT"));
    corps = JSON.parse(t);
  } catch { return non(400, "CHAMP_MANQUANT", message("CHAMP_MANQUANT")); }
  const v = zCommande.safeParse(corps);
  if (!v.success) return non(422, "CHAMP_MANQUANT", message("CHAMP_MANQUANT"), { champs: erreurs(v.error) });
  const c = v.data;
  try {
    const sb = clientService();
    // Un renvoi du même formulaire ne compte pas dans la limite.
    const { data: deja } = await sb.from("commandes").select("jeton").eq("cle_envoi", c.cle).maybeSingle();
    if (deja) return NextResponse.json({ jeton: deja.jeton });
    if (!(await permis("commande", 10, 3600))) return non(429, "TROP_DE_COMMANDES", message("TROP_DE_COMMANDES"));

    const passer = () => sb.rpc("passer_commande", {
      p_slug: c.slug, p_cle: c.cle, p_nom: c.nom, p_telephone: c.telephone, p_quartier: c.quartier,
      p_lat: c.lat, p_lng: c.lng, p_precision: c.precision, p_manuelle: c.manuelle, p_lignes: c.lignes,
    });
    let r = await passer();
    // Deux envois au même instant : le second retrouve la commande créée par le premier.
    if (r.error?.code === "23505") r = await passer();
    if (r.error) {
      const code = codeErreur(r.error) ?? "ERREUR";
      if (code === "PLAT_INDISPONIBLE") {
        const m = await menuPublic(c.slug);
        const dispo = new Set(m?.plats.filter((p) => !p.epuise).map((p) => p.id));
        return non(409, code, message(code), { plats: [...new Set(c.lignes.map((l) => l.plat_id))].filter((id) => !dispo.has(id)) });
      }
      if (code === "RESTAURANT_FERME") return non(409, code, (await menuPublic(c.slug))?.blocage ?? message(code));
      if (code === "ERREUR") console.error("passer_commande", r.error.code, r.error.message);
      return non(code === "ERREUR" ? 500 : 409, code, messageErreur(r.error));
    }
    return NextResponse.json({ jeton: r.data[0].jeton }, { status: 201 });
  } catch (e) {
    console.error("commande", (e as Error).message);
    return non(500, "ERREUR", messageErreur(null));
  }
}
