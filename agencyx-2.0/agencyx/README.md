# AgencyX 2.0 — plataforma online

Plataforma de gestão da agência de design e produção gráfica. Versão 2.0 do protótipo AgencyX 1.0, agora com:

- acesso pela internet (endereço próprio, HTTPS) em computador, tablet e celular;
- login por **convite** (não existe cadastro público), recuperação de senha e sessões seguras;
- banco de dados online (PostgreSQL / Supabase) com **Row Level Security**;
- módulos **Dashboard, Clientes e Campanhas** funcionando com criar, editar, buscar e excluir;
- instalável como aplicativo (PWA);
- visual **Dark Premium** preservado (preto/grafite com detalhes em roxo).

O módulo **Produtos** está pronto (veja abaixo). Editor gráfico, Biblioteca e Exportações continuam como telas de preparação; as tabelas e o armazenamento de arquivos para eles **já estão criados e protegidos** no banco.

## Módulo Produtos

- **Cadastro** com nome, preço, preço "de" (promoção), unidade (kg, un, cx…) e campanha opcional.
- **Várias imagens por produto** (PNG, JPG ou WebP, até 10 MB cada, até 12 por vez). Ficam em um bucket **privado**; a tela usa links temporários de 1 hora, só para quem está logado.
- **Importar lista de preços:** cole o texto ou envie um `.csv`/`.txt`. Aceita `Picanha;59,90;kg`, `Cerveja Lata - R$ 3,49` e `Arroz 5kg 24,90`. Mostra uma prévia, aponta as linhas com problema e importa só as válidas (até 500 por vez).
- **Busca** por nome e **filtro** por campanha. Excluir um produto apaga também as imagens dele.

## Stack

| Parte | Tecnologia |
|---|---|
| Aplicação | Next.js 15 (App Router) + React 19 + TypeScript |
| Banco, login e arquivos | Supabase (PostgreSQL, Auth, Storage) |
| Hospedagem | Vercel |
| Validação | Zod |
| Testes | Vitest (regras), SQL (RLS), checklist manual |

## Estrutura

```
src/app/            páginas, rotas de autenticação e Server Actions
src/components/     interface (menu, modais, tabelas, toast)
src/lib/            Supabase, validações, formatação, importação do protótipo
src/middleware.ts   proteção de rotas e renovação da sessão
public/             ícones PWA, service worker, página offline
supabase/migrations banco de dados (rodar em ordem)
supabase/tests      testes automáticos das políticas de segurança (RLS)
tests/              testes automáticos das regras da aplicação
```

---

## 1. Criar o projeto no Supabase

1. Crie uma conta em <https://supabase.com> e clique em **New project**. Escolha uma região próxima (ex.: *South America (São Paulo)*) e guarde a senha do banco.
2. Em **Project Settings → API**, copie:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Nunca** use a chave `service_role` neste projeto. O app não precisa dela.

### Criar as tabelas (migrations)

Escolha uma das opções:

**Opção A — pelo painel (mais simples).** Em **SQL Editor → New query**, cole e execute, **nesta ordem**, o conteúdo de:

1. `supabase/migrations/20261218000001_schema.sql`
2. `supabase/migrations/20261218000002_rls.sql`
3. `supabase/migrations/20261218000003_products_assets.sql`

**Opção B — Supabase CLI.**

```bash
npm install -g supabase        # ou use npx supabase
supabase login
supabase init                  # só na primeira vez (cria supabase/config.toml)
supabase link --project-ref SEU_PROJECT_REF
supabase db push
```

### Fechar o cadastro público (convite apenas)

Em **Authentication → Sign In / Providers** (ou *Providers → Email*):

- **Desative** *Allow new users to sign up*. Assim ninguém consegue criar conta sozinho; só quem você convidar.
- Mantenha *Confirm email* ligado.
- Em *Password*, defina o mínimo de **8** caracteres (o app já exige 8).

### Endereços e e-mails

Em **Authentication → URL Configuration**:

- **Site URL**: o endereço final do app (ex.: `https://app.seudominio.com.br`). Durante os testes locais use `http://localhost:3000`.
- **Redirect URLs**: adicione `http://localhost:3000/**`, `http://localhost:8000/**` e `https://app.seudominio.com.br/**`.

Em **Authentication → Email Templates**, troque o link dos dois modelos abaixo (é isso que faz o convite e a recuperação funcionarem com o login seguro do app):

**Invite user** — substitua o link por:

```html
<h2>Você foi convidado para o AgencyX</h2>
<p>Clique para definir sua senha e entrar:</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/reset-password">Aceitar convite</a></p>
```

**Reset password** — substitua o link por:

```html
<h2>Recuperar senha do AgencyX</h2>
<p>Clique para criar uma nova senha:</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Criar nova senha</a></p>
```

> Em produção, configure um **SMTP próprio** em *Authentication → SMTP Settings* (ex.: Resend, SendGrid, Amazon SES). O envio padrão do Supabase tem limite baixo de e-mails por hora e serve só para testes.

