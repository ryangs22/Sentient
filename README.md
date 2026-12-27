<div align="center">

<br/>

# 🧠 SENTIENT 🧠
### *Um espaço para tudo o que você está construindo*

<br/>

> **SENTIENT** é uma plataforma SaaS Full Stack que une inteligência artificial e colaboração em um único workspace. Em vez de alternar entre um editor de documentos, uma ferramenta de diagramas e um chat com IA, você trabalha em um só lugar, onde um agente inteligente escreve e desenha ao seu lado, ao vivo. Descreva o que precisa, como mapear a arquitetura de um produto e depois redigir a especificação, e o agente executa direto no espaço de trabalho: cria formas e conexões no canvas interativo, escreve e estrutura documentos e acompanha cada alteração em tempo real, junto com o resto da equipe. Construído com **Next.js, React e TypeScript**, o projeto usa **Supabase** para banco de dados e sincronização em tempo real, **Prisma** para persistência de dados, **tldraw** (com **Cloudflare Workers**) para o canvas colaborativo e **Gemini com Vercel AI SDK** para agentes que não apenas conversam, mas agem sobre o workspace. Tudo isso com sistema de contas, planos e billing, como um produto SaaS completo.

<br/>

> ⚠️ **Aviso — Ambiente em Development Mode:** Atualmente, a aplicação publicada utiliza o **Clerk em modo de desenvolvimento** (`pk_test_...` / `sk_test_...`) para autenticação e cobrança/planos em ambiente de teste (pois instâncias de produção do Clerk exigem domínio próprio). Em breve, essa camada será migrada para **autenticação e pagamentos reais em produção**.

<br/>

