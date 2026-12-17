/**
 * Igualdade de dados simples (objetos, listas, textos, números, booleanos e
 * null), sem depender da ordem das chaves. `undefined` numa chave conta como
 * chave ausente, como no JSON.
 */
export function iguais(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, i) => iguais(item, b[i]));
  }
  const chaves = (objeto: object) =>
    Object.entries(objeto)
      .filter(([, valor]) => valor !== undefined)
      .map(([chave]) => chave);
  const chavesDeA = chaves(a);
  const chavesDeB = new Set(chaves(b));
  if (chavesDeA.length !== chavesDeB.size) return false;
  return chavesDeA.every(
    (chave) =>
      chavesDeB.has(chave) && iguais((a as Record<string, unknown>)[chave], (b as Record<string, unknown>)[chave]),
  );
}
