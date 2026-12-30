# MonMenu

Menu du jour et commande en ligne pour les restaurants du Burkina Faso. Next.js et Supabase.

## Lancer sur votre ordinateur

Il faut Node.js 22 ou plus.

1. `npm install`
2. Copier `.env.example` en `.env.local` et remplir les valeurs (Supabase : Project Settings, API).
3. `npm run dev`, puis ouvrir http://localhost:3000

`.env.local` contient la clé `service_role`. Elle donne tous les droits sur la base : ne la mettez jamais sur GitHub.

## Installer la base

Dans l'éditeur SQL de Supabase, exécuter une seule fois et dans l'ordre les quatre fichiers de `supabase/migrations/` :

| Fichier | Contenu |
|---|---|
| `0001_schema.sql` | Le SQL du cahier des charges, sans changement |
| `0002_supabase.sql` | Temps réel et stockage des photos |
| `0003_complements.sql` | Publication du menu, statistiques, limites par IP, mot de passe oublié, purge à 90 jours |
| `0004_vitrine.sql` | Choix du restaurant : montrer ou non ses plats sur la page « Plats du jour » |

Ensuite, dans Authentication :

- laisser le fournisseur **Email** actif : les comptes utilisent un e-mail technique invisible, car Supabase demande un fournisseur de SMS pour la connexion par téléphone ;
- **désactiver les inscriptions publiques** (« Allow new users to sign up »). L'application crée les comptes elle-même ;
- mettre 8 caractères au minimum pour les mots de passe.

## Créer l'administrateur

1. Dans Authentication, Users, « Add user » : e-mail `226XXXXXXXX@telephone.invalid` (votre numéro à la place des X), un mot de passe, et « Auto Confirm User ».
2. Copier l'identifiant du compte, puis dans l'éditeur SQL : `insert into profils (id, role) values ('<id du compte>', 'admin');`
3. Se connecter sur `/connexion` avec le numéro et le mot de passe.

## Mettre en ligne

Sur Vercel : importer le dépôt, puis ajouter les cinq variables de `.env.example`.

- `NEXT_PUBLIC_SITE_URL` : l'adresse finale, en `https://`. La position ne marche pas sans HTTPS.
- `NEXT_PUBLIC_TUILES_URL` : un fond de carte avec clé (MapTiler, par exemple). Sans elle, la carte reste vide en production. Limitez la clé à votre domaine chez le fournisseur.
- Sur un autre hébergeur que Vercel, le proxy devant Next.js doit écrire lui-même l'en-tête `X-Real-IP`, sinon les limites par adresse IP peuvent être contournées.

## Tests

Ils tournent sur un Supabase local (Docker), jamais sur la vraie base.

1. `npm run db:local`, puis mettre dans le terminal les variables affichées par `npx supabase status -o env`
2. `npm run test:sql` : 84 contrôles de la base
3. `npm run build`, puis `npm run test:e2e` : parcours complets et tous les écrans à 320, 390, 820 et 1366 px
4. `node tests/performance.mjs http://localhost:3000/<lien>` : temps d'affichage et poids de la page de menu

## À savoir

- Les 10 commandes par heure et par adresse IP viennent du cahier des charges. Sur mobile, beaucoup de clients peuvent partager la même adresse IP. Si des commandes sont refusées à tort, augmentez ce nombre dans `app/api/commandes/route.ts`.
- Le menu est lié à la date : à minuit, il se vide. Un restaurant ouvert après minuit doit publier le menu du nouveau jour.
- La page `/plats-du-jour` et la section « Au menu aujourd’hui » de l’accueil montrent les menus publiés par tous les restaurants actifs. Les plats épuisés et les restaurants suspendus ou expirés n’y sont pas. Chaque restaurant peut se retirer dans ses réglages (« Montrer mes plats sur MonMenu », actif par défaut) ; son propre lien continue de marcher.
