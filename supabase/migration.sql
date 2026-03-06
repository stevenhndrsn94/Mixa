-- =============================================
-- MIXA - Migração da Base de Dados
-- Execute este ficheiro no SQL Editor do Supabase
-- =============================================

-- 1. Perfis de utilizador (ligado a auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  nome text,
  email text,
  rendimento_mensal numeric(15,2) default 0,
  moeda text default 'AOA',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Utilizadores vêem o próprio perfil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Utilizadores actualizam o próprio perfil"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Utilizadores inserem o próprio perfil"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Trigger: criar perfil automaticamente quando um utilizador se regista
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, nome, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- 2. Contas bancárias
create table if not exists public.contas (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  nome text not null,
  tipo text default 'corrente' check (tipo in ('corrente', 'poupanca', 'cartao')),
  saldo_atual numeric(15,2) default 0,
  banco text,
  created_at timestamptz default now()
);

alter table public.contas enable row level security;

create policy "Utilizadores gerem as próprias contas"
  on public.contas for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- 3. Categorias de despesa
create table if not exists public.categorias (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  nome text not null,
  tipo_orcamento text not null check (tipo_orcamento in ('necessidades', 'desejos', 'poupanca')),
  percentagem_sugerida numeric(5,2) default 0,
  icone text default 'Circle',
  cor text default '#95A5A6',
  is_default boolean default false,
  created_at timestamptz default now()
);

alter table public.categorias enable row level security;

create policy "Utilizadores gerem as próprias categorias"
  on public.categorias for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- 4. Importações CSV
create table if not exists public.importacoes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  conta_id uuid references public.contas on delete set null,
  nome_arquivo text not null,
  mapeamento_colunas jsonb,
  total_transacoes int default 0,
  created_at timestamptz default now()
);

alter table public.importacoes enable row level security;

create policy "Utilizadores gerem as próprias importações"
  on public.importacoes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- 5. Transações
create table if not exists public.transacoes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  conta_id uuid references public.contas on delete set null,
  categoria_id uuid references public.categorias on delete set null,
  data date not null,
  descricao text not null,
  valor numeric(15,2) not null,
  tipo text default 'debito' check (tipo in ('debito', 'credito')),
  notas text,
  importacao_id uuid references public.importacoes on delete set null,
  hash text,
  created_at timestamptz default now()
);

alter table public.transacoes enable row level security;

create policy "Utilizadores gerem as próprias transações"
  on public.transacoes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index idx_transacoes_user_data on public.transacoes (user_id, data desc);
create index idx_transacoes_categoria on public.transacoes (categoria_id);
create index idx_transacoes_hash on public.transacoes (hash);


-- 6. Regras de auto-categorização
create table if not exists public.regras_categoria (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  palavra_chave text not null,
  categoria_id uuid references public.categorias on delete cascade not null,
  created_at timestamptz default now(),
  unique (user_id, palavra_chave)
);

alter table public.regras_categoria enable row level security;

create policy "Utilizadores gerem as próprias regras"
  on public.regras_categoria for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- 7. Orçamentos (Fase 2, mas criamos a tabela agora)
create table if not exists public.orcamentos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  categoria_id uuid references public.categorias on delete cascade not null,
  valor_alocado numeric(15,2) default 0,
  mes int not null check (mes between 1 and 12),
  ano int not null,
  created_at timestamptz default now(),
  unique (user_id, categoria_id, mes, ano)
);

alter table public.orcamentos enable row level security;

create policy "Utilizadores gerem os próprios orçamentos"
  on public.orcamentos for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- =============================================
-- Função para inserir categorias padrão para novos utilizadores
-- =============================================
create or replace function public.create_default_categories()
returns trigger as $$
begin
  insert into public.categorias (user_id, nome, tipo_orcamento, percentagem_sugerida, icone, cor, is_default)
  values
    (new.id, 'Habitação',      'necessidades', 25, 'Home',             '#E67E22', true),
    (new.id, 'Alimentação',    'necessidades', 15, 'UtensilsCrossed',  '#E74C3C', true),
    (new.id, 'Transporte',     'necessidades',  5, 'Car',              '#3498DB', true),
    (new.id, 'Serviços',       'necessidades',  5, 'Zap',              '#F39C12', true),
    (new.id, 'Comunicações',   'desejos',       5, 'Smartphone',       '#9B59B6', true),
    (new.id, 'Lazer',          'desejos',       5, 'Music',            '#1ABC9C', true),
    (new.id, 'Vestuário',      'desejos',       5, 'Shirt',            '#E91E63', true),
    (new.id, 'Saúde',          'desejos',       5, 'Heart',            '#FF5722', true),
    (new.id, 'Educação',       'desejos',       5, 'GraduationCap',    '#2196F3', true),
    (new.id, 'Outros',         'desejos',       5, 'MoreHorizontal',   '#95A5A6', true),
    (new.id, 'Poupança',       'poupanca',     10, 'PiggyBank',        '#27AE60', true),
    (new.id, 'Investimentos',  'poupanca',      5, 'TrendingUp',       '#00BCD4', true),
    (new.id, 'Dívidas',        'poupanca',      5, 'CreditCard',       '#FF9800', true);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_user_created_categories on auth.users;
create trigger on_user_created_categories
  after insert on auth.users
  for each row execute procedure public.create_default_categories();
