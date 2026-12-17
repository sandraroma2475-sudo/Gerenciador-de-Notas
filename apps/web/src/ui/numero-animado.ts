/** Curva de saída (desacelera no fim), limitada a [0, 1]. */
export function suavizar(progresso: number): number {
  const t = Math.min(1, Math.max(0, progresso));
  return 1 - (1 - t) ** 3;
}

/** Valor entre `de` e `para` no ponto `progresso` (0 a 1) da animação. */
export function interpolar(de: number, para: number, progresso: number): number {
  if (progresso >= 1) return para;
  return de + (para - de) * suavizar(progresso);
}

/** true se o sistema pede para reduzir movimento. */
export function prefereMenosMovimento(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}
