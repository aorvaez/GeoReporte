-- URLs de los servicios externos. Se leen desde la app para poder cambiarlas sin publicar una versión nueva.
create table public.app_config (
  key text primary key,
  value text not null
);

alter table public.app_config enable row level security;

-- Solo usuarios con sesión pueden leer; nadie puede escribir desde la app.
revoke all on public.app_config from anon, public;
grant select on public.app_config to authenticated;

create policy "Usuarios con sesión leen la configuración"
on public.app_config for select
to authenticated
using (true);

insert into public.app_config (key, value) values
  ('nominatim_url', 'https://nominatim.openstreetmap.org'),
  ('open_meteo_url', 'https://api.open-meteo.com')
on conflict (key) do nothing;
