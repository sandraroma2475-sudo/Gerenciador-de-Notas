import { compilarFormula, executarFormula } from './formula/index.ts';
import { arredondar, chaveDoTipo, estaAtiva, notaMaximaEfetiva, pesoValido, temNota } from './numeros.ts';
import { classificarSituacao } from './situacao.ts';
import type {
  Avaliacao,
  Criterio,
  DisciplinaCalculo,
  EstrategiaComposta,
  EstrategiaFormula,
  EstrategiaPonderada,
  EstrategiaPorTipo,
  EstrategiaSimples,
  MediaDoTipo,
  MotivoSemMedia,
  Passo,
  RegraDescarte,
  ResultadoComponente,
  ResultadoMedia,
  ResultadoParcial,
} from './tipos.ts';
import { montarVariaveis } from './variaveis.ts';

export interface OpcoesCalculo {
  /** Gera os passos do detalhamento. Desligar acelera simulações. Padrão: `true`. */
  readonly detalhar?: boolean;
}

/** Uma avaliação pronta para a conta: nota numérica e nota máxima efetiva. */
interface Item {
  readonly avaliacao: Avaliacao;
  readonly nota: number;
  readonly notaMaxima: number;
}

type Registro = Passo[] | null;

function semMedia(
  motivo: MotivoSemMedia,
  passos: readonly Passo[],
  extras: Partial<ResultadoParcial> = {},
): ResultadoParcial {
  return { media: null, consideradas: [], descartadas: [], semNota: [], passos, motivo, ...extras };
}

/** Separa as avaliações ativas em itens com nota (ou zero) e ids sem nota. */
function prepararItens(
  avaliacoes: readonly Avaliacao[],
  escala: number,
  faltanteComoZero: boolean,
  registro: Registro,
): { itens: Item[]; semNota: string[] } {
  const itens: Item[] = [];
  const semNota: string[] = [];
  for (const avaliacao of avaliacoes) {
    if (!estaAtiva(avaliacao)) continue;
    const notaMaxima = notaMaximaEfetiva(avaliacao, escala);
    if (temNota(avaliacao)) {
      itens.push({ avaliacao, nota: avaliacao.nota, notaMaxima });
      continue;
    }
    semNota.push(avaliacao.id);
    registro?.push({
      tipo: 'faltante',
      avaliacaoId: avaliacao.id,
      nome: avaliacao.nome,
      comoZero: faltanteComoZero,
    });
    if (faltanteComoZero) itens.push({ avaliacao, nota: 0, notaMaxima });
  }
  return { itens, semNota };
}

/**
 * Descarta as N menores notas normalizadas dos tipos da regra. Só descarta se
 * sobrar pelo menos uma avaliação desses tipos (como na v1). Empate: sai a
 * que aparece primeiro na lista.
 */
function aplicarDescarte(
  itens: readonly Item[],
  regra: RegraDescarte | undefined,
  registro: Registro,
): { mantidos: Item[]; descartados: Item[] } {
  const quantidade = regra ? Math.trunc(regra.quantidade) : 0;
  if (regra === undefined || !(quantidade > 0)) return { mantidos: [...itens], descartados: [] };

  const tipos = new Set(regra.tipos.map(chaveDoTipo));
  const candidatos = itens.filter((item) => tipos.has(chaveDoTipo(item.avaliacao.tipo)));
  if (candidatos.length <= quantidade) return { mantidos: [...itens], descartados: [] };

  const descartados = candidatos
    .map((item, indice) => ({ item, indice, normalizada: item.nota / item.notaMaxima }))
    .sort((a, b) => a.normalizada - b.normalizada || a.indice - b.indice)
    .slice(0, quantidade)
    .map(({ item }) => item);

  descartados.forEach((item, indice) => {
    registro?.push({
      tipo: 'descarte',
      avaliacaoId: item.avaliacao.id,
      nome: item.avaliacao.nome,
      nota: item.nota,
      notaMaxima: item.notaMaxima,
      ordem: indice + 1,
      quantidade,
    });
  });

  const fora = new Set(descartados);
  return { mantidos: itens.filter((item) => !fora.has(item)), descartados };
}

