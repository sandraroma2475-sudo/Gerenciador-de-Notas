/** Uma disciplina cursada, para a média ponderada geral (por créditos). */
export interface ItemPonderada {
  /** Média final da disciplina (a v1 usa a média já arredondada). `null` fica de fora. */
  readonly media: number | null;
  readonly creditos: number;
  /** Reprovada por nota ou frequência. Entra na média "suja" e sai da "limpa". */
  readonly reprovada?: boolean | undefined;
}

export interface OpcoesPonderada {
  /**
   * `true` (padrão): média "suja", com reprovações, que é a ponderada descrita
   * pela Pró-Reitoria de Graduação. `false`: média "limpa", sem reprovações
   * (regra do Júpiter a verificar com históricos reais).
   */
  readonly incluirReprovadas?: boolean;
}

export interface ResultadoPonderada {
  readonly media: number | null;
  readonly creditos: number;
  readonly disciplinas: number;
}

/**
 * Média ponderada pelos créditos: soma(média × créditos) / soma(créditos).
 * Disciplinas sem média ou sem créditos ficam de fora.
 */
export function mediaPonderada(itens: readonly ItemPonderada[], opcoes: OpcoesPonderada = {}): ResultadoPonderada {
  const incluirReprovadas = opcoes.incluirReprovadas ?? true;
  let soma = 0;
  let creditos = 0;
  let disciplinas = 0;
  for (const item of itens) {
    if (item.media === null || !Number.isFinite(item.media)) continue;
    if (!(Number.isFinite(item.creditos) && item.creditos > 0)) continue;
    if (!incluirReprovadas && item.reprovada === true) continue;
    soma += item.media * item.creditos;
    creditos += item.creditos;
    disciplinas += 1;
  }
  return { media: creditos > 0 ? soma / creditos : null, creditos, disciplinas };
}
