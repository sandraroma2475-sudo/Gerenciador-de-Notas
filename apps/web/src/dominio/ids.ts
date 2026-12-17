/** Id novo, criado no aparelho (funciona sem internet, ADR 0015). */
export function novoId(): string {
  return crypto.randomUUID();
}
