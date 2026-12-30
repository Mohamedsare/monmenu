create type role_compte as enum ('restaurant', 'admin');
create type formule as enum ('essai', 'mensuel', 'annuel');
create type categorie as enum ('plat', 'accompagnement', 'boisson');
create type statut_commande as enum ('attente', 'preparation', 'expediee', 'annulee');
create type statut_paiement as enum ('attente', 'valide', 'refuse');

create table profils (
  id uuid primary key references auth.users (id) on delete cascade,
  role role_compte not null default 'restaurant',
  created_at timestamptz not null default now()
);

create table parametres (
  id boolean primary key default true check (id),
  prix_mensuel int not null default 6000 check (prix_mensuel > 0),
  prix_annuel int not null default 60000 check (prix_annuel > 0),
  jours_essai int not null default 3 check (jours_essai >= 0),
  numero_orange text not null default '64712044' check (numero_orange ~ '^\d{8}$')
);
insert into parametres default values;

create table restaurants (
  id uuid primary key default gen_random_uuid(),
  proprietaire_id uuid not null unique references auth.users (id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]{3,40}$'),
  telephone text not null check (telephone ~ '^\+226\d{8}$'),
  ville text not null default '',
  quartier text not null default '',
  logo_url text,
  ouverture time not null default '10:00',
  fermeture time not null default '22:00',
  prend_commandes boolean not null default true,
  suspendu boolean not null default false,
  formule formule not null default 'essai',
  acces_jusqu_au timestamptz not null,
  created_at timestamptz not null default now()
);

create table plats (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 80),
  description text not null default '' check (char_length(description) <= 300),
  prix int not null check (prix between 0 and 1000000),
  categorie categorie not null default 'plat',
  photo_url text,
  archive boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, restaurant_id)
);
create index on plats (restaurant_id) where not archive;

-- Un plat est au menu d'un jour donné si une ligne existe ici.
create table menu_du_jour (
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  jour date not null default current_date,
  plat_id uuid not null,
  epuise boolean not null default false,
  primary key (restaurant_id, jour, plat_id),
  foreign key (plat_id, restaurant_id) references plats (id, restaurant_id) on delete cascade
);

-- Nom, téléphone et position sont vidés 90 jours après la commande (voir 10.4).
create table commandes (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  jour date not null default current_date,
  code char(4) not null check (code ~ '^\d{4}$'),
  jeton uuid not null unique default gen_random_uuid(),
  cle_envoi uuid not null unique,
  client_nom text check (char_length(client_nom) between 2 and 80),
  client_telephone text check (client_telephone ~ '^\+226\d{8}$'),
  client_quartier text not null check (char_length(client_quartier) between 2 and 80),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  precision_m int,
  position_manuelle boolean not null default false,
  total int not null,
  statut statut_commande not null default 'attente',
  motif_annulation text,
  created_at timestamptz not null default now(),
  preparee_le timestamptz,
  expediee_le timestamptz,
  annulee_le timestamptz,
  unique (restaurant_id, jour, code)
);
create index on commandes (restaurant_id, created_at desc);

-- Nom et prix sont copiés : modifier un plat ne change pas les anciennes commandes.
create table commande_lignes (
  id bigint generated always as identity primary key,
  commande_id uuid not null references commandes (id) on delete cascade,
  plat_id uuid references plats (id) on delete set null,
  nom text not null,
  categorie categorie not null,
  prix int not null,
  quantite int not null check (quantite between 1 and 50),
  note text not null default '' check (char_length(note) <= 200)
);
create index on commande_lignes (commande_id);

create table paiements (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  formule formule not null check (formule <> 'essai'),
  montant int not null,
  transaction_id text not null check (char_length(transaction_id) between 6 and 40),
  statut statut_paiement not null default 'attente',
  motif_refus text,
  created_at timestamptz not null default now(),
  traite_le timestamptz,
  traite_par uuid references auth.users (id)
);
-- Un même identifiant ne peut jamais servir deux fois, sauf s'il a été refusé.
create unique index on paiements (transaction_id) where statut <> 'refuse';
create unique index on paiements (restaurant_id) where statut = 'attente';

-- ---------- Fonctions ----------
create function est_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profils where id = auth.uid() and role = 'admin')
$$;

create function mon_restaurant() returns uuid
language sql stable security definer set search_path = public as $$
  select id from restaurants where proprietaire_id = auth.uid()
$$;

-- Accès ouvert : ni suspendu, ni expiré.
create function restaurant_actif(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from restaurants where id = r and not suspendu and acces_jusqu_au > now())
$$;

