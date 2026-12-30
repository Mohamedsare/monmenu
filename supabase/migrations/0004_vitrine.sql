-- Le restaurant choisit si ses plats du jour apparaissent sur /plats-du-jour et sur l'accueil.
-- Visible par défaut. Son propre lien marche dans les deux cas.
alter table restaurants add column if not exists vitrine boolean not null default true;
grant update (vitrine) on restaurants to authenticated;
