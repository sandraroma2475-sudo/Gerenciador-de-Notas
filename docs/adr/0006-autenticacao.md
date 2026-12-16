# 0006. Autenticação própria e demonstração no lugar de "usar sem conta"

- Status: aceita
- Data: 2026-12-13
- Detalhada pelo ADR 0017 (contas, sessões e e-mail)

## Contexto

A autora quer login simples, com contas lembradas no aparelho (como o Facebook
faz), sem pedir número USP nem e-mail USP: cada pessoa entra com o e-mail que
quiser. Também quer que dê para testar o site antes de criar conta, sem um modo
"usar sem conta" que guarde dados soltos no navegador.

## Decisão

- **Login próprio na API em Go:** e-mail e senha (hash Argon2id) e entrar com
  Google. Passkeys depois (Fase 4).
- **Sessão em cookie** `httpOnly`, `Secure`, `SameSite=Lax`, válida por 30 dias e
  renovada com o uso.
- **"Lembrar este aparelho":** token de 180 dias, guardado só como hash, trocado
  a cada uso. Se um token antigo for reapresentado, todas as sessões da conta
  caem (sinal de cópia).
- **Cards de conta lembrada** guardam só nome de exibição, e-mail mascarado e cor
  do avatar, com consentimento na primeira vez e aviso para não marcar em
  computador público.
- **Defesas:** limite de tentativas por IP e por e-mail, Turnstile depois de
  falhas, mesma resposta para e-mail existente ou não, link de recuperação de
  uso único, guardado como hash e válido por 30 minutos.
- **Demonstração:** botão "Ver demonstração" com disciplinas, notas e grade de
  exemplo; nada é salvo.

## Alternativas descartadas

- **Supabase Auth:** exige a Data API e tokens no navegador; a Data API fica
  desligada (ADR 0003).
- **Netlify Identity:** vai junto com a saída da Netlify.
- **Clerk, Auth0:** limites e custos de planos pagos, e mais um terceiro tratando
  dados de login.
- **Só link mágico por e-mail:** depende de entrega de e-mail para cada login.

## Consequências

- Mais código de segurança sob nossa responsabilidade: checklist OWASP ASVS
  nível 1 antes do lançamento e testes automáticos de autorização.
- Precisa de um serviço de e-mail gratuito para a recuperação de senha
  (a definir na Fase 1).
