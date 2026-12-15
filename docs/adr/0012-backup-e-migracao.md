# 0012. Formato de backup v2 e migração da v1

- Status: aceita
- Data: 2026-12-13

## Contexto

A v1 exportava o estado inteiro do app e importava qualquer JSON que tivesse
`semestres` ou `disciplinas`, sem validar nada. A autora pediu: "a pessoa não
pode subir qualquer JSON, tem que ser o do mesmo modelo do meu site". Quem usa a
v1 precisa trazer os dados para a v2 sem perder notas.

## Decisão

**Formato:**

```json
{
  "formato": "gerenciador-academico/backup",
  "versaoEsquema": 2,
  "exportadoEm": "2026-12-14T03:00:00.000Z",
  "dados": { "periodos": [], "disciplinas": [], "blocos": [], "eventos": [], "cenarios": [] }
}
```

- Validação estrita com Zod (`packages/esquemas`): campo desconhecido é recusado,
  tipos e faixas conferidos, referências checadas (disciplina aponta para um
  período que existe etc.), ids e variáveis sem repetição.
- Limites: 5 MB por arquivo, 400 disciplinas, 60 avaliações por disciplina,
  textos curtos e sem caracteres de controle. Chaves como `__proto__` são barradas.
- Erros em português, com o caminho do problema (no máximo 20 listados).
- Versão de esquema mais nova que a do site: pede para atualizar a página.
- **Minimização (LGPD):** o backup não tem nome, e-mail nem número USP; o perfil
  guarda só curso e ano de ingresso.

**Migração da v1** (feita na hora de importar):

- Semestres viram períodos; disciplinas, critérios, grade e calendário são
  convertidos com ids novos.
- A mesma disciplina, com as mesmas notas, dá a mesma média e situação que dava
  na v1 (testado contra o código da v1), salvo as diferenças do ADR 0005.
- Ficam para trás, com aviso: atividades extensionistas e trabalhos em grupo
  (funções removidas; os trabalhos guardavam nome e número USP de colegas),
  simulações salvas e campos calculados.
- Configurações quebradas da v1 são lidas como a v1 as lia, com aviso (ex.:
  "faltante conta como zero" no modo por tipo, que a v1 ignorava; condição de
  fórmula inválida, que a v1 tratava como falsa).

## Alternativas descartadas

- **Importar o JSON da v1 sem converter:** carregaria campos calculados, dados de
  colegas e configurações sem validação.
- **Migração no servidor:** o arquivo passaria pela rede; a conversão roda no aparelho.

## Consequências

- Mudar o formato exige subir `versaoEsquema` e escrever a migração da versão anterior.
- Os esquemas viram a base do contrato com a API (ADR 0004).
