import { expect, test } from "@playwright/test";
import { autoriserPosition, commander, creerAdmin, creerResto, entrer, F, MDP, remplir, service, suffixe } from "./outils";

const ouvert = async (slug: string) => { await service.from("restaurants").update({ ouverture: "00:00", fermeture: "00:00" }).eq("slug", slug); };

test("1. inscription, plat, publication, commande, préparation, expédition, chiffre d'affaires", async ({ page, browser }) => {
  test.setTimeout(100_000);
  const slug = "chez" + suffixe(), tel = String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
  await page.goto("/inscription");
  await page.getByLabel("Nom du restaurant").fill(slug.toUpperCase());
  await expect(page.getByText(`localhost:3100/${slug}`)).toBeVisible();
  await page.getByLabel("Numéro WhatsApp").fill("70 12");
  await page.getByLabel("Mot de passe").fill(MDP);
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Il manque des chiffres")).toBeVisible();
  await page.getByLabel("Numéro WhatsApp").fill(tel);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.waitForURL("**/inscription/lieu");
  await page.getByLabel("Ville").fill("Ouagadougou");
  await page.getByLabel("Quartier").fill("Zogona");
  await page.getByRole("button", { name: "Ouvrir mon espace" }).click();
  await page.waitForURL("**/app");
  await expect(page.getByText("Il reste 3 jours. Tout est accessible.")).toBeVisible();
  await ouvert(slug);

  // Plat avec photo réduite dans le navigateur
  await page.getByRole("link", { name: "Ajouter un plat" }).click();
  await page.locator("input[type=file]").setInputFiles("tests/images/riz-gras.svg");
  await expect(page.getByAltText("Photo du plat")).toBeVisible();
  await page.getByLabel("Nom du plat").fill("Riz gras au poulet");
  await page.getByLabel("Prix en FCFA").fill("2000");
  await page.getByText("Ajouter au menu d’aujourd’hui").click(); // décoché
  await page.getByRole("button", { name: "Enregistrer le plat" }).click();
  await page.waitForURL("**/app/plats");
  await expect(page.getByText("Riz gras au poulet")).toBeVisible();
  const { data: fiche } = await service.from("plats").select("photo_url, restaurants!plats_restaurant_id_fkey!inner(slug)").eq("restaurants.slug", slug).single();
  const img = await page.request.get(fiche!.photo_url!);
  expect(img.headers()["content-type"]).toBe("image/webp");
  expect((await img.body()).length).toBeLessThanOrEqual(300 * 1024);

  const client = await browser.newContext({ viewport: { width: 360, height: 780 } });
  await autoriserPosition(client);
  const c = await client.newPage();
  await c.goto("/" + slug);
  await expect(c.getByText("Le menu du jour n’est pas encore prêt")).toBeVisible();

  await page.goto("/app/menu");
  await page.getByRole("switch", { name: /Riz gras/ }).click();
  await page.getByRole("button", { name: "Publier le menu" }).click();
  await page.waitForURL(/partager/);
  await expect(page.getByRole("heading", { name: "Votre menu est en ligne" })).toBeVisible();

  await c.reload();
  await c.getByRole("heading", { name: "Riz gras au poulet" }).getByRole("button").click();
  await c.getByLabel("Une précision pour la cuisine").fill("sans piment");
  await c.getByRole("button", { name: "Plus", exact: true }).click();
  await c.getByRole("dialog").getByRole("button", { name: /^Ajouter/ }).click();
  await expect(c.getByRole("dialog")).toBeHidden();
  await c.getByRole("link", { name: /Voir ma commande/ }).click();
  await expect(c.getByText("sans piment")).toBeVisible();
  await c.getByRole("link", { name: "Continuer" }).click();
  await expect(c.getByRole("button", { name: "Envoyer la commande" })).toBeDisabled();
  await remplir(c);
  await c.getByRole("button", { name: "Partager ma position" }).click();
  await expect(c.getByText("Précision : 6 mètres")).toBeVisible();

  await page.goto("/app/commandes");
  await expect(page.locator("html")).toHaveAttribute("data-direct", "oui", { timeout: 20_000 });
  await c.getByRole("button", { name: F("Envoyer la commande, 4 000 F") }).click();
  await c.waitForURL(/suivi.*nouveau=1/);
  const code = (await c.locator(".chiffres").innerText()).replace(/\s/g, "");
  expect(code).toMatch(/^\d{4}$/);
  // Arrivée en temps réel, sans recharger
  await expect(page.getByText("Nouvelle commande")).toBeVisible();
  const carte = page.getByRole("article", { name: `Commande ${code}` });
  await expect(carte).toBeVisible();
  await c.getByRole("link", { name: "Suivre ma commande" }).click();
  await expect(c.getByRole("status").filter({ hasText: "En attente" })).toBeVisible();

  await carte.getByRole("link").click();
  await expect(page.getByRole("link", { name: "Itinéraire" })).toHaveAttribute("href", "https://www.google.com/maps/dir/?api=1&destination=12.3412,-1.4727");
  await expect(page.locator(".etiq")).toContainText(code);
  await page.goBack();
  await carte.getByRole("button", { name: "Préparer" }).click();
  await expect(c.getByRole("status").filter({ hasText: "En préparation" })).toBeVisible({ timeout: 13_000 });
  await carte.getByRole("button", { name: "Expédier" }).click();
  await expect(c.getByRole("status").filter({ hasText: "Expédiée" })).toBeVisible({ timeout: 13_000 });
  await page.goto("/app");
  await expect(page.locator("[data-test=ca-jour]")).toHaveText(F("4 000 FCFA"));

  // Décocher : le plat disparaît
  await page.goto("/app/menu");
  await page.getByRole("switch", { name: /Riz gras/ }).click();
  await page.getByRole("button", { name: "Publier le menu" }).click();
  await expect(page.getByText("Le menu du jour est vide")).toBeVisible();
  await c.goto("/" + slug);
  await expect(c.getByText("Riz gras au poulet")).toBeHidden();
  await client.close();
});

