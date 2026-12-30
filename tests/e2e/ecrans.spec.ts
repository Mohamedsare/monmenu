import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { autoriserPosition, commander, creerAdmin, creerResto, entrer, MDP, remplir, sansDebordement, service, suffixe } from "./outils";

// 8. Tous les écrans à 320, 390, 820 et 1366 px, sans débordement. CAPTURES=dossier enregistre les images.
const LARGEURS = [320, 390, 820, 1366];
const dossier = process.env.CAPTURES;
if (dossier) mkdirSync(dossier, { recursive: true });
async function voir(page: Page, nom: string) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
  for (const l of LARGEURS) {
    await page.setViewportSize({ width: l, height: l < 700 ? 780 : 900 });
    await page.waitForTimeout(120);
    await sansDebordement(page);
    if (dossier && (l === 390 || l === 1366 || l === 820)) {
      await page.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
      await page.screenshot({ path: `${dossier}/${nom}-${l}.png`, fullPage: true });
    }
  }
  // Zones à toucher : 44 px au minimum sur téléphone
  await page.setViewportSize({ width: 390, height: 780 });
  const petites = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("button, a.btn, a.rond, a.lien, .onglets a, input:not([type=file]):not([type=radio]):not([type=checkbox]), select")]
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest(".leaflet-container") && getComputedStyle(e).visibility !== "hidden" && (r.height < 43.5 || r.width < 43.5); }).map((e) => `${e.tagName} « ${(e.getAttribute("aria-label") ?? e.innerText).slice(0, 30)} » ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`));
  expect.soft(petites, `zones trop petites sur ${nom}`).toEqual([]);
}
const aller = async (page: Page, url: string, nom: string) => { await page.goto(url); await voir(page, nom); };

test("écrans publics", async ({ page }) => {
  for (const [u, n] of [["/", "public-01-accueil"], ["/inscription", "public-02-inscription"], ["/connexion", "public-04-connexion"], ["/motdepasse", "public-05-mot-de-passe"], ["/confidentialite", "public-06-confidentialite"], ["/plats-du-jour", "public-07-plats-du-jour"], ["/nexistepas", "client-10-introuvable"]]) await aller(page, u, n);
});

test("écrans du client", async ({ page, context }) => {
  const [r, vide] = await Promise.all([creerResto("Petit Paris", { photos: true }), creerResto("Petit Paris", { plats: 0 })]);
  await service.from("menu_du_jour").update({ epuise: true }).eq("plat_id", r.plats[3].id);
  await autoriserPosition(context);
  await page.goto("/" + r.slug);
  await page.getByRole("button", { name: /^Ajouter Riz/ }).click(); await page.getByRole("button", { name: /^Ajouter Riz/ }).click(); await page.getByRole("button", { name: /^Ajouter Jus/ }).click();
  await expect(page.getByText("Jus de bissap ajouté")).toBeHidden();
  await voir(page, "client-01-menu");
  await page.getByRole("heading", { name: "Riz gras au poulet" }).getByRole("button").click();
  await voir(page, "client-02-plat");
  await page.goBack(); await expect(page.getByRole("dialog")).toBeHidden();
  await aller(page, `/${r.slug}/panier`, "client-03-panier");
  await aller(page, `/${r.slug}/commander`, "client-04-commander");
  await remplir(page); await page.getByRole("button", { name: "Partager ma position" }).click(); await expect(page.getByText("Précision : 6 mètres")).toBeVisible();
  await voir(page, "client-05-commander-rempli");
  await context.clearPermissions(); await page.reload(); await page.getByRole("button", { name: "Partager ma position" }).click(); await expect(page.getByText("Position non partagée")).toBeVisible();
  await voir(page, "client-06-position-refusee");
  const c = await commander(r, [[0, 2, "sans piment"], [5, 1]]);
  await aller(page, `/suivi/${c.jeton}?nouveau=1`, "client-07-code");
  await aller(page, `/suivi/${c.jeton}`, "client-08-suivi");
  await aller(page, "/" + vide.slug, "client-09-ferme");
});

