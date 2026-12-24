-- Paso 3 del MVP: bucket privado para las fotos de los reportes.
-- Reglas: docs/architecture.md, sección "Fotos". Ruta: {reportId}/{photoId}.jpg

-- ---------------------------------------------------------------
-- Bucket privado: solo JPEG y como máximo 500 KB (512000 bytes)
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 512000, array['image/jpeg'])
on conflict (id) do nothing;

-- ---------------------------------------------------------------
-- Lectura: cualquier usuario con sesión ve las fotos, igual que ve los reportes.
-- La app las pide con enlaces temporales; el bucket no es público.
-- ---------------------------------------------------------------
create policy "Usuarios con sesión leen fotos de reportes"
on storage.objects for select
to authenticated
using (bucket_id = 'report-photos');

-- ---------------------------------------------------------------
-- Subida: solo el autor, y solo para un reporte suyo que siga pendiente.
-- La carpeta debe ser el id del reporte.
-- ---------------------------------------------------------------
create policy "El autor sube fotos de su reporte pendiente"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'report-photos'
  and exists (
    select 1
    from public.reports r
    where r.id::text = (storage.foldername(name))[1]
      and r.author_id = (select auth.uid())
      and r.status = 'pending'
  )
);

-- ---------------------------------------------------------------
-- Borrado: solo quien subió la foto, y solo si ningún reporte que ya no está
-- pendiente la usa. Así un inspector nunca pierde la evidencia de un reporte en revisión.
-- ---------------------------------------------------------------
create policy "El autor borra sus fotos si ningún reporte activo las usa"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'report-photos'
  and owner_id = (select auth.uid())::text
  and not exists (
    select 1
    from public.reports r
    where r.photo_path = storage.objects.name
      and r.status <> 'pending'
  )
);
