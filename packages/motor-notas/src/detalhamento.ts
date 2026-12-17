import type { Passo } from './tipos.ts';

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 });

/** Número no formato brasileiro, com até 4 casas: 7.25 → "7,25". */
export function formatarNumero(valor: number): string {
  return numero.format(valor + 0);
}

/** Texto em português de um passo do detalhamento do cálculo. */
export function descreverPasso(passo: Passo): string {
  const n = formatarNumero;
  switch (passo.tipo) {
    case 'faltante':
      return passo.comoZero ? `${passo.nome}: sem nota, conta como 0` : `${passo.nome}: sem nota, fica fora do cálculo`;
    case 'descarte':
      return passo.quantidade === 1
        ? `${passo.nome} (${n(passo.nota)}/${n(passo.notaMaxima)}) descartada: é a menor nota`
        : `${passo.nome} (${n(passo.nota)}/${n(passo.notaMaxima)}) descartada: ${passo.ordem}ª das ${passo.quantidade} menores notas`;
    case 'contribuicao':
      return `${passo.nome}: (${n(passo.nota)}/${n(passo.notaMaxima)}) × (${n(passo.peso)}/${n(passo.somaPesos)}) = ${n(passo.contribuicao)}`;
    case 'mediaDoTipo':
      return `Média de ${passo.tipoAvaliacao}: ${n(passo.media)} (peso ${n(passo.pesoDoTipo)})`;
    case 'tipoSemPeso':
      return `${passo.tipoAvaliacao}: soma dos pesos é zero, tipo fora do cálculo`;
    case 'variavel':
    case 'definicao':
      return `${passo.nome} = ${n(passo.valor)}`;
    case 'componente':
      return `${passo.nome} (${n(passo.creditos)} créditos): ${passo.media === null ? 'ainda sem média' : n(passo.media)}`;
    case 'parte':
      return `${passo.parte === 'componentes' ? 'Partes' : 'Avaliações gerais'} (peso ${n(passo.peso)}): ${
        passo.media === null ? 'ainda sem média' : n(passo.media)
      }`;
    case 'resultado':
      return `Média: ${n(passo.media)} (escala ${n(passo.escala)})`;
  }
}
