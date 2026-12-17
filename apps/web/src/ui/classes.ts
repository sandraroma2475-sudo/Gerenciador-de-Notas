/** Junta nomes de classe CSS, ignorando os vazios. */
export function classes(...nomes: ReadonlyArray<string | false | null | undefined>): string {
  return nomes.filter(Boolean).join(' ');
}
