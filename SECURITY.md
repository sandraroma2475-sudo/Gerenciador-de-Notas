# Política de segurança

O Gerenciador Acadêmico guarda notas e dados acadêmicos de estudantes. Levamos
qualquer relato de falha a sério e agradecemos quem ajuda a proteger essas pessoas.

## Como relatar

**Não abra issue pública.** Use o relato privado do GitHub:

1. Abra a aba **Security** deste repositório.
2. Clique em **Report a vulnerability**.
3. Descreva o problema, como reproduzir e o impacto que você imagina.

Respondemos em até **7 dias** para confirmar o recebimento. O projeto é mantido
por uma estudante, então correções podem levar algumas semanas; daremos notícias
do andamento.

## O que está no escopo

- O site e a API do Gerenciador Acadêmico (quando estiverem no ar).
- O código deste repositório, incluindo o motor de notas e a importação de backup.
- A configuração do próprio repositório (workflows, dependências).

## Fora do escopo

- Ataques de negação de serviço e testes de carga.
- Engenharia social, phishing e ataques físicos.
- Falhas em serviços de terceiros (Vercel, Supabase, Cloudflare, GitHub): relate a eles.
- Relatórios só de ferramentas automáticas, sem impacto demonstrado.

## Regras para testar

- Use apenas contas suas ou a demonstração. **Nunca acesse, altere ou guarde
  dados de outras pessoas.** Se encontrar dados de alguém, pare e relate.
- Não use varredores automáticos agressivos contra o site no ar.
- Dê um prazo razoável para a correção antes de divulgar.

Quem seguir estas regras de boa-fé não sofrerá nenhuma ação nossa, e terá o nome
nos agradecimentos, se quiser.

## Versões com suporte

Só a versão mais recente da branch `main`.

## O que já fazemos

Resumo das defesas (detalhes nos ADRs 0003, 0004, 0006, 0007 e 0011):

- Nenhum segredo no código; secret scanning e push protection no GitHub.
- CI sem `pull_request_target`, token só de leitura, ações fixadas por SHA.
- CodeQL, Dependabot (com espera de 7 dias), `pnpm audit` e `govulncheck`.
- Dependências npm sem scripts de instalação e com idade mínima de 3 dias.
- Fórmulas avaliadas por um parser próprio, sem `eval`, com limites de tamanho.
- Backups validados de forma estrita, com limite de 5 MB e proteção contra
  prototype pollution.
- API com limite de corpo, cabeçalhos de segurança, proteção contra CSRF e logs
  sem dados pessoais.
- Fontes servidas pelo próprio site, sem CDN de terceiros (nenhum IP de quem
  visita vai para o Google).

Planejado para as próximas fases: histórico em PDF lido só no aparelho, com
pdf.js atualizado e `isEvalSupported: false` (ADR 0007).