### Criar o primeiro usuário (dono)

1. **Authentication → Users → Invite user** e informe o seu e-mail.
2. Abra o e-mail, clique em *Aceitar convite* e defina sua senha.
3. O **primeiro usuário** vira *owner* do workspace "Minha agência". Os convidados seguintes entram como *member* no mesmo workspace. Para convidar a equipe, repita o passo 1 com os e-mails deles.

## 2. Rodar no seu computador

Requisitos: Node.js 20 ou superior.

```bash
cp .env.example .env.local     # preencha as variáveis
npm install
npm run dev                    # http://localhost:3000
```

## 3. Importar os dados do protótipo 1.0

Os dados do protótipo ficam no navegador, **vinculados ao endereço onde ele rodava** (`http://localhost:8000`). Outro endereço não consegue enxergá-los. Para trazê-los:

1. No **mesmo computador e navegador** onde você usava o protótipo, rode: `npm run dev:legacy` (abre em `http://localhost:8000`, o mesmo endereço do protótipo).
2. Entre com sua conta. No painel aparece o aviso **"Encontramos dados do AgencyX 1.0 neste navegador"**.
3. Clique em **Importar agora**. Clientes e campanhas vão para o banco online (sem duplicar clientes com o mesmo nome). Os dados originais **não são apagados**.

## 4. Publicar na Vercel

1. Suba o projeto para um repositório no GitHub (o `.gitignore` já exclui `.env*` e `node_modules`).
2. Em <https://vercel.com> → **Add New → Project** → importe o repositório. O framework (Next.js) é detectado sozinho.
3. Em **Environment Variables**, cadastre (Production e Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (o endereço final, sem barra no fim)
   - `NEXT_PUBLIC_TIMEZONE` (opcional; padrão `America/Rio_Branco`)
4. Clique em **Deploy**. Você recebe um endereço `https://seu-projeto.vercel.app`.
5. **Domínio próprio:** *Settings → Domains → Add*, informe `app.seudominio.com.br` e crie no seu provedor de DNS exatamente os registros que a Vercel mostrar. O **HTTPS é emitido automaticamente**.
6. Volte ao Supabase e atualize **Site URL** e **Redirect URLs** para o domínio final (item 1).

> As variáveis `NEXT_PUBLIC_*` são gravadas no momento do build. Se você alterá-las na Vercel, faça um novo deploy.

## 5. Testes

```bash
npm run typecheck   # tipos
npm test            # regras de validação, importação e produtos (58 testes)
npm run build       # build de produção
npm run test:db     # migrations + RLS em um PostgreSQL local descartável (precisa de psql)
```

`npm run test:db` cria um banco temporário, aplica as migrations e tenta acessos indevidos (outro usuário, outro workspace, sem login, funções internas, arquivos de outra pasta). Nada é feito no seu Supabase.

Depois do deploy, siga o **`CHECKLIST_DE_TESTES.md`**.

## 6. Segurança (resumo)

- **RLS ativado em todas as tabelas.** Cada registro pertence a um workspace; só membros acessam. `anon` (sem login) não acessa nada.
- Vínculo cliente → campanha validado **no banco** (mesmo workspace) e com `RESTRICT`: não é possível apagar um cliente que ainda tem campanhas.
- Histórico de atividade só aceita inserção/leitura; ninguém edita ou apaga pelo app.
- Somente a chave pública (anon) existe no frontend. A `service_role` nunca é usada.
- Cadastro público desativado; login e recuperação não revelam se um e-mail existe.
- Redirecionamentos pós-login aceitam só caminhos internos (sem *open redirect*); saída (`/auth/signout`) só por POST.
- Cabeçalhos: `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e HSTS.
- Service worker **nunca** guarda páginas autenticadas nem chamadas ao Supabase; sem internet mostra uma página offline.
- Storage: bucket privado `assets`, com caminho obrigatório `<id-do-workspace>/arquivo` e política por workspace.

Recomendações: SMTP próprio, backups (plano pago do Supabase) e revisar periodicamente quem tem acesso em *Authentication → Users*.

## 7. Pontos de atenção conhecidos

- **Alerta de dependência (PostCSS dentro do Next 15):** `npm audit` lista 2 avisos. Eles afetam o processamento de CSS no build, que aqui usa só o CSS do próprio projeto. A correção exige o Next 16 (mudança grande: `middleware` passa a se chamar `proxy`). Planeje a atualização, sem urgência.
- Os testes de login, CRUD, outro dispositivo, celular e PWA foram executados em um ambiente local que **imita** o Supabase (PostgreSQL + PostgREST reais; a camada de login simulada). Falta o teste final no **seu** Supabase e na **sua** Vercel (checklist).
- Fontes (DM Sans e Manrope) vêm do Google Fonts; sem internet o app usa fontes do sistema.
- Convites: o e-mail precisa chegar. Verifique spam e, em produção, configure o SMTP.