create function creer_restaurant(p_nom text, p_slug text, p_telephone text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if p_slug in ('admin','api','app','connexion','inscription','motdepasse','suivi','tarifs','aide','contact','restaurant') then
    raise exception 'LIEN_RESERVE';
  end if;
  insert into profils (id) values (auth.uid()) on conflict do nothing;
  insert into restaurants (proprietaire_id, nom, slug, telephone, acces_jusqu_au)
  select auth.uid(), trim(p_nom), p_slug, p_telephone, now() + make_interval(days => jours_essai) from parametres
  returning id into v_id;
  return v_id;
end $$;

-- p_lignes : [{"plat_id": "...", "quantite": 2, "note": "sans piment"}]
create function passer_commande(
  p_slug text, p_cle uuid, p_nom text, p_telephone text, p_quartier text,
  p_lat double precision, p_lng double precision, p_precision int, p_manuelle boolean, p_lignes jsonb
) returns table (jeton uuid, code char(4), total int)
language plpgsql security definer set search_path = public as $$
declare r restaurants; v_id uuid; v_total int; v_nb int; v_code char(4); v_h time := localtime;
begin
  if p_nom is null or p_telephone is null or p_lat is null or p_lng is null then raise exception 'CHAMP_MANQUANT'; end if;
  -- Renvoi du même formulaire (réseau lent) : on rend la commande déjà créée.
  return query select c.jeton, c.code, c.total from commandes c where c.cle_envoi = p_cle;
  if found then return; end if;

  select * into r from restaurants where slug = p_slug;
  if r.id is null or not restaurant_actif(r.id) then raise exception 'RESTAURANT_INDISPONIBLE'; end if;
  if not r.prend_commandes
     or (r.ouverture < r.fermeture and v_h not between r.ouverture and r.fermeture)
     or (r.ouverture > r.fermeture and v_h between r.fermeture and r.ouverture)
  then raise exception 'RESTAURANT_FERME'; end if;

  if (select count(*) from commandes c where c.restaurant_id = r.id and c.client_telephone = p_telephone
      and c.created_at > now() - interval '10 minutes') >= 5 then raise exception 'TROP_DE_COMMANDES'; end if;

  if jsonb_typeof(p_lignes) is distinct from 'array' or jsonb_array_length(p_lignes) not between 1 and 50 then
    raise exception 'PANIER_VIDE';
  end if;

  -- Le prix vient toujours de la base, jamais du téléphone du client.
  select count(*), sum(p.prix * l.quantite) into v_nb, v_total
  from jsonb_to_recordset(p_lignes) as l (plat_id uuid, quantite int)
  join plats p on p.id = l.plat_id and p.restaurant_id = r.id and not p.archive
  join menu_du_jour m on m.plat_id = p.id and m.jour = current_date and not m.epuise
  where l.quantite between 1 and 50;
  if v_nb <> jsonb_array_length(p_lignes) then raise exception 'PLAT_INDISPONIBLE'; end if;

  -- Une seule création à la fois par restaurant : le code du jour reste unique.
  perform pg_advisory_xact_lock(hashtext(r.id::text));
  loop
    v_code := lpad(floor(random() * 10000)::int::text, 4, '0');
    exit when not exists (select 1 from commandes c
      where c.restaurant_id = r.id and c.jour = current_date and c.code = v_code);
  end loop;

  insert into commandes (restaurant_id, code, cle_envoi, client_nom, client_telephone, client_quartier,
                         latitude, longitude, precision_m, position_manuelle, total)
  values (r.id, v_code, p_cle, trim(p_nom), p_telephone, trim(p_quartier),
          p_lat, p_lng, p_precision, p_manuelle, v_total)
  returning id into v_id;

  insert into commande_lignes (commande_id, plat_id, nom, categorie, prix, quantite, note)
  select v_id, p.id, p.nom, p.categorie, p.prix, l.quantite, coalesce(trim(l.note), '')
  from jsonb_to_recordset(p_lignes) as l (plat_id uuid, quantite int, note text)
  join plats p on p.id = l.plat_id;

  return query select c.jeton, c.code, c.total from commandes c where c.id = v_id;
end $$;

-- Un seul bouton : attente -> préparation -> expédiée.
create function avancer_commande(p_id uuid, p_depuis statut_commande) returns statut_commande
language plpgsql security definer set search_path = public as $$
declare v statut_commande;
begin
  if not restaurant_actif(mon_restaurant()) then raise exception 'ABONNEMENT_REQUIS'; end if;
  update commandes set
    statut = case p_depuis when 'attente' then 'preparation' else 'expediee' end::statut_commande,
    preparee_le = case when p_depuis = 'attente' then now() else preparee_le end,
    expediee_le = case when p_depuis = 'preparation' then now() end
  where id = p_id and restaurant_id = mon_restaurant()
    and statut = p_depuis and p_depuis in ('attente', 'preparation')
  returning statut into v;
  if v is null then raise exception 'ETAT_DEJA_CHANGE'; end if;
  return v;
end $$;

create function annuler_commande(p_id uuid, p_motif text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_motif), '') = '' then raise exception 'MOTIF_REQUIS'; end if;
  update commandes set statut = 'annulee', motif_annulation = trim(p_motif), annulee_le = now()
  where id = p_id and restaurant_id = mon_restaurant() and statut <> 'annulee';
  if not found then raise exception 'COMMANDE_INTROUVABLE'; end if;
