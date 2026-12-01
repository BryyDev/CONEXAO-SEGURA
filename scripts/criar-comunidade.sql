begin;

-- O ID e o nome vêm da sessão, sem depender dos dados enviados pelo formulário.
create table public.comunidade_publicacoes (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autor text not null default left(coalesce(nullif(btrim(auth.jwt()->'user_metadata'->>'nome'), ''), nullif(btrim(auth.jwt()->'user_metadata'->>'full_name'), ''), nullif(btrim(auth.jwt()->'user_metadata'->>'name'), ''), 'Membro da comunidade'), 120),
  texto text not null check (char_length(btrim(texto)) between 1 and 800),
  foto text check (foto is null or (octet_length(foto) <= 350000 and foto ~ '^data:image/(jpeg|webp|png);base64,')),
  criado_em timestamptz not null default now()
);

-- A chave estrangeira vincula cada comentário a uma publicação existente.
create table public.comunidade_comentarios (
  id uuid primary key default gen_random_uuid(),
  publicacao_id uuid not null references public.comunidade_publicacoes(id) on delete cascade,
  autor_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autor text not null default left(coalesce(nullif(btrim(auth.jwt()->'user_metadata'->>'nome'), ''), nullif(btrim(auth.jwt()->'user_metadata'->>'full_name'), ''), nullif(btrim(auth.jwt()->'user_metadata'->>'name'), ''), 'Membro da comunidade'), 120),
  texto text not null check (char_length(btrim(texto)) between 1 and 280),
  criado_em timestamptz not null default now()
);

create index comunidade_publicacoes_recentes on public.comunidade_publicacoes (criado_em desc, id desc);
create index comunidade_comentarios_recentes on public.comunidade_comentarios (criado_em desc, id desc);
create index comunidade_comentarios_por_post on public.comunidade_comentarios (publicacao_id, criado_em, id);
create index comunidade_publicacoes_por_autor on public.comunidade_publicacoes (autor_id);
create index comunidade_comentarios_por_autor on public.comunidade_comentarios (autor_id);

alter table public.comunidade_publicacoes enable row level security;
alter table public.comunidade_comentarios enable row level security;

-- Visitantes não recebem acesso. Membros podem ler e só informar conteúdo ao publicar.
revoke all on public.comunidade_publicacoes, public.comunidade_comentarios from public, anon, authenticated;
grant select (id, autor, texto, foto, criado_em), insert (texto, foto) on public.comunidade_publicacoes to authenticated;
grant select (id, publicacao_id, autor, texto, criado_em), insert (publicacao_id, texto) on public.comunidade_comentarios to authenticated;

create policy comunidade_publicacoes_leitura on public.comunidade_publicacoes for select to authenticated using (true);
create policy comunidade_comentarios_leitura on public.comunidade_comentarios for select to authenticated using (true);
create policy comunidade_publicacoes_criacao on public.comunidade_publicacoes for insert to authenticated with check ((select auth.uid()) = autor_id);
create policy comunidade_comentarios_criacao on public.comunidade_comentarios for insert to authenticated with check ((select auth.uid()) = autor_id);

commit;