test("2. double envoi : une seule commande", async ({ page, context }) => {
  const r = await creerResto("Double Appui");
  await autoriserPosition(context);
  await page.goto("/" + r.slug);
  await page.getByRole("button", { name: "Ajouter Alloco" }).click();
  await page.goto(`/${r.slug}/commander`);
  await remplir(page);
  await page.getByRole("button", { name: "Partager ma position" }).click();
  const b = page.getByRole("button", { name: /Envoyer la commande, / });
  await expect(b).toBeEnabled();
  await b.dblclick();
  await page.waitForURL(/suivi/);
  expect((await service.from("commandes").select("id").eq("restaurant_id", r.id)).data).toHaveLength(1);
  // Deux requêtes au même instant avec la même clé
  const corps = { slug: r.slug, cle: crypto.randomUUID(), nom: "Awa O", telephone: "76451230", quartier: "Karpala", lat: 12.3, lng: -1.5, precision: 5, manuelle: false, lignes: [{ plat_id: r.plats[0].id, quantite: 1, note: "" }] };
  const rep = await Promise.all([1, 2, 3].map(() => page.request.post("/api/commandes", { data: corps }).then((x) => x.json())));
  expect(new Set(rep.map((x) => x.jeton)).size).toBe(1);
  expect((await service.from("commandes").select("id").eq("restaurant_id", r.id)).data).toHaveLength(2);
});