end $$;

create function declarer_paiement(p_formule formule, p_transaction text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_resto uuid := mon_restaurant();
begin
  if v_resto is null then raise exception 'NON_CONNECTE'; end if;
  if p_formule = 'essai' then raise exception 'FORMULE_INVALIDE'; end if;
  insert into paiements (restaurant_id, formule, montant, transaction_id)
  select v_resto, p_formule, case p_formule when 'annuel' then prix_annuel else prix_mensuel end,
         upper(regexp_replace(p_transaction, '\s', '', 'g'))
  from parametres returning id into v_id;
  return v_id;
end $$;

create function traiter_paiement(p_id uuid, p_valide boolean, p_motif text default null) returns timestamptz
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
  end if;
  return v_fin;
end $$;

-- ---------- Sécurité ----------
alter table profils enable row level security;
alter table parametres enable row level security;
alter table restaurants enable row level security;
alter table plats enable row level security;
alter table menu_du_jour enable row level security;
alter table commandes enable row level security;
alter table commande_lignes enable row level security;
alter table paiements enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
-- Le restaurateur ne peut toucher ni à sa date de fin, ni à sa formule, ni à sa suspension.
grant update (nom, telephone, ville, quartier, logo_url, ouverture, fermeture, prend_commandes) on restaurants to authenticated;
grant insert, update on plats to authenticated;
grant insert, update, delete on menu_du_jour to authenticated;
grant update (prix_mensuel, prix_annuel, jours_essai, numero_orange) on parametres to authenticated;

create policy lire on profils for select to authenticated using (id = auth.uid() or est_admin());
create policy lire on parametres for select to authenticated using (true);
create policy modifier on parametres for update to authenticated using (est_admin()) with check (est_admin());
create policy lire on restaurants for select to authenticated using (proprietaire_id = auth.uid() or est_admin());
create policy modifier on restaurants for update to authenticated
  using (proprietaire_id = auth.uid()) with check (proprietaire_id = auth.uid());
create policy lire on plats for select to authenticated using (restaurant_id = mon_restaurant() or est_admin());
create policy ajouter on plats for insert to authenticated
  with check (restaurant_id = mon_restaurant() and restaurant_actif(restaurant_id));
create policy modifier on plats for update to authenticated
  using (restaurant_id = mon_restaurant() and restaurant_actif(restaurant_id)) with check (restaurant_id = mon_restaurant());
create policy lire on menu_du_jour for select to authenticated using (restaurant_id = mon_restaurant() or est_admin());
create policy gerer on menu_du_jour for all to authenticated
  using (restaurant_id = mon_restaurant() and restaurant_actif(restaurant_id))
  with check (restaurant_id = mon_restaurant() and restaurant_actif(restaurant_id));
-- L'administrateur ne lit pas les commandes : elles contiennent la position des clients.
create policy lire on commandes for select to authenticated using (restaurant_id = mon_restaurant());
create policy lire on commande_lignes for select to authenticated
  using (exists (select 1 from commandes c where c.id = commande_id and c.restaurant_id = mon_restaurant()));
create policy lire on paiements for select to authenticated using (restaurant_id = mon_restaurant() or est_admin());

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function est_admin(), mon_restaurant(), restaurant_actif(uuid), creer_restaurant(text, text, text),
  avancer_commande(uuid, statut_commande), annuler_commande(uuid, text),
  declarer_paiement(formule, text), traiter_paiement(uuid, boolean, text) to authenticated;
-- passer_commande n'est appelée que par le serveur Next.js, après contrôle du débit par adresse IP.
grant execute on function passer_commande(text, uuid, text, text, text, double precision, double precision, int, boolean, jsonb) to service_role;
