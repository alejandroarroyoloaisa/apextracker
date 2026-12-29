create extension if not exists citext;

create function hoy() returns date language sql stable as $$ select (now() at time zone 'Europe/Madrid')::date $$;

create function sin_tildes(t text) returns text language sql immutable parallel safe as $$
  select translate(lower(t), 'áàâäéèêëíìîïóòôöúùûüñç', 'aaaaeeeeiiiioooouuuunc')
$$;

-- Misma regla que tipoVigente() del paquete común: las fechas deciden qué cromo se enseña hoy.
create function tipo_vigente(tipo text, inicio date, fin date, dia date) returns text language sql immutable parallel safe as $$
  select case
    when tipo = 'prep' and (inicio is null or dia < inicio) then 'prep'
    when tipo = 'prep' and dia <= coalesce(fin, inicio) then 'comp'
    when tipo = 'prep' then 'temp'
    when tipo = 'comp' and dia > coalesce(fin, inicio) then 'temp'
    when tipo = 'oro' and dia - inicio >= 30 then 'temp'
    else tipo
  end
$$;

create table usuarios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null, apellidos text not null,
  usuario citext not null constraint usuario_unico unique,
  correo citext not null constraint correo_unico unique,
  clave text not null,
  creado timestamptz not null default now()
);

create table sesiones (
  token bytea primary key, -- solo se guarda el resumen SHA-256
  usuario_id uuid not null references usuarios on delete cascade,
  caduca timestamptz not null
);
create index on sesiones (usuario_id);

create table codigos (
  usuario_id uuid primary key references usuarios on delete cascade,
  resumen bytea not null, intentos smallint not null default 0, caduca timestamptz not null
);

-- La faceta de deportista: una fila opcional por cuenta.
create table deportistas (
  id uuid primary key references usuarios on delete cascade,
  numero integer generated always as identity,
  visible boolean not null default true,
  deporte text not null, posicion text not null, club text not null, dorsal text not null,
  nacimiento date not null, ciudad text not null default '', comunidad text not null default '',
  color1 text not null default '#D2142F', color2 text not null default '#FFFFFF',
  foto text, avatar jsonb not null, lema text not null default '', bio text not null default '',
  disponibilidad text not null default 'ofertas' check (disponibilidad in ('ofertas', 'patrocinio', 'contrato')),
  stats jsonb not null default '[]', datos jsonb not null default '[]', trayectoria jsonb not null default '[]',
  tipo text not null default 'temp' check (tipo in ('temp', 'equipo', 'marca', 'prep', 'comp', 'oro')),
  evento text not null default '', detalle text not null default '', inicio date, fin date,
  check (tipo not in ('prep', 'oro') or inicio is not null), check (tipo <> 'comp' or fin is not null), check (fin >= inicio)
);
create index on deportistas (deporte) where visible;

create table videos (
  id uuid primary key default gen_random_uuid(), deportista_id uuid not null references deportistas on delete cascade,
  titulo text not null, archivo text not null, segundos integer not null default 0, creado timestamptz not null default clock_timestamp()
);
create index on videos (deportista_id);

create table logros (
  id uuid primary key default gen_random_uuid(), deportista_id uuid not null references deportistas on delete cascade,
  titulo text not null, anio smallint not null, metal text not null, dibujo text not null, detalle text not null default '',
  puesto smallint check (puesto between 1 and 3), -- lugar en el sobre; nulo si no está destacado
  creado timestamptz not null default clock_timestamp(),
  constraint puesto_unico unique (deportista_id, puesto) deferrable initially deferred
);

create table album (
  usuario_id uuid not null references usuarios on delete cascade, deportista_id uuid not null references deportistas on delete cascade,
  pegado timestamptz not null default clock_timestamp(), primary key (usuario_id, deportista_id), check (usuario_id <> deportista_id)
);
create index on album (deportista_id);

create table versiones (
  usuario_id uuid not null, deportista_id uuid not null, tipo text not null,
  evento text not null, detalle text not null, dias integer, obtenida timestamptz not null default now(),
  primary key (usuario_id, deportista_id, tipo), foreign key (usuario_id, deportista_id) references album on delete cascade
);

create table descartes (
  usuario_id uuid not null references usuarios on delete cascade, deportista_id uuid not null references deportistas on delete cascade,
  hasta timestamptz not null default now() + interval '100 days', primary key (usuario_id, deportista_id), check (usuario_id <> deportista_id)
);
create index on descartes (deportista_id);

create table envios (
  id uuid primary key default gen_random_uuid(), de uuid not null references usuarios on delete cascade, para uuid references usuarios on delete cascade,
  creado timestamptz not null default now(), visto boolean not null default false
);
create index on envios (para, creado desc);
create table envios_cromos (
  envio_id uuid not null references envios on delete cascade, deportista_id uuid not null references deportistas on delete cascade, orden integer not null, primary key (envio_id, deportista_id)
);

create table mensajes (
  id uuid primary key default gen_random_uuid(), deportista_id uuid not null references deportistas on delete cascade,
  motivo text not null, nombre text not null, correo citext not null, texto text not null,
  creado timestamptz not null default now(), enviado timestamptz, intentos smallint not null default 0
);
create index on mensajes (deportista_id, correo, creado);
create index on mensajes (creado) where enviado is null;

-- Todo lo necesario para dibujar un cromo, con el tipo ya resuelto para hoy.
create view cromos as
select d.*, u.nombre, u.apellidos, u.usuario, v.vigente,
  case when v.vigente = 'temp' then '' else d.evento end as evento_hoy,
  case when v.vigente = 'temp' then '' else d.detalle end as detalle_hoy,
  case when v.vigente = 'prep' then d.inicio - hoy() end as dias,
  extract(year from age(hoy(), d.nacimiento))::int as edad,
  coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'titulo', l.titulo, 'anio', l.anio, 'metal', l.metal, 'dibujo', l.dibujo, 'detalle', l.detalle, 'destacado', true) order by l.puesto)
    from logros l where l.deportista_id = d.id and l.puesto is not null), '[]') as tazos
from deportistas d join usuarios u using (id), lateral (select tipo_vigente(d.tipo, d.inicio, d.fin, hoy()) as vigente) v;

-- Cada cromo del álbum conserva una versión por cada tipo que ha visto pasar.
create function guarda_versiones(quien uuid default null, cual uuid default null) returns void language sql as $$
  insert into versiones (usuario_id, deportista_id, tipo, evento, detalle, dias)
  select a.usuario_id, a.deportista_id, c.vigente, c.evento_hoy, c.detalle_hoy, c.dias from album a join cromos c on c.id = a.deportista_id
  where c.visible and (quien is null or a.usuario_id = quien) and (cual is null or a.deportista_id = cual)
  on conflict do nothing
$$;
