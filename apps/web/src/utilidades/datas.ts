/** "2026-12-16" → "16/12/2026", sem passar por Date (que mudaria o dia pelo fuso). */
export function dataBrasileira(iso: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!partes) throw new Error(`Data fora do formato AAAA-MM-DD: ${iso}`);
  const [, ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}
