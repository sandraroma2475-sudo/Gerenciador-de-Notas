# Implantação: contas, serviços e variáveis

Passo a passo para colocar o Gerenciador Acadêmico no ar, na ordem em que cada
peça é necessária (ADR 0018). Os nomes dos botões podem mudar um pouco nos
painéis dos serviços.

> **Segredos nunca vão para o repositório, nem para conversas, prints ou
> issues.** Senhas, chaves e conexões de banco vão direto do painel do serviço
> para as variáveis da Vercel ou do GitHub, e ficam guardadas num gerenciador
> de senhas (o do navegador ou o Bitwarden, por exemplo).

## 1. Contas (já, antes da Etapa 1.1)

| Serviço          | Como entrar                         | Para quê                                                                           |
| ---------------- | ----------------------------------- | ---------------------------------------------------------------------------------- |
| Gmail do projeto | Conta nova, só do site              | Remetente dos e-mails (ADR 0017) e dona das contas do Google Cloud e da Cloudflare |
| Vercel           | "Continue with GitHub", plano Hobby | Site e API                                                                         |
| Supabase         | "Continue with GitHub", plano Free  | Banco                                                                              |
| Google Cloud     | Com o Gmail do projeto              | "Entrar com Google"                                                                |
| Cloudflare       | Com o Gmail do projeto              | Turnstile (proteção contra robôs)                                                  |

**Gmail do projeto.** Use um nome neutro, sem "USP" (o site não é oficial).
Depois de criar:

1. Ative a **verificação em duas etapas** (Conta Google → Segurança).
2. Guarde a senha no gerenciador de senhas. A **senha de app** é criada só na
   Etapa 1.4.

## 2. Vercel: primeiro deploy (Etapa 1.2)

1. **Add New → Project → Import** o repositório `Gerenciador-de-Notas`.
2. Mantenha as opções que vierem do `vercel.json` do repositório e clique em
   **Deploy**.
3. Em **Settings → Functions**, confira a região **São Paulo (gru1)**.
4. Em **Settings → Deployment Protection**, deixe **Vercel Authentication**
   ligado para as prévias (só você abre os links de pull request).
5. Em **Settings → Git**, a branch de produção é `main`.

O endereço fica `<nome-do-projeto>.vercel.app`.

## 3. Supabase (Etapa 1.3)

1. Crie **dois projetos**: `gerenciador-producao` e `gerenciador-teste`, os dois
   na região **South America (São Paulo)**, plano Free. Gere a senha do banco
   pelo próprio botão e guarde no gerenciador de senhas.
2. Em cada projeto, desligue a **Data API** (Project Settings → Data API ou
   API). Só a API em Go fala com o banco.
3. No **SQL Editor** de cada projeto, rode o script de papéis que vem na Etapa
   1.3 (`apps/api/migracoes/papeis.sql`). Ele cria os papéis `api_gerenciador`
   e `api_migracoes` sem senha; as senhas entram num passo separado, explicado
   na Etapa 1.3, para não ficarem guardadas no histórico do SQL Editor.
4. Em **Connect**, copie as conexões:
   - **Transaction pooler** (porta 6543) com o usuário `api_gerenciador`: é a
     `DATABASE_URL` da Vercel;
   - **Session pooler** (porta 5432) com o usuário `api_migracoes`: é a
     `DATABASE_URL_MIGRACOES` do GitHub.
5. Abra o **Security Advisor**: não pode haver alerta.

## 4. GitHub: ambiente de produção (Etapa 1.3)

1. **Settings → Environments → New environment** `producao`.
2. **Deployment branches and tags:** só a `main`.
3. **Environment secrets:** `DATABASE_URL_MIGRACOES` (a do projeto de produção).

## 5. Google: "Entrar com Google" (Etapa 1.4)

No [Google Cloud Console](https://console.cloud.google.com), com o Gmail do projeto:

1. Crie um projeto (ex.: `gerenciador-academico`).
2. Em **Google Auth Platform → Branding**: nome do app, e-mail de suporte (o do
   projeto) e links da Política e dos Termos. Sem logo por enquanto (logo
   exige verificação do Google).
3. Em **Audience**: tipo **External**; depois de testar, **Publish app**. Com
   os escopos básicos não há revisão do Google.
4. Em **Data Access**: só `openid` e `.../auth/userinfo.email`.
5. Em **Clients → Create client → Web application**, adicione os
   **Authorized redirect URIs**:
   - `http://localhost:5173/api/auth/google/retorno`
   - `https://<nome-do-projeto>.vercel.app/api/auth/google/retorno`
6. Copie o **Client ID** e o **Client secret** para a Vercel (só produção).

## 6. Cloudflare Turnstile (Etapa 1.4)

1. No painel da Cloudflare, **Turnstile → Add widget**, modo **Managed**.
2. Hostname: `<nome-do-projeto>.vercel.app`.
3. Copie a **Site key** (pública) e a **Secret key** (secreta) para a Vercel.
   Nas prévias e no computador, o app usa as chaves de teste da Cloudflare.

## 7. Gmail: senha de app (Etapa 1.4)

1. Com a verificação em duas etapas ligada, abra **Conta Google → Segurança →
   Senhas de app** e crie uma chamada `API do site`.
2. Copie os 16 caracteres direto para a Vercel (`GMAIL_SENHA_APP`) e para o
   gerenciador de senhas. O Google não mostra essa senha de novo.

## 8. Variáveis de ambiente

Na Vercel: **Settings → Environment Variables**, marcando **Sensitive** nas
secretas.

| Variável                  | Produção                       | Prévia                      | O que é                                                  |
| ------------------------- | ------------------------------ | --------------------------- | -------------------------------------------------------- |
| `AMBIENTE`                | `producao`                     | `producao`                  | Liga HSTS e o modo seguro da API                         |
| `DATABASE_URL`            | conexão do projeto de produção | conexão do projeto de teste | Transaction pooler, usuário `api_gerenciador`            |
| `CHAVE_SESSAO`            | chave aleatória                | outra chave aleatória       | Assina cookies temporários e cifra as chaves dos limites |
| `GMAIL_USUARIO`           | e-mail do projeto              | e-mail do projeto           | Remetente                                                |
| `GMAIL_SENHA_APP`         | senha de app                   | senha de app                | Envio de e-mails                                         |
| `EMAIL_AVISOS`            | seu e-mail pessoal             | seu e-mail pessoal          | Recebe os avisos de feedback                             |
| `GOOGLE_CLIENT_ID`        | do Google                      | (vazio)                     | Entrar com Google                                        |
| `GOOGLE_CLIENT_SECRET`    | do Google                      | (vazio)                     | Entrar com Google                                        |
| `TURNSTILE_SECRET`        | da Cloudflare                  | chave de teste              | Confere o desafio no servidor                            |
| `VITE_TURNSTILE_SITE_KEY` | da Cloudflare                  | chave de teste              | Mostra o desafio no site (pública)                       |

Para gerar a `CHAVE_SESSAO` no PowerShell (funciona no 5.1 e no 7):

```powershell
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

Use uma chave diferente em cada ambiente. Trocar a chave invalida só os
cookies temporários (login com Google em andamento) e zera os limites de
tentativas; as sessões continuam valendo.

## 9. A cada release

- CI verde e prévia conferida.
- Security Advisor do Supabase sem alertas e Data API desligada.
- Uso do mês na Vercel e no Supabase longe dos limites (ADR 0018).
- Checklist de segurança de `SECURITY.md` e do ADR 0017 revisado.
