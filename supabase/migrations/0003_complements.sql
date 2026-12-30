-- Compléments au schéma du cahier des charges.

-- ---------- Liens réservés : on ajoute les pages créées depuis ----------
create or replace function creer_restaurant(p_nom text, p_slug text, p_telephone text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if p_slug in ('admin','api','app','connexion','inscription','motdepasse','suivi','tarifs','aide','contact','restaurant','confidentialite') then
    raise exception 'LIEN_RESERVE';
  end if;
  insert into profils (id) values (auth.uid()) on conflict do nothing;
  insert into restaurants (proprietaire_id, nom, slug, telephone, acces_jusqu_au)
  select auth.uid(), trim(p_nom), p_slug, p_telephone, now() + make_interval(days => jours_essai) from parametres
  returning id into v_id;
  return v_id;
end $$;

-- ---------- Menu du jour ----------
-- Publie en une fois : la liste donnée devient le menu du jour, les plats épuisés le restent.
create function publier_menu(p_plats uuid[]) returns int
language plpgsql security definer set search_path = public as $$
declare r uuid := mon_restaurant(); n int;
begin
  if r is null or not restaurant_actif(r) then raise exception 'ABONNEMENT_REQUIS'; end if;
  delete from menu_du_jour where restaurant_id = r and jour = current_date and not (plat_id = any (p_plats));
  insert into menu_du_jour (restaurant_id, plat_id)
  select r, id from plats where restaurant_id = r and not archive and id = any (p_plats)
  on conflict do nothing;
  select count(*) into n from menu_du_jour where restaurant_id = r and jour = current_date;
  return n;
end $$;

-- ---------- Paiements ----------
-- Fin d'accès obtenue par chaque paiement : sert à compter les abonnés mois par mois.
alter table paiements add column fin_acces timestamptz;

create or replace function traiter_paiement(p_id uuid, p_valide boolean, p_motif text default null) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare p paiements; v_fin timestamptz;
begin
  if not est_admin() then raise exception 'INTERDIT'; end if;
  if not p_valide and coalesce(trim(p_motif), '') = '' then raise exception 'MOTIF_REQUIS'; end if;
  update paiements set statut = case when p_valide then 'valide' else 'refuse' end::statut_paiement,
    motif_refus = case when not p_valide then trim(p_motif) end, traite_le = now(), traite_par = auth.uid()
  where id = p_id and statut = 'attente' returning * into p;
  if p.id is null then raise exception 'PAIEMENT_DEJA_TRAITE'; end if;
  if p_valide then
    -- Les jours restants ne sont jamais perdus.
    update restaurants set formule = p.formule,
      acces_jusqu_au = greatest(now(), acces_jusqu_au)
        + case p.formule when 'annuel' then interval '1 year' else interval '1 month' end
    where id = p.restaurant_id returning acces_jusqu_au into v_fin;
    update paiements set fin_acces = v_fin where id = p.id;
  end if;
  return v_fin;
end $$;

-- Corriger l'identifiant tant que le paiement n'est pas traité.
create function corriger_paiement(p_transaction text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update paiements set transaction_id = upper(regexp_replace(p_transaction, '\s', '', 'g'))
  where restaurant_id = mon_restaurant() and statut = 'attente';
  if not found then raise exception 'PAIEMENT_DEJA_TRAITE'; end if;
end $$;

-- Appelée par le serveur, après contrôle de est_admin() avec la session.
create function offrir_jours(p_restaurant uuid, p_jours int) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v_fin timestamptz; v_formule formule;
begin
  if p_jours not between 1 and 366 then raise exception 'CHAMP_MANQUANT'; end if;
  update restaurants set acces_jusqu_au = greatest(now(), acces_jusqu_au) + make_interval(days => p_jours)
  where id = p_restaurant returning acces_jusqu_au, formule into v_fin, v_formule;
  if v_formule <> 'essai' then
    update paiements set fin_acces = v_fin where id = (
      select id from paiements where restaurant_id = p_restaurant and statut = 'valide' order by traite_le desc limit 1);
  end if;
  return v_fin;
end $$;

-- ---------- Mot de passe oublié ----------
create table demandes_mdp (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null unique references restaurants (id) on delete cascade,
  created_at timestamptz not null default now()
);
-- On ne garde que l'empreinte du jeton. Un lien sert une fois, pendant 1 heure.
create table liens_mdp (
  empreinte text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  expire_le timestamptz not null default now() + interval '1 hour'
);

create function consommer_lien_mdp(p_empreinte text) returns uuid
language sql security definer set search_path = public as $$
  delete from liens_mdp where empreinte = p_empreinte and expire_le > now() returning user_id
$$;

-- ---------- Limite des essais par adresse IP ----------
create table limites (
  cle text primary key,
  debut timestamptz not null default now(),
  nb int not null default 1
);
-- Vrai si l'action est permise. L'adresse IP arrive déjà hachée.
create function consommer_limite(p_cle text, p_max int, p_secondes int) returns boolean
language sql security definer set search_path = public as $$
  insert into limites as l (cle) values (p_cle)
  on conflict (cle) do update set
    nb = case when l.debut < now() - make_interval(secs => p_secondes) then 1 else l.nb + 1 end,
    debut = case when l.debut < now() - make_interval(secs => p_secondes) then now() else l.debut end
  returning nb <= p_max
$$;

-- ---------- Statistiques ----------
-- Le chiffre d'affaires compte seulement les commandes expédiées, au jour de la commande.
create function stats_restaurant() returns jsonb
language sql stable security definer set search_path = public as $$
  with r as (select mon_restaurant() as id),
  c as (select c.* from commandes c, r where c.restaurant_id = r.id and c.jour > current_date - 30),
  e as (select * from c where statut = 'expediee'),
  l as (select l.*, e.jour from commande_lignes l join e on e.id = l.commande_id where e.jour > current_date - 7)
  select jsonb_build_object(
    'ca_jour', (select coalesce(sum(total), 0) from e where jour = current_date),
    'ca_hier', (select coalesce(sum(total), 0) from e where jour = current_date - 1),
    'commandes', (select count(*) from c where jour = current_date and statut <> 'annulee'),
    'expediees', (select count(*) from e where jour = current_date),
    'heures_ca', (select jsonb_agg(jsonb_build_object('h', h, 'v',
        (select coalesce(sum(total), 0) from e where jour = current_date and extract(hour from created_at) = h)) order by h)
      from generate_series(0, 23) h),
    'jours_ca', (select jsonb_agg(jsonb_build_object('j', j::date, 'v',
        (select coalesce(sum(total), 0) from e where e.jour = j::date)) order by j)
      from generate_series(current_date - 29, current_date, interval '1 day') j),
    'heures_nb', (select jsonb_agg(jsonb_build_object('h', h, 'v',
        (select count(*) from c where jour = current_date and statut <> 'annulee' and extract(hour from created_at) = h)) order by h)
      from generate_series(0, 23) h),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('c', categorie, 'v', v) order by v desc), '[]')
      from (select categorie, sum(prix * quantite) v from l group by 1) x),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('nom', nom, 'n', n, 'photo', photo) order by n desc, nom), '[]')
      from (select l.nom, sum(l.quantite) n, max(p.photo_url) photo
            from l left join plats p on p.id = l.plat_id group by l.nom order by 2 desc, 1 limit 5) x)
  )
