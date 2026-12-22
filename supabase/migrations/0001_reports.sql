-- Paso 2 del MVP: tabla de reportes, permisos y vista sin autor.
-- Reglas: docs/domain.md y docs/architecture.md.

-- ---------------------------------------------------------------
-- Tabla
-- ---------------------------------------------------------------
create table public.reports (
  id uuid primary key,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  description text not null check (char_length(trim(description)) between 1 and 500),
  category text not null check (category in ('pothole', 'streetlight', 'dump', 'signage', 'water_leak')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending'
    check (status in ('pending', 'in_review', 'in_progress', 'resolved', 'rejected')),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_m double precision check (accuracy_m is null or accuracy_m >= 0),
  address text,
  temperature_c double precision,
  weather_code integer,
  photo_path text,
  rejection_reason text check (rejection_reason is null or char_length(trim(rejection_reason)) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rejected_needs_reason check (status <> 'rejected' or rejection_reason is not null)
);

create index reports_author_idx on public.reports (author_id);
create index reports_created_idx on public.reports (created_at desc, id desc);

-- La fecha de creación viene del celular; si está en el futuro, se usa la del servidor.
-- updated_at siempre lo asigna el servidor.
create function public.reports_set_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.created_at > now() + interval '5 minutes' then
    new.created_at := now();
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger reports_timestamps
before insert or update on public.reports
for each row execute function public.reports_set_timestamps();

-- ---------------------------------------------------------------
-- Seguridad por filas: el autor ve y cambia solo sus reportes, y solo en pendiente
-- ---------------------------------------------------------------
alter table public.reports enable row level security;

create policy "El autor lee sus reportes"
on public.reports for select
to authenticated
using (author_id = (select auth.uid()));

create policy "El autor crea reportes pendientes"
on public.reports for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and status = 'pending'
  and rejection_reason is null
);

create policy "El autor edita solo mientras esté pendiente"
on public.reports for update
to authenticated
using (author_id = (select auth.uid()) and status = 'pending')
with check (author_id = (select auth.uid()) and status = 'pending');

create policy "El autor elimina solo mientras esté pendiente"
on public.reports for delete
to authenticated
using (author_id = (select auth.uid()) and status = 'pending');

-- ---------------------------------------------------------------
-- Columnas: el autor no puede tocar estado, autor ni motivo de rechazo
-- ---------------------------------------------------------------
revoke all on public.reports from anon, authenticated;

grant select, insert, delete on public.reports to authenticated;

grant update (
  title, description, category, priority,
  latitude, longitude, accuracy_m, address,
  temperature_c, weather_code, photo_path
) on public.reports to authenticated;

-- ---------------------------------------------------------------
-- Vista para listar todos los reportes sin revelar al autor
-- ---------------------------------------------------------------
-- La vista se crea sin security_invoker a propósito: así puede leer los reportes
-- de otros usuarios. Por eso solo se concede a usuarios con sesión y nunca a anon.
create view public.reports_view as
select
  id, title, description, category, priority, status,
  latitude, longitude, accuracy_m, address,
  temperature_c, weather_code, photo_path, rejection_reason,
  created_at, updated_at,
  (author_id = (select auth.uid())) as is_mine
from public.reports;

revoke all on public.reports_view from anon, public;
grant select on public.reports_view to authenticated;
