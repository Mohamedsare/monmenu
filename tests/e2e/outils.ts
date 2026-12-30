import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, type BrowserContext, type Page } from "@playwright/test";
import sharp from "sharp";
import { readFileSync } from "node:fs";

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const o = { auth: { persistSession: false } };
export const service = createClient(URL_SB, process.env.SUPABASE_SERVICE_ROLE_KEY!, o);
export const MDP = "motdepasse-test";
const chiffres = () => String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
export const suffixe = () => Math.random().toString(36).replace(/[^a-z0-9]/g, "").slice(0, 7);

export type Resto = { id: string; user: string; slug: string; nom: string; tel: string; sb: SupabaseClient; plats: { id: string; nom: string; prix: number }[] };
async function compte() {
  const tel = chiffres(), email = `226${tel}@telephone.invalid`;
  const { data, error } = await service.auth.admin.createUser({ email, password: MDP, email_confirm: true });
  if (error) throw error;
  const sb = createClient(URL_SB, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, o);
  const s = await sb.auth.signInWithPassword({ email, password: MDP });
  if (s.error) throw s.error;
  return { tel, sb, user: data.user.id };
}
const CARTE: [string, number, string, string, string][] = [
  ["Riz gras au poulet", 2000, "plat", "riz-gras", "Riz rouge mijoté, cuisse de poulet, crudités"], ["Poulet braisé", 3500, "plat", "poulet-braise", "Demi-poulet bicyclette, oignons, piment à part"], ["Attiéké poisson", 2500, "plat", "attieke-poisson", "Carpe braisée, attiéké, tomate et concombre"],
  ["Tô sauce gombo", 1000, "plat", "to-gombo", "Tô de maïs, sauce gombo à la viande"], ["Alloco", 500, "accompagnement", "alloco", "Bananes plantains frites, sauce tomate"], ["Jus de bissap", 500, "boisson", "bissap", "Bouteille de 50 cl, bien frais"],
];
export async function creerResto(nom: string, { plats = 6, photos = false } = {}): Promise<Resto> {
  const { tel, sb, user } = await compte();
  const slug = "t" + suffixe();
  const { data: id, error } = await sb.rpc("creer_restaurant", { p_nom: nom, p_slug: slug, p_telephone: "+226" + tel });
  if (error) throw error;
  // Ouverture = fermeture : ouvert en continu, pour que les tests passent à toute heure.
  await service.from("restaurants").update({ ville: "Ouagadougou", quartier: "Zogona", ouverture: "00:00", fermeture: "00:00" }).eq("id", id);
  const liste: Resto["plats"] = [];
  for (const [n, prix, categorie, img, description] of CARTE.slice(0, plats)) {
    let photo_url: string | null = null;
    if (photos) {
      const f = `${id}/${img}.webp`;
      const e = await sb.storage.from("photos").upload(f, await sharp(readFileSync(`tests/images/${img}.svg`), { density: 200 }).resize(900, 900).webp().toBuffer(), { contentType: "image/webp" });
      if (e.error) throw e.error;
      photo_url = sb.storage.from("photos").getPublicUrl(f).data.publicUrl;
    }
    const r = await sb.from("plats").insert({ restaurant_id: id, nom: n, prix, categorie, description, photo_url }).select("id, nom, prix").single();
    if (r.error) throw r.error;
    liste.push(r.data);
  }
  if (liste.length) { const e = await sb.rpc("publier_menu", { p_plats: liste.map((p) => p.id) }); if (e.error) throw e.error; }
  return { id, user, slug, nom, tel, sb, plats: liste };
}
export async function creerAdmin() {
  const c = await compte();
  const { error } = await service.from("profils").insert({ id: c.user, role: "admin" });
  if (error) throw error;
  return c;
}
let n = 0;
export async function commander(r: Resto, lignes: [number, number, string?][], nom = "Awa Ouédraogo", quartier = "Karpala") {
  const { data, error } = await service.rpc("passer_commande", { p_slug: r.slug, p_cle: crypto.randomUUID(), p_nom: nom, p_telephone: "+2267600" + String(1000 + (n++ % 9000)), p_quartier: quartier, p_lat: 12.3412, p_lng: -1.4727, p_precision: 6, p_manuelle: false, p_lignes: lignes.map(([i, quantite, note]) => ({ plat_id: r.plats[i].id, quantite, note: note ?? "" })) });
  if (error) throw error;
  return data[0] as { jeton: string; code: string; total: number };
}
export async function entrer(page: Page, tel: string, mdp = MDP) {
  await page.goto("/connexion");
  await page.getByLabel("Numéro WhatsApp").fill(tel);
  await page.getByLabel("Mot de passe", { exact: true }).fill(mdp);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL(/\/(app|admin)$/);
}
export async function remplir(page: Page) {
  await page.getByLabel("Nom complet").fill("Awa Ouédraogo");
  await page.getByLabel("Numéro WhatsApp").fill("76451230");
  await page.getByLabel("Quartier").fill("Karpala");
}
export async function autoriserPosition(ctx: BrowserContext, accuracy = 6) {
  await ctx.grantPermissions(["geolocation"]);
  await ctx.setGeolocation({ latitude: 12.3412, longitude: -1.4727, accuracy });
}
export const F = (s: string) => new RegExp(s.replace(/ /g, "[\\s\\u202f\\u00a0]"));
export const sansDebordement = async (page: Page) => {
  const d = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, w: innerWidth }));
  expect(d.s, `débordement sur ${page.url()} à ${d.w} px`).toBeLessThanOrEqual(d.w);
};