test("3. prix modifié dans le navigateur : le total de la base est appliqué", async ({ page }) => {
  const r = await creerResto("Prix Sûr");
  const rep = await page.request.post("/api/commandes", { data: { slug: r.slug, cle: crypto.randomUUID(), nom: "Awa O", telephone: "76451230", quartier: "Karpala", lat: 12.3, lng: -1.5, precision: 5, manuelle: false, total: 1, lignes: [{ plat_id: r.plats[1].id, quantite: 2, note: "", prix: 1 }] } });
  expect(rep.status()).toBe(201);
  const { data } = await service.from("commandes").select("total").eq("restaurant_id", r.id).single();
  expect(data!.total).toBe(7000);
  // Le suivi ne donne ni le numéro ni la position du client
  const suivi = JSON.stringify(await (await page.request.get("/api/suivi/" + (await rep.json()).jeton)).json());
  for (const x of ["76451230", "12.3", "Awa", r.id]) expect(suivi).not.toContain(x);
});

test("4. position refusée : le point placé à la main suffit", async ({ page, context }) => {
  const r = await creerResto("Sans Gps");
  await context.clearPermissions();
  await page.goto("/" + r.slug);
  await page.getByRole("button", { name: "Ajouter Alloco" }).click();
  await page.goto(`/${r.slug}/commander`);
  await remplir(page);
  await page.getByRole("button", { name: "Partager ma position" }).click();
  await expect(page.getByText("Position non partagée")).toBeVisible();
  await expect(page.getByRole("button", { name: "Envoyer la commande" })).toBeDisabled();
  const carte = page.locator(".leaflet-container");
  await carte.scrollIntoViewIfNeeded();
  const b = (await carte.boundingBox())!;
  await page.mouse.move(b.x + 60, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + 150, b.y + 110, { steps: 8 }); await page.mouse.up();
  await expect(page.getByText("Point placé à la main")).toBeVisible();
  await page.getByRole("button", { name: "Confirmer ce point et envoyer" }).click();
  await page.waitForURL(/suivi/);
  const { data } = await service.from("commandes").select("position_manuelle, latitude, longitude, precision_m").eq("restaurant_id", r.id).single();
  expect(data!.position_manuelle).toBe(true); expect(data!.precision_m).toBeNull();
  expect(data!.latitude).not.toBe(12.3714);
});

test("4 bis. position peu précise : confirmation demandée", async ({ page, context }) => {
  test.setTimeout(80_000);
  const r = await creerResto("Peu Précis");
  await autoriserPosition(context, 120);
  await page.goto("/" + r.slug);
  await page.getByRole("button", { name: "Ajouter Alloco" }).click();
  await page.goto(`/${r.slug}/commander`);
  await remplir(page);
  await page.getByRole("button", { name: "Partager ma position" }).click();
  await expect(page.getByText("La position est approximative")).toBeVisible({ timeout: 25_000 });
  await expect(page.getByRole("button", { name: /Envoyer la commande/ })).toBeDisabled();
  await page.getByLabel("Le point est au bon endroit").check();
  await expect(page.getByRole("button", { name: /Envoyer la commande, / })).toBeEnabled();
});

test("5. le restaurant B n'ouvre pas une commande de A", async ({ page }) => {
  const [a, b] = await Promise.all([creerResto("Resto A"), creerResto("Resto B")]);
  await commander(a, [[0, 1]]);
  const { data } = await service.from("commandes").select("id").eq("restaurant_id", a.id).single();
  await entrer(page, b.tel);
  const rep = await page.goto("/app/commandes/" + data!.id);
  expect(await page.content()).not.toContain("Awa Ouédraogo");
  expect(rep!.status()).toBeLessThan(500);
  await page.goto("/app/plats/" + a.plats[0].id);
  await expect(page.getByLabel("Nom du plat")).toHaveCount(0);
  await page.goto("/admin"); await expect(page).toHaveURL(/\/app$/);
});

