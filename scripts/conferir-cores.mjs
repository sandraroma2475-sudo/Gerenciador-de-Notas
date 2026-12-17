// Barra cores escritas fora dos tokens (ADR 0013 e 0014). Roda junto com o `pnpm lint`.
// Toda cor do app vem de apps/web/src/estilo/tokens.css, com contraste conferido
// nos modos claro e escuro; uma cor solta num componente escaparia dessa conferência.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const pasta = join(raiz, 'apps', 'web', 'src');
const permitidos = new Set(['apps/web/src/estilo/tokens.css']);
const cor = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi;

async function arquivos(diretorio) {
  const entradas = await readdir(diretorio, { withFileTypes: true });
  const lista = [];
  for (const entrada of entradas) {
    const caminho = join(diretorio, entrada.name);
    if (entrada.isDirectory()) lista.push(...(await arquivos(caminho)));
    else if (/\.(css|tsx?)$/.test(entrada.name) && !/\.test\.tsx?$/.test(entrada.name)) lista.push(caminho);
  }
  return lista;
}

const problemas = [];
for (const arquivo of await arquivos(pasta)) {
  const nome = relative(raiz, arquivo).split('\\').join('/');
  if (permitidos.has(nome)) continue;
  const linhas = (await readFile(arquivo, 'utf8')).split('\n');
  linhas.forEach((linha, i) => {
    for (const achado of linha.matchAll(cor)) problemas.push(`${nome}:${i + 1}: "${achado[0]}"`);
  });
}

if (problemas.length > 0) {
  process.stderr.write(
    `Cor escrita fora dos tokens (use uma variável de apps/web/src/estilo/tokens.css):\n${problemas.join('\n')}\n`,
  );
  process.exit(1);
}
process.stdout.write('Cores: tudo pelos tokens.\n');