test("écrans du restaurant", async ({ page }) => {
  test.setTimeout(110_000);
  const r = await creerResto("Petit Paris", { photos: true });
  const demain = (j: number) => new Date(Date.now() + j * 86_400_000).toISOString();
  // Des ventes sur 7 jours pour les graphiques
  for (const [i, l] of ([[[0, 3], [5, 2]], [[1, 2], [4, 1]], [[2, 4]], [[0, 5], [4, 3]], [[1, 1]], [[0, 2], [2, 1], [5, 4]], [[0, 3], [1, 2]], [[3, 2]]] as [number, number][][]).entries()) {
    const c = await commander(r, l, ["Awa Ouédraogo", "Issa Sawadogo", "Mariam Traoré", "Boukary Kaboré"][i % 4], ["Karpala", "Tampouy", "Patte d’Oie", "Dassasgho"][i % 4]);
    const j = i > 5 ? 0 : i + 1, d = new Date(Date.now() - j * 86_400_000);
    await service.from("commandes").update({ statut: "expediee", expediee_le: d.toISOString(), created_at: d.toISOString(), jour: d.toISOString().slice(0, 10) }).eq("jeton", c.jeton);
  }
  await entrer(page, r.tel);
  await commander(r, [[0, 2, "Sans piment"], [5, 1]]); await commander(r, [[1, 1], [4, 2]], "Issa Sawadogo", "Tampouy"); await commander(r, [[2, 3]], "Mariam Traoré", "Patte d’Oie");
  const prep = await commander(r, [[3, 1]], "Boukary Kaboré", "Dassasgho"); await service.from("commandes").update({ statut: "preparation" }).eq("jeton", prep.jeton);
  await page.goto("/app"); await expect(page.locator(".recharts-surface").first()).toBeVisible();
  await voir(page, "resto-01-tableau-de-bord");
  await aller(page, "/app/commandes", "resto-03-commandes");
  const { data } = await service.from("commandes").select("id").eq("restaurant_id", r.id).eq("statut", "attente").eq("client_nom", "Awa Ouédraogo").single();
  await page.goto("/app/commandes/" + data!.id); await expect(page.locator(".leaflet-marker-icon")).toBeVisible(); await voir(page, "resto-04-commande");
  for (const [u, n] of [["menu", "resto-05-menu-du-jour"], ["partager", "resto-06-partager"], ["plats", "resto-07-plats"], ["plats/nouveau", "resto-08-ajouter-plat"], [`plats/${r.plats[0].id}`, "resto-08b-modifier-plat"], ["abonnement", "resto-10-abonnement"], ["abonnement/payer?formule=annuel", "resto-11-payer"], ["reglages", "resto-14-reglages"], ["plus", "resto-15-plus"]]) await aller(page, "/app/" + u, n);
  const { data: id } = await r.sb.rpc("declarer_paiement", { p_formule: "annuel", p_transaction: "PP" + suffixe() });
  await aller(page, "/app/abonnement", "resto-12-paiement-envoye");
  await service.from("paiements").update({ statut: "refuse", motif_refus: "ID introuvable" }).eq("id", id);
  await service.from("restaurants").update({ formule: "mensuel", acces_jusqu_au: demain(29) }).eq("id", r.id);
  await aller(page, "/app/abonnement", "resto-13-abonnement-actif");
  await service.from("restaurants").update({ formule: "essai", acces_jusqu_au: demain(-1) }).eq("id", r.id);
  await aller(page, "/app", "resto-09-essai-termine");
});

test("écrans du premier jour et de l'administrateur", async ({ page }) => {
  test.setTimeout(110_000);
  const [neuf, r, adm] = await Promise.all([creerResto("Premier Jour", { plats: 0 }), creerResto("Chez Tantie Awa"), creerAdmin()]);
  await entrer(page, neuf.tel, MDP);
  await voir(page, "resto-02-premier-jour");
  await aller(page, "/inscription/lieu", "public-03-inscription-lieu");
  await page.context().clearCookies();
  const { data: id } = await r.sb.rpc("declarer_paiement", { p_formule: "annuel", p_transaction: "PP" + suffixe() });
  await service.from("restaurants").update({ formule: "mensuel", acces_jusqu_au: new Date(Date.now() + 2 * 86_400_000).toISOString() }).eq("id", neuf.id);
  await entrer(page, adm.tel);
  await expect(page.locator(".recharts-surface").first()).toBeVisible();
  await voir(page, "admin-01-tableau-de-bord");
  for (const [u, n] of [["paiements", "admin-02-paiements"], [`paiements/${id}`, "admin-03-valider"], ["restaurants", "admin-04-restaurants"], [`restaurants/${r.id}`, "admin-05-restaurant"], ["reglages", "admin-06-reglages"]]) await aller(page, "/admin/" + u, n);
});
