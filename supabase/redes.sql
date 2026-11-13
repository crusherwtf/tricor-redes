-- Motor de publicaciones en redes de Tricor (Instagram y TikTok).
-- Todo vive en el esquema tricor y en un bucket propio; no toca nada de public (BluCop).
-- PENDIENTE de aplicar: requiere el visto bueno del dueño.

create table if not exists tricor.redes_kv (
  clave text primary key,
  valor jsonb not null,
  actualizado timestamptz not null default now()
);
alter table tricor.redes_kv enable row level security; -- sin políticas: solo service_role
revoke all on tricor.redes_kv from anon, authenticated;
grant select, insert, update, delete on tricor.redes_kv to service_role;
comment on table tricor.redes_kv is
  'Estado del motor de redes de Tricor (token de Meta, registro de publicaciones, contenido ya usado). Solo service_role.';

-- Bucket público propio para los vídeos e imágenes que leen Instagram y Buffer por URL.
insert into storage.buckets (id, name, public)
values ('tricor-redes', 'tricor-redes', true)
on conflict (id) do nothing;
