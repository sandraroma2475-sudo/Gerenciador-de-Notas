# 0011. Código aberto: AGPL-3.0 no app, MIT no motor, com proteções

- Status: aceita
- Data: 2026-12-13

## Contexto

A autora quer o repositório aberto para a comunidade ver e contribuir, "dentro
da segurança", com link no rodapé do site.

## Decisão

**Licenças**, presentes desde o primeiro commit:

- **AGPL-3.0** para o app (site e API), arquivo `LICENSE` na raiz. Quem rodar uma
  versão modificada como serviço precisa publicar o código, então ninguém fecha
  uma cópia do site.
- **MIT** para `packages/motor-notas`, que pode ser reaproveitado por outros
  projetos de estudantes sem amarra.
- Contribuições entram sob a mesma licença do pacote (sem CLA). Trocar de licença
  no futuro exigiria a concordância de quem contribuiu.

**Proteções do repositório:**

- Nenhum segredo no código: `.env` no `.gitignore`, só `.env.example`; secret
  scanning com push protection.
- GitHub Actions sem `pull_request_target`, token só de leitura, ações fixadas
  por SHA, segredos de deploy só no ambiente da `main`.
- Branch `main` protegida: pull request, revisão da mantenedora (CODEOWNERS) e CI verde.
- CodeQL (TypeScript, Go e workflows), Dependabot com espera de 7 dias,
  `pnpm audit` e `govulncheck` no CI.
- Dependências npm: só versões publicadas há pelo menos 3 dias
  (`minimumReleaseAge`) e nenhum script de instalação (`allowBuilds` vazio).
- Falhas de segurança relatadas em particular pelo GitHub (SECURITY.md), sem
  expor e-mail pessoal.

## Alternativas descartadas

- **MIT em tudo:** permite que alguém feche uma cópia do site como serviço.
- **GPL-3.0:** não cobre o uso como serviço pela rede.
- **Repositório privado:** perde o valor de portfólio e de comunidade.

## Consequências

- Algumas proteções são configurações do GitHub, não arquivos: estão listadas no
  README para a mantenedora ativar.
- Testes, prints e exemplos nunca usam dados reais de pessoas.
