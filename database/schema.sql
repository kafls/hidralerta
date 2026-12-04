-- Hidralerta: banco de dados (Supabase / PostgreSQL)
-- Cole este arquivo inteiro em Supabase > SQL Editor > Run.

create table if not exists public.alertas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('chuva','enchente','tempestade','deslizamento')),
  gravidade text not null check (gravidade in ('atencao','alerta','emergencia')),
  localidade text check (char_length(localidade) <= 60),
  mensagem text check (char_length(mensagem) <= 140),
  criado_em timestamptz not null default now()
);

create table if not exists public.dicas (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('chuva','enchente','tempestade','deslizamento')),
  texto text not null,
  ordem int not null default 0
);

-- Segurança (RLS): qualquer pessoa pode ler e emitir alertas simulados; só lê as dicas.
alter table public.alertas enable row level security;
alter table public.dicas enable row level security;

create policy "ler alertas" on public.alertas for select to anon, authenticated using (true);
create policy "emitir alertas" on public.alertas for insert to anon, authenticated with check (true);
create policy "ler dicas" on public.dicas for select to anon, authenticated using (true);

-- Alertas em tempo real (Realtime)
alter publication supabase_realtime add table public.alertas;

insert into public.dicas (tipo, texto, ordem) values
  ('chuva','Evite sair de casa durante a chuva forte.',1),
  ('chuva','Fique longe de janelas, árvores e postes.',2),
  ('chuva','Não mexa em aparelhos elétricos se houver goteiras.',3),
  ('enchente','Vá para um lugar alto e seguro.',1),
  ('enchente','Nunca atravesse ruas alagadas a pé ou de carro.',2),
  ('enchente','Desligue a energia se a água entrar em casa.',3),
  ('tempestade','Procure abrigo dentro de um prédio.',1),
  ('tempestade','Evite lugares abertos e árvores.',2),
  ('tempestade','Deixe o celular carregado.',3),
  ('deslizamento','Saia de encostas se notar rachaduras ou barulho de terra.',1),
  ('deslizamento','Avise os vizinhos e siga para um local seguro.',2),
  ('deslizamento','Só volte quando a Defesa Civil liberar.',3);
