# Fase 1: roteiro do MVP

A Fase 1 transforma a fundação (Fase 0) num app que dá para usar de verdade:
páginas públicas, login, disciplinas com critérios, simulador e cenários,
sincronização entre aparelhos, PWA, feedback e métricas, tudo publicado na
Vercel com banco em São Paulo. O plano previa de 04/01 a 31/01/2027; começou
em 15/12/2026.

As decisões de arquitetura desta fase estão nos ADRs 0013 a 0018. O passo a
passo das contas e serviços (Vercel, Supabase, Google, Cloudflare, Gmail)
está em [implantacao.md](implantacao.md).

## Como cada etapa anda

1. O código da etapa é escrito direto na pasta do projeto, já com lint, tipos,
   testes e build passando.
2. A autora revisa e publica:

   ```powershell
   git switch -c etapa-1.x
   pnpm install
   pnpm verificar
   cd apps\api; go test ./...; cd ..\..
   git add .
   git commit -m "Etapa 1.x: <resumo>"
   git push -u origin etapa-1.x
   ```

3. No GitHub: abrir o pull request, esperar o CI (e, a partir da Etapa 1.2b, a
   prévia da Vercel), conferir e fazer **Squash and merge**.
4. Atualizar o computador: `git switch main`, `git pull` e
   `git branch -D etapa-1.x`.

## Etapas

| Etapa                                | O que entrega                                                                                                                                                                                                                                                                                                                                                                                                                                 | O que a autora faz                                                                                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **1.0 Decisões**                     | ADRs 0014 a 0018, este roteiro e o passo a passo de implantação.                                                                                                                                                                                                                                                                                                                                                                              | Revisar e fazer o PR. Criar as contas da seção 1 de [implantacao.md](implantacao.md).                                                                  |
| **1.1 Esqueleto e páginas públicas** | Rotas; navegação inferior no celular e lateral no computador; componentes do Caderno (botões, campos, janela, painel de baixo, menu, abas, aviso com "desfazer", número que conta); página de apresentação; "Como tratamos seus dados"; "Criadora e contato"; rascunhos de Termos e Política; página 404. Testes de ponta a ponta e de acessibilidade no CI.                                                                                  | Revisar os textos; mandar bio e links para "Criadora e contato"; ler os rascunhos de Termos e Política.                                                |
| **1.2a Disciplinas no aparelho**     | Banco local (IndexedDB); semestres e disciplinas; avaliações com nota salva na hora; critério como rascunho com prévia da média: modelos prontos (Provas e listas, Teórica, Laboratório, Fórmula com condição, Composta, Em branco), ponderada, por tipo, descarte das menores, sem nota como zero, fórmula com validação e ajuda, partes da composta; "Como calculamos"; média do semestre por créditos; desfazer e confirmações (ADR 0019). | Testar com as disciplinas reais do semestre e anotar o que confundiu.                                                                                  |
| **1.2b Simulador e primeiro deploy** | Simulador (deslizantes, nota necessária, mapa de aprovação); cenários salvos; backup (baixar e importar, inclusive da v1); demonstração com dados de exemplo; no site publicado, só a demonstração abre o app até as contas existirem. **Primeiro deploy** (só o site).                                                                                                                                                                       | Criar o projeto na Vercel; mostrar a demonstração para 5 colegas.                                                                                      |
| **1.3 Banco e API base**             | Migrações; papéis de banco; RLS por conta; conexão pelo pooler; `/api/saude/banco`; testes com Postgres no CI; workflow de migrações; Go 1.27.                                                                                                                                                                                                                                                                                                | Criar os dois projetos no Supabase, desligar a Data API, rodar o SQL dos papéis e cadastrar as conexões na Vercel e no GitHub.                         |
| **1.4 Contas**                       | Cadastro, login, sessões, "lembrar este aparelho" com cards, recuperação de senha, confirmação de e-mail, Google, Turnstile e limites; telas de entrar e de conta (sessões, sair de todos, excluir conta).                                                                                                                                                                                                                                    | Gerar a senha de app do Gmail do projeto, criar o cliente OAuth no Google e o widget do Turnstile; cadastrar as variáveis na Vercel; testar os fluxos. |
| **1.5 Sincronização**                | `/api/sincronizar`, validação por JSON Schema gerado do Zod, fila local, conflitos, indicador "salvo no aparelho / sincronizado", sair apaga os dados do aparelho.                                                                                                                                                                                                                                                                            | Testar no celular e no computador ao mesmo tempo, inclusive sem internet.                                                                              |
| **1.6 PWA, feedback e métricas**     | App instalável e offline, aviso de versão nova; feedback com aviso no e-mail da autora; métricas diárias; painel simples da administradora.                                                                                                                                                                                                                                                                                                   | Instalar no celular; marcar a própria conta como administradora.                                                                                       |
| **1.7 Endurecimento e beta interno** | CSP e cabeçalhos do site; regra do WAF; varredura OWASP ZAP; checklist ASVS nível 1; orçamento de desempenho; revisão de LGPD e dos textos; guia para testadores.                                                                                                                                                                                                                                                                             | Criar a regra do WAF na Vercel; convidar os primeiros testadores.                                                                                      |

## Pronto quer dizer

Vale para toda etapa:

- CI verde: lint, tipos, testes, build, `pnpm audit`, `govulncheck` e CodeQL.
- Telas usáveis com teclado e leitor de tela (axe sem erros), em 360 px e no
  computador, nos modos claro e escuro e com "reduzir movimento".
- Textos em português claro e sem pressão por notas (ADR 0010).
- Nenhum dado pessoal real em testes ou prints; nenhum segredo no código.
- Decisão nova vira ADR; regra da USP sem fonte fica marcada "a verificar".

## Se o prazo apertar

O corte mínimo do plano continua valendo: página inicial, login, demonstração,
disciplinas com critérios, simulador com cenários, feedback e métricas.

## Fica para depois

- **Fase 2:** histórico em PDF, catálogo do JupiterWeb e semestre ideal, grade
  horária, simulador de faltas e agenda.
- **Fase 3:** assistente de critério com IA, critérios da turma e planejador
  de estudos.
- **Fase 4:** passkeys, depoimentos e pré-requisitos.
