begin;
-- Exibe somente a identidade pública dos autores de comentários já compartilhados.
create or replace function public.comunidade_autores_comentarios(ids uuid[])
returns table (id uuid, autor text, avatar text)
language sql stable security definer set search_path = ''
as $$
  select c.id,
    pg_catalog.left(coalesce(nullif(pg_catalog.btrim(u.raw_user_meta_data->>'nome'), ''), nullif(pg_catalog.btrim(u.raw_user_meta_data->>'full_name'), ''), nullif(pg_catalog.btrim(u.raw_user_meta_data->>'name'), ''), c.autor), 120),
    case when coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture') ~ '^https://[a-z0-9-]+[.]googleusercontent[.]com/' then coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture') end
  from public.comunidade_comentarios c
  join auth.users u on u.id = c.autor_id
  where auth.uid() is not null and c.id = any(ids) and cardinality(ids) <= 100;
$$;
revoke all on function public.comunidade_autores_comentarios(uuid[]) from public, anon, authenticated;
grant execute on function public.comunidade_autores_comentarios(uuid[]) to authenticated;
commit;