const ids = (itens: readonly Item[]): string[] => itens.map((item) => item.avaliacao.id);

function calcularPonderada(
  avaliacoes: readonly Avaliacao[],
  escala: number,
  estrategia: EstrategiaPonderada,
  detalhar: boolean,
): ResultadoParcial {
  const passos: Passo[] = [];
  const registro = detalhar ? passos : null;
  const { itens, semNota } = prepararItens(avaliacoes, escala, estrategia.faltanteComoZero === true, registro);
  const { mantidos, descartados } = aplicarDescarte(itens, estrategia.descartarMenores, registro);
  const base = { semNota, descartadas: ids(descartados) };

  if (mantidos.length === 0) return semMedia('sem_avaliacoes_com_nota', passos, base);

  let somaPesos = 0;
  for (const item of mantidos) somaPesos += pesoValido(item.avaliacao.peso);
  if (somaPesos === 0) return semMedia('soma_dos_pesos_zero', passos, base);

  // Mesma ordem de operações da v1, para o resultado ser idêntico bit a bit.
  let somaNormalizada = 0;
  for (const item of mantidos) {
    const peso = pesoValido(item.avaliacao.peso);
    const contribuicao = (item.nota / item.notaMaxima) * (peso / somaPesos);
    somaNormalizada += contribuicao;
    registro?.push({
      tipo: 'contribuicao',
      avaliacaoId: item.avaliacao.id,
      nome: item.avaliacao.nome,
      nota: item.nota,
      notaMaxima: item.notaMaxima,
      peso,
      somaPesos,
      contribuicao,
    });
  }
  const media = somaNormalizada * escala;
  registro?.push({ tipo: 'resultado', media, escala });
  return { media, consideradas: ids(mantidos), passos, ...base };
}

function pesoDoTipo(estrategia: EstrategiaPorTipo, chave: string): number {
  for (const [tipo, peso] of Object.entries(estrategia.pesosPorTipo)) {
    if (chaveDoTipo(tipo) === chave && Number.isFinite(peso)) return peso;
  }
  return estrategia.pesoTiposNaoListados ?? 1;
}

function calcularPorTipo(
  avaliacoes: readonly Avaliacao[],
  escala: number,
  estrategia: EstrategiaPorTipo,
  detalhar: boolean,
): ResultadoParcial {
  const passos: Passo[] = [];
  const registro = detalhar ? passos : null;
  const { itens, semNota } = prepararItens(avaliacoes, escala, estrategia.faltanteComoZero === true, registro);
  if (itens.length === 0) return semMedia('sem_avaliacoes_com_nota', passos, { semNota });

  const grupos = new Map<string, { nome: string; itens: Item[] }>();
  for (const item of itens) {
    const chave = chaveDoTipo(item.avaliacao.tipo);
    const grupo = grupos.get(chave);
    if (grupo) grupo.itens.push(item);
    else grupos.set(chave, { nome: item.avaliacao.tipo.trim() || 'Outros', itens: [item] });
  }

  const consideradas: string[] = [];
  const descartadas: string[] = [];
  const mediasPorTipo: MediaDoTipo[] = [];
  let somaPesosFinais = 0;
  let somaMediasPonderadas = 0;

  for (const [chave, grupo] of grupos) {
    const { mantidos, descartados } = aplicarDescarte(grupo.itens, estrategia.descartarMenores, registro);
    descartadas.push(...ids(descartados));

    let somaPesos = 0;
    for (const item of mantidos) somaPesos += pesoValido(item.avaliacao.peso);
    if (somaPesos === 0) {
      registro?.push({ tipo: 'tipoSemPeso', tipoAvaliacao: grupo.nome });
      continue;
    }

    let somaPonderada = 0;
    for (const item of mantidos) {
      const peso = pesoValido(item.avaliacao.peso);
      somaPonderada += (item.nota / item.notaMaxima) * peso;
      registro?.push({
        tipo: 'contribuicao',
        avaliacaoId: item.avaliacao.id,
        nome: item.avaliacao.nome,
        nota: item.nota,
        notaMaxima: item.notaMaxima,
        peso,
        somaPesos,
        contribuicao: ((item.nota / item.notaMaxima) * peso) / somaPesos,
      });
    }
    const mediaNormalizada = somaPonderada / somaPesos;
    const peso = pesoDoTipo(estrategia, chave);
    somaPesosFinais += peso;
    somaMediasPonderadas += mediaNormalizada * peso;
    consideradas.push(...ids(mantidos));
    mediasPorTipo.push({
      tipo: grupo.nome,
      media: mediaNormalizada * escala,
      pesoDoTipo: peso,
      avaliacoes: mantidos.length,
    });
    registro?.push({
      tipo: 'mediaDoTipo',
      tipoAvaliacao: grupo.nome,
      media: mediaNormalizada * escala,
      pesoDoTipo: peso,
    });
  }

  const base = { semNota, descartadas, mediasPorTipo };
  if (somaPesosFinais === 0) return semMedia('soma_dos_pesos_zero', passos, base);

  const media = (somaMediasPonderadas / somaPesosFinais) * escala;
  registro?.push({ tipo: 'resultado', media, escala });
  return { media, consideradas, passos, ...base };
}

