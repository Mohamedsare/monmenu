// Contrôles de la base : droits, prix, doublons, double appui, paiement, expiration.
// Tout se passe dans une transaction annulée à la fin : rien n'est gardé.
import pg from "pg";
const URL_BASE = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const db = new pg.Client({ connectionString: URL_BASE });
await db.connect();
let ok = 0, ko = 0;
const test = (nom, v) => { if (v) ok++; else { ko++; console.error("ÉCHEC  " + nom); } };
const q = (t, p) => db.query(t, p).then((r) => r.rows);
const un = async (t, p) => Object.values((await q(t, p))[0] ?? {})[0];
async function role(r, id) { await db.query("reset role"); if (r) { await db.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: id, role: r })]); await db.query(`set local role ${r}`); } else await db.query("select set_config('request.jwt.claims','',true)"); }
async function refuse(nom, motif, t, p) {
  await db.query("savepoint s");
  try { const r = await db.query(t, p); if (motif === "RIEN") test(nom, r.rowCount === 0); else { test(nom + " (accepté à tort)", false); } }
  catch (e) { test(`${nom} (${e.code} ${e.message})`, motif !== "RIEN" && (e.code === motif || e.message.includes(motif))); }
  await db.query("rollback to savepoint s");
}
await db.query("begin");
try {
  const [A, B, ADM] = ["a", "b", "c"].map((x) => `00000000-0000-4000-8000-00000000000${x}`);
  for (const id of [A, B, ADM]) await q("insert into auth.users (id, email, aud, role) values ($1, $2, 'authenticated', 'authenticated')", [id, `${id}@t.invalid`]);
  await q("insert into profils (id, role) values ($1, 'admin')", [ADM]);
  await role("authenticated", A);
  const ra = await un("select creer_restaurant('Resto A', 'testsqla', '+22670000001')");
  await refuse("lien réservé", "LIEN_RESERVE", "select creer_restaurant('X', 'admin', '+22670000001')");
  await role("authenticated", B);
  await refuse("lien déjà pris", "23505", "select creer_restaurant('Resto B', 'testsqla', '+22670000002')");
  const rb = await un("select creer_restaurant('Resto B', 'testsqlb', '+22670000002')");
  await role();
  test("essai de 3 jours", (await un("select round(extract(epoch from acces_jusqu_au - now())/86400) from restaurants where id=$1", [ra])) == (await un("select jours_essai from parametres")));
  await q("update restaurants set ouverture='00:00', fermeture='00:00' where id = any($1)", [[ra, rb]]);

  await role("authenticated", A);
  const p1 = await un("insert into plats (restaurant_id, nom, prix) values ($1,'Riz',2000) returning id", [ra]);
  const p2 = await un("insert into plats (restaurant_id, nom, prix, categorie) values ($1,'Jus',500,'boisson') returning id", [ra]);
  test("publier 2 plats", (await un("select publier_menu($1)", [[p1, p2]])) === 2);
  test("plats visibles sur MonMenu par défaut", (await un("select vitrine from restaurants where id=$1", [ra])) === true);
  // A reste masqué pour toute la suite : son lien doit continuer à prendre des commandes.
  test("A masque ses plats", (await un("update restaurants set vitrine=false where id=$1 returning vitrine", [ra])) === false);
  await role("authenticated", B);
  const pb = await un("insert into plats (restaurant_id, nom, prix) values ($1,'Poulet',3000) returning id", [rb]);
  test("B ne publie pas les plats de A", (await un("select publier_menu($1)", [[p1]])) === 0);
  test("B ne lit pas les plats de A", (await un("select count(*) from plats where restaurant_id=$1", [ra])) === "0");
  test("B ne lit pas le menu de A", (await un("select count(*) from menu_du_jour where restaurant_id=$1", [ra])) === "0");
  test("B ne lit pas le restaurant A", (await un("select count(*) from restaurants where id=$1", [ra])) === "0");
  await refuse("B ne modifie pas un plat de A", "RIEN", "update plats set prix=1 where id=$1", [p1]);
  await refuse("B ne change pas la visibilité de A", "RIEN", "update restaurants set vitrine=true where id=$1", [ra]);
  await refuse("B n'ajoute pas chez A", "42501", "insert into plats (restaurant_id, nom, prix) values ($1,'Faux',1)", [ra]);
  await refuse("B ne donne pas son plat à A", "42501", "update plats set restaurant_id=$1 where id=$2", [ra, pb]);
  await refuse("B ne supprime pas de plat", "42501", "delete from plats where id=$1", [pb]);
  for (const c of ["acces_jusqu_au=now()+interval '1 year'", "formule='annuel'", "suspendu=false", "slug='autre'"]) await refuse(`B ne change pas ${c.split("=")[0]}`, "42501", `update restaurants set ${c} where id=$1`, [rb]);
  await refuse("B ne change pas les prix de l'abonnement", "RIEN", "update parametres set prix_mensuel=1");
  await refuse("B ne se nomme pas admin", "42501", "update profils set role='admin' where id=$1", [B]);
  await refuse("B n'appelle pas passer_commande", "42501", "select passer_commande('testsqla', gen_random_uuid(), 'x','+22670000001','q',1,1,1,false,'[]')");
  await refuse("B n'offre pas de jours", "42501", "select offrir_jours($1, 30)", [rb]);
  await refuse("B ne lit pas les stats admin", "INTERDIT", "select stats_admin()");
  for (const t of ["liens_mdp", "limites"]) await refuse(`B ne lit pas ${t}`, "42501", `select * from ${t}`);
  await role("anon");
  for (const t of ["restaurants", "plats", "commandes", "menu_du_jour", "paiements", "parametres", "demandes_mdp", "liens_mdp"]) await refuse(`anonyme ne lit pas ${t}`, "42501", `select * from ${t}`);
  for (const f of ["purger_donnees()", "stats_restaurant()", "consommer_limite('x',1,1)", "publier_menu('{}')"]) await refuse(`anonyme n'appelle pas ${f}`, "42501", `select ${f}`);

  await role("service_role");
  const passer = (cle, lignes, tel = "+22676000000", slug = "testsqla", lat = 12.3) => ["select * from passer_commande($1,$2,'Awa O',$3,'Karpala',$4,-1.4,6,false,$5)", [slug, cle, tel, lat, JSON.stringify(lignes)]];
  const K = "11111111-1111-4111-8111-111111111111";
  const [c1] = await q(...passer(K, [{ plat_id: p1, quantite: 2, note: "sans piment", prix: 1 }, { plat_id: p2, quantite: 1 }]));
  test("total de la base, pas du téléphone", c1.total === 4500);
  test("code à 4 chiffres", /^\d{4}$/.test(c1.code));
  const [c1b] = await q(...passer(K, [{ plat_id: p1, quantite: 2 }]));
  test("même clé, même commande", c1b.jeton === c1.jeton && (await un("select count(*) from commandes where restaurant_id=$1", [ra])) === "1");
  const k = () => crypto.randomUUID();
  await refuse("panier vide", "PANIER_VIDE", ...passer(k(), []));
  await refuse("quantité négative", "PLAT_INDISPONIBLE", ...passer(k(), [{ plat_id: p1, quantite: -2 }]));
  await refuse("plat d'un autre restaurant", "PLAT_INDISPONIBLE", ...passer(k(), [{ plat_id: pb, quantite: 1 }]));
  await refuse("position manquante", "CHAMP_MANQUANT", ...passer(k(), [{ plat_id: p1, quantite: 1 }], undefined, undefined, null));
  await q("update menu_du_jour set epuise=true where plat_id=$1", [p2]);
  await refuse("plat épuisé", "PLAT_INDISPONIBLE", ...passer(k(), [{ plat_id: p2, quantite: 1 }]));
  await q("update restaurants set prend_commandes=false where id=$1", [ra]);
  await refuse("restaurant fermé", "RESTAURANT_FERME", ...passer(k(), [{ plat_id: p1, quantite: 1 }]));
  await q("update restaurants set prend_commandes=true, suspendu=true where id=$1", [ra]);
  await refuse("restaurant suspendu", "RESTAURANT_INDISPONIBLE", ...passer(k(), [{ plat_id: p1, quantite: 1 }]));
  await q("update restaurants set suspendu=false where id=$1", [ra]);
  for (let i = 0; i < 4; i++) await q(...passer(k(), [{ plat_id: p1, quantite: 1 }]));
  await refuse("plus de 5 en 10 minutes", "TROP_DE_COMMANDES", ...passer(k(), [{ plat_id: p1, quantite: 1 }]));
  test("codes du jour différents", (await un("select count(distinct code) = count(*) from commandes where restaurant_id=$1", [ra])) === true);

  const id = await un("select id from commandes where jeton=$1", [c1.jeton]);
  await role("authenticated", B);
  test("B ne lit pas les commandes de A", (await un("select count(*) from commandes")) === "0" && (await un("select count(*) from commande_lignes")) === "0");
  await refuse("B n'avance pas une commande de A", "ETAT_DEJA_CHANGE", "select avancer_commande($1,'attente')", [id]);
  await refuse("B n'annule pas une commande de A", "COMMANDE_INTROUVABLE", "select annuler_commande($1,'x')", [id]);
  await role("authenticated", A);
  await refuse("A ne modifie pas un total", "42501", "update commandes set total=1 where id=$1", [id]);
  test("préparer", (await un("select avancer_commande($1,'attente')", [id])) === "preparation");
  await refuse("double appui sur Préparer", "ETAT_DEJA_CHANGE", "select avancer_commande($1,'attente')", [id]);
  test("pas de chiffre d'affaires avant l'expédition", (await un("select (stats_restaurant()->>'ca_jour')::int")) === 0);
  test("expédier", (await un("select avancer_commande($1,'preparation')", [id])) === "expediee");
  test("chiffre d'affaires", (await un("select (stats_restaurant()->>'ca_jour')::int")) === 4500);
  test("catégories = total", (await un("select sum((x->>'v')::int)::int from jsonb_array_elements(stats_restaurant()->'categories') x")) === 4500);
  await refuse("annuler sans motif", "MOTIF_REQUIS", "select annuler_commande($1,' ')", [id]);
  await q("select annuler_commande($1,'Erreur')", [id]);
  test("annulée après expédition : sort du chiffre", (await un("select (stats_restaurant()->>'ca_jour')::int")) === 0);

  const pay = await un("select declarer_paiement('mensuel',' pp26 1230.1204 ')");
  test("montant et ID nettoyés", (await un("select montant||transaction_id from paiements where id=$1", [pay])) === `${await un("select prix_mensuel from parametres")}PP261230.1204`);
  await refuse("un seul paiement en attente", "23505", "select declarer_paiement('annuel','AUTRE12345')");
  await refuse("A ne valide pas son paiement", "INTERDIT", "select traiter_paiement($1,true)", [pay]);
  await refuse("A ne modifie pas son paiement", "42501", "update paiements set statut='valide' where id=$1", [pay]);
  await role("authenticated", B);
  await refuse("ID déjà utilisé", "23505", "select declarer_paiement('mensuel','PP261230.1204')");
  test("B ne lit pas les paiements de A", (await un("select count(*) from paiements")) === "0");
  await role("authenticated", ADM);
  test("l'admin ne lit pas les commandes", (await un("select count(*) from commandes")) === "0" && (await un("select count(*) from commande_lignes")) === "0");
  await refuse("refus sans motif", "MOTIF_REQUIS", "select traiter_paiement($1,false)", [pay]);
  const avant = await un("select (stats_admin()->'revenus'->5->>'v')::int");
  test("validation : jours restants ajoutés", (await un("select traiter_paiement($1,true) = now() + make_interval(days=>(select jours_essai from parametres)) + interval '1 month'", [pay])) === true);
  test("revenus du mois", (await un("select (stats_admin()->'revenus'->5->>'v')::int")) - avant === (await un("select prix_mensuel from parametres")));
  await refuse("paiement déjà traité", "PAIEMENT_DEJA_TRAITE", "select traiter_paiement($1,true)", [pay]);
  await role();
  test("abonnés : mois en cours = état réel", (await un("select count(*)::int from restaurants where formule<>'essai' and not suspendu and acces_jusqu_au>now()")) >= 1);

  await q("update restaurants set acces_jusqu_au=now()-interval '1 day' where id=$1", [ra]);
  await role("service_role");
  await refuse("accès expiré : pas de commande", "RESTAURANT_INDISPONIBLE", ...passer(k(), [{ plat_id: p1, quantite: 1 }], "+22676000009"));
  await role("authenticated", A);
  test("expiré : les plats sont toujours là", (await un("select count(*) from plats")) === "2");
  await refuse("expiré : pas de publication", "ABONNEMENT_REQUIS", "select publier_menu($1)", [[p1]]);
  await refuse("expiré : pas d'ajout de plat", "42501", "insert into plats (restaurant_id, nom, prix) values ($1,'Non',1)", [ra]);
  await role();
  await q("update commandes set created_at=now()-interval '91 days' where id=$1", [id]);
  await q("select purger_donnees()");
  const [e] = await q("select client_nom, client_telephone, latitude, longitude, total from commandes where id=$1", [id]);
  test("purge à 90 jours", e.client_nom === null && e.client_telephone === null && e.latitude === null && e.longitude === null && e.total === 4500);
  test("les commandes récentes ne sont pas purgées", (await un("select count(*) from commandes where restaurant_id=$1 and client_nom is not null", [ra])) === "4");
  test("limite : 2 permis, le 3e refusé", (await un("select consommer_limite('t',2,60)")) && (await un("select consommer_limite('t',2,60)")) && !(await un("select consommer_limite('t',2,60)")));
  await q("insert into liens_mdp values ('h',$1)", [A]);
  test("lien de mot de passe à usage unique", (await un("select consommer_lien_mdp('h')")) === A && (await un("select consommer_lien_mdp('h')")) === null);
  await q("insert into liens_mdp values ('v',$1, now()-interval '1 minute')", [A]);
  test("lien de mot de passe expiré", (await un("select consommer_lien_mdp('v')")) === null);
  test("purge planifiée", (await un("select count(*) from cron.job where jobname='monmenu-purge'")) === "1");
} finally { await db.query("rollback"); await db.end(); }
console.log(`${ok} contrôles réussis, ${ko} en échec`);
process.exit(ko ? 1 : 0);
