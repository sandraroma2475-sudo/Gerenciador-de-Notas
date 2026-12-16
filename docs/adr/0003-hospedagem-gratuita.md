# 0003. Hospedagem gratuita: Vercel + Supabase (São Paulo)

- Status: aceita
- Data: 2026-12-13
- Detalhada pelo ADR 0018 (implantação)

## Contexto

O site é gratuito para quem usa e a autora não quer pagar servidor, nem correr
o risco de uma conta crescer sem controle. Pensando em milhares de bixos na
semana de recepção, é preciso folga no plano gratuito e um plano B.

A v1 está na Netlify, que passou a cobrar por créditos (300 por mês no plano
gratuito, 15 por deploy de produção) e pausa o projeto quando os créditos acabam.

## Decisão

- **Vercel (Hobby)** para o site e para a API em Go (runtime de Go, em beta),
  com funções na região de São Paulo.
- **Supabase (gratuito)**, Postgres na região de São Paulo. A Data API fica
  **desligada**: só a API em Go acessa o banco, pelo pooler, com um usuário de
  privilégio mínimo. RLS ligado mesmo assim, como segunda barreira.
- **Plano B: Cloudflare** (Pages e Workers), se a Vercel mudar as regras ou o
  runtime de Go não servir.
- **Domínio:** depois do beta.

Estimativa de folga: 2.000 pessoas por dia × ~6 chamadas ≈ 360 mil chamadas por
mês, contra 1 milhão de invocações por mês no Hobby.

## Alternativas descartadas

- **Neon:** o plano gratuito tem 100 horas de computação por projeto por mês; com
  uso contínuo acaba e o banco fica suspenso até o mês seguinte. O Supabase só
  pausa depois de 7 dias sem uso.
- **Continuar na Netlify:** o modelo de créditos pausa o site no meio do semestre
  se houver muitos deploys ou acessos.
- **Servidor próprio ou VPS:** custo mensal e manutenção.

## Consequências

- O Hobby da Vercel é para uso **não comercial**: nada de anúncios nem pedido de
  doação enquanto o site estiver nele.
- Limites a monitorar: invocações, transferência (100 GB/mês), 500 MB de banco.
- Uma regra de rate limiting do WAF da Vercel (o Hobby permite uma) nas rotas de
  login, cadastro, recuperação de senha e IA, além de limites dentro da API.
- Custo atual: R$ 0. Custo futuro previsto: só o domínio.