function calcularPorFormula(
  avaliacoes: readonly Avaliacao[],
  escala: number,
  estrategia: EstrategiaFormula,
  detalhar: boolean,
): ResultadoParcial {
  const semNota = avaliacoes.filter((a) => estaAtiva(a) && !temNota(a)).map((a) => a.id);
  // Sem nenhuma nota lançada não há média (a v1 calculava com P = E = T = 0 e mostrava "reprovado").
  if (!avaliacoes.some((a) => estaAtiva(a) && temNota(a))) return semMedia('sem_avaliacoes_com_nota', [], { semNota });
  const compilada = compilarFormula(estrategia.expressao);
  if (!compilada.ok) return semMedia('erro_na_formula', [], { semNota, erroFormula: compilada.erro });

  const variaveis = montarVariaveis(avaliacoes, estrategia.grupos);
  const execucao = executarFormula(compilada.programa, variaveis);
  if (!execucao.ok) return semMedia('erro_na_formula', [], { semNota, erroFormula: execucao.erro });

  const passos: Passo[] = [];
  const consideradas = new Set<string>();
  for (const chave of execucao.usadas) {
    const variavel = variaveis.get(chave);
    if (variavel === undefined) continue;
    for (const id of variavel.avaliacoes) consideradas.add(id);
    if (detalhar && variavel.valor !== null)
      passos.push({ tipo: 'variavel', nome: variavel.nome, valor: variavel.valor });
  }
  if (detalhar) {
    for (const definicao of execucao.definicoes) passos.push({ tipo: 'definicao', ...definicao });
    passos.push({ tipo: 'resultado', media: execucao.valor, escala });
  }
  return { media: execucao.valor, consideradas: [...consideradas], descartadas: [], semNota, passos };
}

/** Média de um conjunto de avaliações por uma estratégia simples, sem arredondar. */
export function calcularParcial(
  avaliacoes: readonly Avaliacao[],
  escala: number,
  estrategia: EstrategiaSimples,
  opcoes: OpcoesCalculo = {},
): ResultadoParcial {
  const detalhar = opcoes.detalhar ?? true;
  switch (estrategia.tipo) {
    case 'ponderada':
      return calcularPonderada(avaliacoes, escala, estrategia, detalhar);
    case 'porTipo':
      return calcularPorTipo(avaliacoes, escala, estrategia, detalhar);
    case 'formula':
      return calcularPorFormula(avaliacoes, escala, estrategia, detalhar);
  }
}

function finalizar(
  parcial: ResultadoParcial,
  criterio: Criterio,
  componentes?: readonly ResultadoComponente[],
): ResultadoMedia {
  const mediaArredondada = parcial.media === null ? null : arredondar(parcial.media, criterio.casasDecimais);
  return {
    ...parcial,
    mediaArredondada,
    situacao: classificarSituacao(mediaArredondada, criterio),
    ...(componentes === undefined ? {} : { componentes }),
  };
}

