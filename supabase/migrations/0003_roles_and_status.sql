-- Paso 4 del MVP: perfiles con rol, cambios de estado y prioridad por inspectores.
-- Reglas: docs/domain.md (Estados, Permisos) y docs/architecture.md (Seguridad).

-- ---------------------------------------------------------------
-- Perfiles: un rol por usuario. Todo registro nuevo es vecino.
-- ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role text not null default 'resident' check (role in ('resident', 'inspector'))
);

alter table public.profiles enable row level security;

-- Cada usuario lee solo su propio perfil. Nadie puede insertar ni cambiar su rol desde la app.
create policy "Cada usuario lee su perfil"
on public.profiles for select
to authenticated
using (id = (select auth.uid()));

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

-- El trigger ignora cualquier rol que llegue en los datos del registro.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role) values (new.id, 'resident');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Cuentas creadas antes de esta migración también reciben su perfil de vecino.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------
-- Cambiar estado: solo inspectores, solo transiciones del diagrama.
-- p_expected_status evita pisar un cambio hecho por otro inspector.
-- ---------------------------------------------------------------
create function public.change_report_status(
  p_report_id uuid,
  p_expected_status text,
  p_new_status text,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_current text;
  v_reason text;
begin
  select role into v_role from public.profiles where id = (select auth.uid());
  if v_role is distinct from 'inspector' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select status into v_current from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if v_current <> p_expected_status then
    raise exception 'conflict' using errcode = '40001';
  end if;

  if not (
    (v_current = 'pending' and p_new_status in ('in_review', 'rejected'))
    or (v_current = 'in_review' and p_new_status in ('in_progress', 'rejected'))
    or (v_current = 'in_progress' and p_new_status = 'resolved')
  ) then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  v_reason := nullif(btrim(coalesce(p_reason, '')), '');
  if p_new_status = 'rejected' then
    if v_reason is null then
      raise exception 'reason_required' using errcode = '22023';
    end if;
    if char_length(v_reason) > 500 then
      raise exception 'reason_too_long' using errcode = '22001';
    end if;
  end if;

  update public.reports
  set status = p_new_status,
      rejection_reason = case when p_new_status = 'rejected' then v_reason else null end
  where id = p_report_id;
end;
$$;

-- ---------------------------------------------------------------
-- Corregir prioridad: solo inspectores, en cualquier estado.
-- ---------------------------------------------------------------
create function public.change_report_priority(
  p_report_id uuid,
  p_priority text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  select role into v_role from public.profiles where id = (select auth.uid());
  if v_role is distinct from 'inspector' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_priority not in ('low', 'medium', 'high') then
    raise exception 'invalid_priority' using errcode = '22023';
  end if;

  update public.reports set priority = p_priority where id = p_report_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- Solo usuarios con sesión pueden llamar las funciones; anon no.
revoke execute on function public.change_report_status(uuid, text, text, text) from public, anon;
grant execute on function public.change_report_status(uuid, text, text, text) to authenticated;

revoke execute on function public.change_report_priority(uuid, text) from public, anon;
grant execute on function public.change_report_priority(uuid, text) to authenticated;