test("6 et 7. essai expiré, paiement, ID réutilisé, validation par l'administrateur", async ({ page, browser }) => {
  test.setTimeout(100_000);
  const [r, autre, adm] = await Promise.all([creerResto("Expiré"), creerResto("Autre"), creerAdmin()]);
  await service.from("restaurants").update({ acces_jusqu_au: new Date(Date.now() - 1000).toISOString() }).eq("id", r.id);
  await page.goto("/" + r.slug);
  await expect(page.getByText("Le menu n’est pas disponible pour le moment")).toBeVisible();
  await entrer(page, r.tel);
  await expect(page.getByRole("heading", { name: "Votre essai est terminé" })).toBeVisible();
  await page.goto("/app/plats"); await expect(page).toHaveURL(/\/app$/);
  await page.getByRole("link", { name: "Choisir une formule" }).click();
  await page.getByRole("radio", { name: /Mensuel/ }).check();
  await page.getByRole("link", { name: "S’abonner" }).click();
  const { data: p } = await service.from("parametres").select("*").single();
  await expect(page.locator("[data-test=ussd]")).toHaveText(`*144*10*${p!.numero_orange}*${p!.prix_mensuel}#`);
  await expect(page.getByRole("link", { name: "Composer" })).toHaveAttribute("href", `tel:*144*10*${p!.numero_orange}*${p!.prix_mensuel}%23`);
  const id = "PP" + suffixe().toUpperCase() + ".A1";
  await page.getByLabel("ID de la transaction").fill("  " + id.toLowerCase() + "x ");
  await page.getByRole("button", { name: "Valider mon paiement" }).click();
  await expect(page.getByRole("heading", { name: "Paiement en vérification" })).toBeVisible();
  await page.getByRole("link", { name: "Le corriger" }).click();
  await page.getByLabel("ID de la transaction").fill(id);
  await page.getByRole("button", { name: "Corriger l’identifiant" }).click();
  await expect(page.getByText(id, { exact: true })).toBeVisible();
  // Accès toujours fermé pendant la vérification ; même ID refusé ailleurs
  await page.goto("/app/menu"); await expect(page).toHaveURL(/\/app$/);
  expect((await autre.sb.rpc("declarer_paiement", { p_formule: "mensuel", p_transaction: id })).error?.code).toBe("23505");

  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } }), a = await ctx.newPage();
  await entrer(a, adm.tel);
  await expect(a).toHaveURL(/\/admin$/);
  await a.goto("/admin/paiements");
  await a.locator(".cmd", { hasText: id }).getByRole("link", { name: "Vérifier" }).click();
  await a.getByRole("button", { name: "Valider et activer le compte" }).click();
  await a.waitForURL(/admin\/restaurants\//);
  await expect(a.getByText("Actif", { exact: true })).toBeVisible();
  // Suspendre, puis réactiver
  await a.getByRole("button", { name: "Suspendre le restaurant" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Suspendre" }).click();
  await expect(a.getByRole("button", { name: "Réactiver le restaurant" })).toBeVisible();
  await page.goto("/" + r.slug); await expect(page.getByText("Ce menu n’existe pas")).toBeVisible();
  await a.getByRole("button", { name: "Réactiver le restaurant" }).click();
  await expect(a.getByRole("button", { name: "Suspendre le restaurant" })).toBeVisible();
  // Les chiffres affichés sont ceux de la base
  const mois = new Date().toISOString().slice(0, 7) + "-01";
  await a.goto("/admin");
  const affiche = Number((await a.locator("[data-test=revenus-mois]").innerText()).replace(/\D/g, ""));
  const { data: v } = await service.from("paiements").select("montant").eq("statut", "valide").gte("traite_le", mois);
  expect(affiche).toBe(v!.reduce((s, x) => s + x.montant, 0));

  await page.goto("/app/plats"); await expect(page.getByText("Riz gras au poulet")).toBeVisible();
  await page.goto("/app/abonnement"); await expect(page.getByText("Formule mensuelle active")).toBeVisible();
  await page.goto("/" + r.slug); await expect(page.getByRole("heading", { name: "Riz gras au poulet" })).toBeVisible();

  // Mot de passe oublié
  await page.context().clearCookies();
  await page.goto("/motdepasse"); await page.getByLabel("Numéro WhatsApp").fill(r.tel);
  await page.getByRole("button", { name: "Demander un nouveau mot de passe" }).click();
  await expect(page.getByText("Demande envoyée")).toBeVisible();
  await a.goto("/admin"); await a.getByRole("link", { name: /Expiré/ }).first().click();
  await expect(a.getByText("Mot de passe oublié")).toBeVisible();
  await a.getByRole("button", { name: "Nouveau mot de passe" }).click();
  const lien = await a.locator("[data-test=lien-mdp]").innerText();
  await page.goto(lien); await page.getByLabel("Nouveau mot de passe").fill("tout-nouveau-1"); await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Mot de passe changé")).toBeVisible();
  await page.goto(lien); await page.getByLabel("Nouveau mot de passe").fill("encore-un-autre"); await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Ce lien a expiré ou a déjà servi")).toBeVisible();
  await entrer(page, r.tel, "tout-nouveau-1");
  await ctx.close();
});

test("plat épuisé pendant la commande, puis réseau coupé, puis renvoi", async ({ page, context }) => {
  const r = await creerResto("Imprévus");
  await autoriserPosition(context);
  await page.goto("/" + r.slug);
  await page.getByRole("button", { name: "Ajouter Alloco" }).click();
  await page.getByRole("button", { name: "Ajouter Poulet braisé" }).click();
  await page.goto(`/${r.slug}/commander`);
  await remplir(page);
  await page.getByRole("button", { name: "Partager ma position" }).click();
  await service.from("menu_du_jour").update({ epuise: true }).eq("plat_id", r.plats[1].id);
  await page.getByRole("button", { name: /Envoyer la commande, / }).click();
  await expect(page.getByText("Poulet braisé : plus disponible")).toBeVisible();
  await page.getByRole("button", { name: "Retirer et continuer" }).click();
  await page.route("**/api/commandes", (x) => x.abort());
  await page.getByRole("button", { name: /Envoyer la commande, / }).click();
  await expect(page.getByText("La commande n’est pas partie")).toBeVisible();
  await expect(page.getByLabel("Nom complet")).toHaveValue("Awa Ouédraogo");
  await page.unroute("**/api/commandes");
  await page.getByRole("button", { name: "Renvoyer la commande" }).click();
  await page.waitForURL(/suivi/);
  const { data } = await service.from("commandes").select("total").eq("restaurant_id", r.id);
  expect(data).toEqual([{ total: 500 }]);
});

test("fermé : menu visible, commande bloquée ; annulation avec motif visible du client", async ({ page, browser }) => {
  const r = await creerResto("Horaires");
  const c = await commander(r, [[0, 1]]);
  const h = (d: number) => new Date(Date.now() + d * 3_600_000).toISOString().slice(11, 16);
  await service.from("restaurants").update({ ouverture: h(2), fermeture: h(4) }).eq("id", r.id);
  await page.goto("/" + r.slug);
  await expect(page.getByText("Commandes fermées")).toBeVisible();
  await expect(page.getByText(/Il ouvre à/)).toBeVisible();
  await page.getByRole("button", { name: "Ajouter Alloco" }).click();
  await page.goto(`/${r.slug}/panier`);
  await expect(page.getByRole("button", { name: "Commandes fermées" })).toBeDisabled();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 } }), a = await ctx.newPage();
  await entrer(a, r.tel);
  await a.goto("/app/commandes");
  await a.getByRole("button", { name: "Refuser" }).click();
  await expect(a.getByRole("dialog").getByRole("button", { name: "Refuser" })).toBeDisabled();
  await a.getByRole("button", { name: "Client injoignable" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Refuser" }).click();
  await expect(a.getByText("Annulée", { exact: true })).toBeVisible();
  await page.goto("/suivi/" + c.jeton);
  await expect(page.getByText("Client injoignable")).toBeVisible();
  await ctx.close();
});