![React](https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react)
![Next.js](https://img.shields.io/badge/Framework-Next.js-000000?style=for-the-badge&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/Linguagem-TypeScript-3178C6?style=for-the-badge&logo=typescript)
![Tailwind](https://img.shields.io/badge/Estilo-Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss)
![Supabase](https://img.shields.io/badge/Backend-Supabase-3ECF8E?style=for-the-badge&logo=supabase)
![Prisma](https://img.shields.io/badge/ORM-Prisma-2D3748?style=for-the-badge&logo=prisma)
![Cloudflare Workers](https://img.shields.io/badge/Sync-Cloudflare_Workers-F38020?style=for-the-badge&logo=cloudflare)
![Gemini](https://img.shields.io/badge/IA-Gemini-8E75B2?style=for-the-badge&logo=googlegemini)

<br/>

</div>

---
<div align="center">

## 🛠️ Stack Tecnológica

| Camada | Tecnologia |
| :--- | :--- |
| **Linguagens** | TypeScript, JavaScript, SQL |
| **Frontend** | React + Next.js 16 + Tailwind CSS |
| **Componentes de UI** | Shadcn UI |
| **Canvas Interativo** | tldraw (`@tldraw/sync`) |
| **Sync do Canvas** | Cloudflare Workers (Durable Objects + SQLite) |
| **Backend / Realtime** | Supabase (PostgreSQL, Realtime, Storage) |
| **ORM** | Prisma |
| **Inteligência Artificial** | Google Gemini + Vercel AI SDK |
| **Autenticação** | Clerk *(em migração futura para produção real)* |
| **Docs** | BlockNote e Yjs |
| **Billing** | Sistema de planos e assinaturas *(em modo de teste)* |

--- 
## 📦 Instalação e Execução

</div>

### Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- **Node.js** (versão recomendada: `v26.13.0` ou superior)
- **Git**
- Uma conta no **[Supabase](https://supabase.com)** (banco de dados PostgreSQL, Realtime e Storage)
- Uma conta no **[Clerk](https://clerk.com)** (autenticação)
- Uma conta no **[Google AI Studio](https://aistudio.google.com/apikey)** (chave da API do Gemini)
- Uma conta na **[Cloudflare](https://www.cloudflare.com)** *(opcional no localhost; recomendada para sincronização privada em produção)*

---

### 1. Clonar o repositório e instalar dependências

```bash
# Clone o repositório
git clone [https://github.com/ryangs22/Sentient.git](https://github.com/ryangs22/Sentient.git)

# Entre na pasta do projeto
cd Sentient

# Instale as dependências
npm install
```

---

### 2. Configurar as variáveis de ambiente

O projeto se comunica com serviços externos (Clerk, Supabase, Google Gemini, Cloudflare Worker e tldraw). Crie o arquivo local a partir do template:

```bash
cp .env.example .env
```

Abra o `.env` e preencha com suas chaves. O conteúdo do `.env.example` é:

```env
# CLERK (Autenticação do usuário)
# Senhas do Dashboard Clerk -> Aba API Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
CLERK_SECRET_KEY="sk_test_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
# Clerk: rotas internas e redirecionamentos
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard


# SUPABASE - BANCO DE DADOS (PostgreSQL + Prisma)
# Local: Dashboard do Supabase -> Settings -> Database -> Connection string (Node.js)
# Connect to Postgres via the shared transaction-mode pooler (IPv4-only)
DATABASE_URL="postgresql://postgres.[SEU_PROJETO]:[SUA_SENHA]@[aws-0-us-east-2.pooler.supabase.com:6543/postgres?pgbouncer=true](https://aws-0-us-east-2.pooler.supabase.com:6543/postgres?pgbouncer=true)"
# Connect to Postgres via the shared session-mode pooler (used for migrations)
DIRECT_URL="postgresql://postgres.[SEU_PROJETO]:[SUA_SENHA]@[aws-0-us-east-2.pooler.supabase.com:5432/postgres](https://aws-0-us-east-2.pooler.supabase.com:5432/postgres)"


# SUPABASE - REALTIME & STORAGE (API Keys)
# Local: Dashboard do Supabase -> Settings -> API -> Project URL & Project API keys
NEXT_PUBLIC_SUPABASE_URL="https://[SEU_PROJETO].supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sua_chave_anon_publica_aqui"


# Google Gemini ([https://aistudio.google.com/apikey](https://aistudio.google.com/apikey))
GOOGLE_GENERATIVE_AI_API_KEY=

# Servidor de sincronização do canvas (Cloudflare Worker em tldraw-sync/).
NEXT_PUBLIC_TLDRAW_SYNC_URL=

# Licença do tldraw ([https://tldraw.dev](https://tldraw.dev)): opcional no localhost; obrigatória em produção.
NEXT_PUBLIC_TLDRAW_LICENSE_KEY=
```

---

## 🔑 Como conseguir cada chave

### 🔐 Clerk — `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` e `CLERK_SECRET_KEY`

1. Acesse o [Dashboard do Clerk](https://dashboard.clerk.com) e faça login.
2. Clique em **Create application**, dê um nome e escolha os métodos de login (e-mail, Google, GitHub etc.).
3. No menu lateral, abra **Configure → API Keys**.
4. Copie:
   - **Publishable key** (`pk_test_...`) → `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - **Secret key** (`sk_test_...`) → `CLERK_SECRET_KEY`
5. As variáveis `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` e `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` já vêm pré-configuradas para as rotas internas da aplicação (`/sign-in`, `/sign-up` e `/dashboard`).

> ⚠️ A `CLERK_SECRET_KEY` é privada. Nunca a exponha no frontend.

---

### 🗄️ Supabase (banco de dados) — `DATABASE_URL` e `DIRECT_URL`

1. Acesse o [Dashboard do Supabase](https://supabase.com/dashboard) e crie um projeto (**New project**). Anote a **senha do banco** definida na criação.
2. Com o projeto aberto, clique no botão **Connect** (topo da página).
3. Na aba **ORMs** (ou **Connection String**), escolha **Prisma**. O Supabase exibe as duas URLs prontas:
   - **Transaction pooler** (porta `6543`) → `DATABASE_URL` (mantenha `?pgbouncer=true` no final)
   - **Session pooler** (porta `5432`) → `DIRECT_URL`
4. Substitua `[SUA_SENHA]` pela senha do banco e `[SEU_PROJETO]` pelo ID do projeto, se necessário.

> 💡 Esqueceu a senha? Vá em **Project Settings → Database → Reset database password**.
>
> 💡 Se a senha tiver caracteres especiais (`@`, `#`, `/`, `:`), codifique-os em URL (ex.: `@` → `%40`).

---

### ⚡ Supabase (Realtime & Storage) — `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

1. No Dashboard do Supabase, abra o seu projeto.
2. Vá em **Project Settings → API Keys** (a URL do projeto aparece em **Project Settings → Data API**).
3. Copie:
   - **Project URL** (`https://xxxx.supabase.co`) → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_...`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

> Projetos mais antigos podem mostrar a chave `anon` (legacy) no lugar da publishable key; ela também funciona nessa variável.

---

### 🤖 Google Gemini — `GOOGLE_GENERATIVE_AI_API_KEY`

1. Acesse o [Google AI Studio](https://aistudio.google.com/apikey) e faça login com sua conta Google.
2. Clique em **Create API key** e copie a chave gerada.
3. Cole em `GOOGLE_GENERATIVE_AI_API_KEY`.

> ⚠️ A `GOOGLE_GENERATIVE_AI_API_KEY` é privada. Nunca a exponha no frontend nem a adicione com prefixo `NEXT_PUBLIC_`.

---

### ☁️ Servidor de sincronização do canvas (Cloudflare Worker) — `NEXT_PUBLIC_TLDRAW_SYNC_URL`

A pasta `tldraw-sync/` contém o Cloudflare Worker com Durable Objects e SQLite responsável pela sincronização em tempo real do canvas.

1. Entre na pasta do Worker, instale as dependências e faça login na Cloudflare:
   ```bash
   cd tldraw-sync
   npm install
   npx wrangler login
   ```
2. Publique o Worker:
   ```bash
   npm run deploy
   ```
3. Copie a URL retornada no terminal (ex.: `https://sentient-tldraw-sync.<seu-subdominio>.workers.dev`, **sem barra no final**) e cole em `NEXT_PUBLIC_TLDRAW_SYNC_URL`.

> 💡 Sem essa variável definida no ambiente local, o canvas usa o servidor público de demonstração do tldraw (`useSyncDemo`), indicado apenas para testes rápidos.

---

### 🎨 Licença do tldraw — `NEXT_PUBLIC_TLDRAW_LICENSE_KEY`

- **Em `localhost`:** opcional (pode deixar em branco durante o desenvolvimento).
- **Em produção:** obrigatória. Acesse [tldraw.dev/pricing](https://tldraw.dev/pricing), solicite a **hobby license** gratuita informando o domínio final de produção (ex.: `seu-projeto.vercel.app`) e cole a chave recebida em `NEXT_PUBLIC_TLDRAW_LICENSE_KEY`.

> 💡 Na Vercel, variáveis com prefixo `NEXT_PUBLIC_` devem ser salvas com o tipo **Config** (não **Secret**), e é necessário fazer um **Redeploy** após adicioná-las ou alterá-las.

---

### 3. Configurar o banco de dados (Prisma)

Com o `.env` configurado, crie as tabelas no Supabase e gere o cliente tipado do Prisma (para o TypeScript reconhecer os models, como `User`, `Workspace` etc.):

```bash
# Cria as tabelas no Supabase com base no schema.prisma
npx prisma migrate dev --name init

# (OPCIONAL) Apenas gerar/atualizar a tipagem do cliente Prisma
npx prisma generate
```

---

### 4. Executar a aplicação

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) no navegador para ver a aplicação rodando.

---

<p align="center">
  © 2026 SENTIENT — Um espaço para tudo o que você está construindo
</p>