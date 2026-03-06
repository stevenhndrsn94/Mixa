# Mixa - Controla a Tua Mixa

Aplicação de finanças pessoais feita para Angola. Importa extractos bancários CSV, categoriza despesas e toma controlo do teu dinheiro.

## Stack

- **Next.js 16** (App Router)
- **Supabase** (Auth, PostgreSQL, RLS)
- **Tailwind CSS** + **shadcn/ui**
- **PapaParse** (CSV)
- **Recharts** (gráficos - Fase 2)

## Começar

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar Supabase

Cria um projecto no [supabase.com](https://supabase.com) e copia as credenciais.

```bash
cp .env.local.example .env.local
```

Preenche `.env.local` com:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### 3. Criar tabelas

Abre o **SQL Editor** no painel do Supabase e executa o conteúdo de `supabase/migration.sql`.

### 4. Configurar Auth

No painel do Supabase, vai a **Authentication > Providers** e activa:

- **Google** (com Client ID e Secret do Google Cloud Console)
- **Apple** (com Service ID e Secret da Apple Developer)

Adiciona `http://localhost:3000/auth/callback` como URL de redirect.

### 5. Iniciar

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Funcionalidades

- Login com Google e Apple
- Importação de CSV com mapeamento flexível de colunas
- Detecção automática de delimitadores e formatos de data
- Detecção de transações duplicadas
- Categorização de despesas (13 categorias padrão para Angola)
- Filtros por data, categoria, tipo e pesquisa
- Dashboard com resumo financeiro mensal
- Interface em Português, valores em Kwanzas (Kz)
- Segurança com Row-Level Security (RLS)

## Estrutura

```
src/
├── app/
│   ├── (auth)/entrar/        # Login
│   ├── (dashboard)/painel/   # Dashboard protegido
│   │   ├── importar/         # Importação CSV
│   │   ├── transacoes/       # Lista de transações
│   │   ├── orcamento/        # Orçamento (Fase 2)
│   │   ├── relatorios/       # Relatórios (Fase 2)
│   │   └── definicoes/       # Definições (Fase 2)
│   └── auth/callback/        # OAuth callback
├── components/
│   ├── dashboard/            # Sidebar, Header
│   └── ui/                   # shadcn/ui
└── lib/
    ├── supabase/             # Clientes Supabase
    ├── actions/              # Server Actions
    ├── csv-parser.ts         # Parser CSV
    ├── constants.ts          # Constantes e categorias
    └── types.ts              # Tipos TypeScript
```
