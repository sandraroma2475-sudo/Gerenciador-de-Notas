# @gerenciador/esquemas

Formato dos dados do Gerenciador Acadêmico, em [Zod](https://zod.dev).

- **Domínio:** período, disciplina (com critério, avaliações, componentes e
  frequência), bloco de aula da grade, evento do calendário, cenário de simulação
  e perfil (só curso e ano de ingresso: sem nome, e-mail ou número USP).
- **Backup v2:** `criarBackup(dados)` e `lerBackup(texto)`. A leitura é estrita
  (campo a mais é recusado), confere referências e limites (5 MB, 400
  disciplinas, 60 avaliações por disciplina) e devolve erros em português com o
  caminho de cada problema.
- **Migração da v1:** `lerBackup` reconhece o backup do site antigo e converte na
  hora, com avisos do que ficou para trás. Ver [ADR 0012](../../docs/adr/0012-backup-e-migracao.md).

```ts
import { lerBackup } from '@gerenciador/esquemas';

const resultado = lerBackup(textoDoArquivo);
if (resultado.ok) {
  console.log(resultado.origem, resultado.resumo, resultado.avisos);
} else {
  console.log(resultado.erro.mensagem, resultado.erro.problemas);
}
```

Os tipos inferidos (`DisciplinaDados` etc.) são compatíveis com o motor de notas:
uma disciplina validada vai direto para `calcularMedia`.