function calcularComposta(
  disciplina: DisciplinaCalculo,
  estrategia: EstrategiaComposta,
  detalhar: boolean,
): ResultadoMedia {
  const { criterio } = disciplina;
  const escala = criterio.escala;
  const pesoComponentes = Math.max(0, pesoValido(estrategia.pesoComponentes));
  const pesoGerais = Math.max(0, pesoValido(estrategia.pesoGerais));
  const pesoTotal = pesoComponentes + pesoGerais;
  const passos: Passo[] = [];

  const componentes: ResultadoComponente[] = (disciplina.componentes ?? []).map((componente) => ({
    componenteId: componente.id,
    nome: componente.nome,
    creditos: componente.creditos,
    ...calcularParcial(componente.avaliacoes, escala, componente.estrategia, { detalhar }),
  }));
  const gerais = calcularPonderada(disciplina.avaliacoes, escala, { tipo: 'ponderada' }, detalhar);

  const juntar = (campo: 'consideradas' | 'descartadas' | 'semNota'): string[] => [
    ...componentes.flatMap((c) => c[campo]),
    ...gerais[campo],
  ];
  const base = { consideradas: juntar('consideradas'), descartadas: juntar('descartadas'), semNota: juntar('semNota') };
  const falhar = (motivo: MotivoSemMedia): ResultadoMedia =>
    finalizar({ ...base, media: null, passos, motivo }, criterio, componentes);

  if (pesoTotal === 0) return falhar('soma_dos_pesos_zero');

  // Parte dos componentes: média ponderada pelos créditos, só com todos completos (v1).
  let mediaComponentes: number | null = null;
  if (pesoComponentes > 0) {
    if (componentes.length === 0) return falhar('sem_componentes');
    let soma = 0;
    let creditos = 0;
    let completos = true;
    for (const componente of componentes) {
      if (detalhar) {
        passos.push({
          tipo: 'componente',
          componenteId: componente.componenteId,
          nome: componente.nome,
          creditos: componente.creditos,
          media: componente.media,
        });
      }
      if (componente.media === null) {
        completos = false;
        continue;
      }
      soma += componente.media * componente.creditos;
      creditos += componente.creditos;
    }
    mediaComponentes = completos && creditos > 0 ? soma / creditos : null;
    if (detalhar) passos.push({ tipo: 'parte', parte: 'componentes', peso: pesoComponentes, media: mediaComponentes });
  }

  if (pesoGerais > 0 && detalhar) {
    passos.push({ tipo: 'parte', parte: 'gerais', peso: pesoGerais, media: gerais.media });
    passos.push(...gerais.passos.filter((p) => p.tipo !== 'resultado'));
  }

  if (pesoComponentes > 0 && mediaComponentes === null) return falhar('componentes_incompletos');
  if (pesoGerais > 0 && gerais.media === null) return falhar('gerais_sem_nota');

  // Mesma forma da v1 (parte * peso/100 + parte * peso/100) quando os pesos somam 100.
  const media =
    (mediaComponentes ?? 0) * (pesoComponentes / pesoTotal) + (gerais.media ?? 0) * (pesoGerais / pesoTotal);
  if (detalhar) passos.push({ tipo: 'resultado', media, escala });
  return finalizar({ ...base, media, passos }, criterio, componentes);
}

function criterioValido(criterio: Criterio): boolean {
  return (
    Number.isFinite(criterio.escala) &&
    criterio.escala > 0 &&
    Number.isFinite(criterio.notaMinima) &&
    Number.isFinite(criterio.casasDecimais)
  );
}

/**
 * Calcula a média de uma disciplina, com detalhamento, média arredondada e
 * situação. Função pura: o mesmo dado sempre dá o mesmo resultado.
 */
export function calcularMedia(disciplina: DisciplinaCalculo, opcoes: OpcoesCalculo = {}): ResultadoMedia {
  const { criterio } = disciplina;
  if (!criterioValido(criterio)) return finalizar(semMedia('criterio_invalido', []), criterio);
  const detalhar = opcoes.detalhar ?? true;
  if (criterio.estrategia.tipo === 'composta') return calcularComposta(disciplina, criterio.estrategia, detalhar);
  return finalizar(
    calcularParcial(disciplina.avaliacoes, criterio.escala, criterio.estrategia, { detalhar }),
    criterio,
  );
}
