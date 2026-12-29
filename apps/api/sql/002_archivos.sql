-- Copia de las fotos y los vídeos, para alojamientos que no conservan el disco (ARCHIVOS_EN_BD=si).
create table archivos (
  nombre text primary key, contenido bytea not null, tamano integer generated always as (length(contenido)) stored,
  creado timestamptz not null default now()
);
alter table archivos alter column contenido set storage external; -- ya vienen comprimidos
