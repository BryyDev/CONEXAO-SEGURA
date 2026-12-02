begin;
-- Permite que uma notícia tenha um ponto no mapa.
alter table public.comunidade_publicacoes
  add column latitude double precision,
  add column longitude double precision,
  add constraint comunidade_publicacoes_ponto_valido check (
    (latitude is null and longitude is null) or
    (latitude is not null and longitude is not null and
     latitude between -90 and 90 and longitude between -180 and 180)
  );

-- Mantém as políticas de autoria existentes e libera apenas as novas colunas.
grant select (latitude, longitude), insert (latitude, longitude)
  on public.comunidade_publicacoes to authenticated;

create index comunidade_publicacoes_mapa_recentes
  on public.comunidade_publicacoes (criado_em desc, id desc)
  where latitude is not null;

notify pgrst, 'reload schema';
commit;