$$;

create function stats_admin() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not est_admin() then raise exception 'INTERDIT'; end if;
  return (
    with m as (select g::date as debut, (g + interval '1 month') as fin
      from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') g),
    actifs as (select * from restaurants where not suspendu and acces_jusqu_au > now())
    select jsonb_build_object(
      'revenus', (select jsonb_agg(jsonb_build_object('mois', debut, 'v',
          (select coalesce(sum(montant), 0) from paiements where statut = 'valide' and traite_le >= debut and traite_le < fin)) order by debut) from m),
      'abonnes_mois', (select jsonb_agg(jsonb_build_object('mois', debut, 'v',
          case when fin > now() then (select count(*) from actifs where formule <> 'essai')
          else (select count(distinct restaurant_id) from paiements where statut = 'valide' and traite_le < fin and fin_acces >= fin) end) order by debut) from m),
      'mensuel', (select count(*) from actifs where formule = 'mensuel'),
      'annuel', (select count(*) from actifs where formule = 'annuel'),
      'essai', (select count(*) from actifs where formule = 'essai'),
      'expires', (select count(*) from restaurants where not suspendu and acces_jusqu_au <= now())
    ));
end $$;

-- ---------- Données personnelles ----------
create function purger_donnees() returns void
language sql security definer set search_path = public as $$
  update commandes set client_nom = null, client_telephone = null, latitude = null, longitude = null, precision_m = null
  where created_at < now() - interval '90 days'
    and (client_nom is not null or client_telephone is not null or latitude is not null or longitude is not null);
  delete from limites where debut < now() - interval '1 day';
  delete from liens_mdp where expire_le < now();
$$;

create extension if not exists pg_cron;
select cron.schedule('monmenu-purge', '20 3 * * *', 'select public.purger_donnees()');

-- ---------- Sécurité ----------
alter table demandes_mdp enable row level security;
alter table liens_mdp enable row level security;
alter table limites enable row level security;
revoke all on demandes_mdp, liens_mdp, limites from anon, authenticated;
grant all on demandes_mdp, liens_mdp, limites to service_role;
grant select on demandes_mdp to authenticated;
create policy lire on demandes_mdp for select to authenticated using (est_admin());

revoke execute on function publier_menu(uuid[]), corriger_paiement(text), offrir_jours(uuid, int), consommer_lien_mdp(text),
  consommer_limite(text, int, int), stats_restaurant(), stats_admin(), purger_donnees() from public, anon, authenticated;
grant execute on function publier_menu(uuid[]), corriger_paiement(text), stats_restaurant(), stats_admin() to authenticated;
grant execute on function offrir_jours(uuid, int), consommer_lien_mdp(text), consommer_limite(text, int, int) to service_role;
