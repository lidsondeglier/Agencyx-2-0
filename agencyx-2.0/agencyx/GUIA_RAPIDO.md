# Guia rápido — colocar o AgencyX no ar

**O banco de dados (Supabase) já está configurado e verificado.** Projeto: `Automação AgencyX`.
Faltam só 3 partes: **A) 4 ajustes no Supabase**, **B) publicar na Vercel**, **C) testar**.

## Seus dados do Supabase (já prontos)

```
NEXT_PUBLIC_SUPABASE_URL=https://jpaphmkjohjrajrzlwph.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_m5O8FiREiDP2i9IHB0tY4g_b9UkBNE4
NEXT_PUBLIC_SITE_URL=https://COLOQUE-AQUI-O-ENDERECO-DO-SEU-APP
NEXT_PUBLIC_TIMEZONE=America/Rio_Branco
```

A chave acima é **pública por natureza** (segura no navegador). Nunca use a `service_role`.

---

## A) Ajustes no painel do Supabase (supabase.com/dashboard → projeto "Automação AgencyX")

### A1. Fechar o cadastro público
Menu **Authentication** → **Sign In / Providers** → **Email** → desligue **"Allow new users to sign up"** → **Save**.

### A2. Endereços
Menu **Authentication** → **URL Configuration**:
- **Site URL**: o endereço do app (preencha depois do passo B; por enquanto `http://localhost:3000`).
- **Redirect URLs** → *Add URL*: `http://localhost:3000/**` e depois `https://SEU-ENDERECO/**`.

### A3. E-mail de recuperação de senha
Menu **Authentication** → **Email Templates** → **Reset Password**. Apague o conteúdo e cole:

```html
<h2>Recuperar senha do AgencyX</h2>
<p>Clique para criar uma nova senha:</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Criar nova senha</a></p>
```

### A4. E-mail de convite (para convidar sua equipe)
Na mesma tela, **Invite user**. Apague o conteúdo e cole:

```html
<h2>Você foi convidado para o AgencyX</h2>
<p>Clique para definir sua senha e entrar:</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/reset-password">Aceitar convite</a></p>
```

(Opcional) **Authentication → Providers → Email**: ative **Prevent use of leaked passwords** (disponível em planos pagos).

---

## B) Publicar na Vercel

1. Crie um repositório **privado** no GitHub e envie o conteúdo da pasta `agencyx` (o `.gitignore` já protege arquivos secretos).
2. Em **vercel.com** → **Add New → Project** → escolha o repositório → **Import**.
3. Antes de clicar em Deploy, abra **Environment Variables** e cadastre as 4 variáveis acima
   (em `NEXT_PUBLIC_SITE_URL` coloque, por enquanto, qualquer endereço; você troca no passo 5).
4. Clique em **Deploy**. A Vercel mostra o endereço, algo como `https://agencyx-xxxx.vercel.app`.
5. Volte na Vercel → **Settings → Environment Variables**, corrija `NEXT_PUBLIC_SITE_URL` para esse endereço e faça **Redeploy**.
   Depois volte ao Supabase (A2) e coloque o mesmo endereço em **Site URL** e **Redirect URLs**.
6. (Domínio próprio) Vercel → **Settings → Domains → Add** → siga os registros DNS que ela mostrar. O HTTPS é automático. Depois troque o endereço nos dois lugares do passo 5.

---

## C) Testar

Abra o endereço, entre com o seu e-mail e a senha que você já criou e siga o `CHECKLIST_DE_TESTES.md`.
Dica: teste também "Esqueci minha senha" (depende do ajuste A3) e abra no celular.

Para trazer os dados do protótipo 1.0, veja a seção 3 do `README.md`.
