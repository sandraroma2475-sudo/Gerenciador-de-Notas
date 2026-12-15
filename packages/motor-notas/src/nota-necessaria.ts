import { calcularMedia } from './media.ts';
import { arredondar, arredondarParaCima, notaMaximaEfetiva, TOLERANCIA } from './numeros.ts';
import type { Avaliacao, DisciplinaCalculo, Situacao } from './tipos.ts';

export interface OpcoesNotaNecessaria {
  /**
   * Avaliações cuja nota será buscada. Com mais de uma, todas recebem a mesma
   * proporção da nota máxima ("quanto preciso tirar na P2 e na P3?").
   */
  readonly alvos: readonly string[];
  /** Média desejada. Padrão: a nota mínima do critério. */
  readonly meta?: number;
  /**
   * `'bruta'` (padrão) exige a média sem arredondar ≥ meta, como a v1: é a
   * resposta conservadora, que não depende de o professor arredondar.
   * `'arredondada'` aceita a média que, arredondada em `casasDecimais`, chega
   * à meta (a mesma regra da situação); pode dar 0,01 a menos.
   */
  readonly comparar?: 'arredondada' | 'bruta';
}

export type StatusNotaNecessaria = 'ja_atingida' | 'possivel' | 'impossivel' | 'indefinida';

export interface ResultadoNotaNecessaria {
  readonly status: StatusNotaNecessaria;
  readonly meta: number;
  /**
   * Nota necessária em cada alvo, na escala da avaliação, arredondada para
   * cima em 2 casas. Já atingida: zeros. Impossível: as notas máximas.
   */
  readonly notas: Readonly<Record<string, number>>;
  /** Média com essas notas (com as máximas, se impossível). */
  readonly mediaResultante: number | null;
  readonly motivo?: 'sem_alvos' | 'alvo_inexistente' | 'media_indefinida';
}

/** Acima disso a busca linear (fórmulas) anda em passos maiores. */
const PASSOS_MAXIMOS_BUSCA_LINEAR = 20_000;

function todasAsAvaliacoes(disciplina: DisciplinaCalculo): Avaliacao[] {
  return [...disciplina.avaliacoes, ...(disciplina.componentes ?? []).flatMap((c) => c.avaliacoes)];
}

/** Cópia da disciplina com as notas dos alvos trocadas. */
export function comNotas(disciplina: DisciplinaCalculo, notas: ReadonlyMap<string, number>): DisciplinaCalculo {
  const trocar = (avaliacoes: readonly Avaliacao[]): Avaliacao[] =>
    avaliacoes.map((avaliacao) => {
      const nota = notas.get(avaliacao.id);
      return nota === undefined ? avaliacao : { ...avaliacao, nota };
    });
  return {
    ...disciplina,
    avaliacoes: trocar(disciplina.avaliacoes),
    ...(disciplina.componentes === undefined
      ? {}
      : { componentes: disciplina.componentes.map((c) => ({ ...c, avaliacoes: trocar(c.avaliacoes) })) }),
  };
}

/**
 * Estratégias em que uma nota maior pode baixar a média: fórmulas (degraus,
 * como em se(P >= 5; ...; ...)) e descarte das menores notas quando os pesos
 * são diferentes (subir uma nota muda qual avaliação é descartada).
 */
function podeNaoSerMonotona(disciplina: DisciplinaCalculo): boolean {
  const estrategias = [disciplina.criterio.estrategia, ...(disciplina.componentes ?? []).map((c) => c.estrategia)];
  return estrategias.some(
    (e) =>
      e.tipo === 'formula' ||
      ((e.tipo === 'ponderada' || e.tipo === 'porTipo') && (e.descartarMenores?.quantidade ?? 0) > 0),
  );
}

/**
 * Menor nota (em passos de 0,01) que leva a média à meta.
 *
 * Sem fórmula e sem descarte a média é monótona (nota maior nunca baixa a
 * média) e a busca é binária. Nos outros casos a busca é linear, que acha o
 * menor valor mesmo quando a média tem degraus.
 */
export function calcularNotaNecessaria(
  disciplina: DisciplinaCalculo,
  opcoes: OpcoesNotaNecessaria,
): ResultadoNotaNecessaria {
  const { criterio } = disciplina;
  const meta = opcoes.meta ?? criterio.notaMinima;
  const comparar = opcoes.comparar ?? 'bruta';
  const alvos = [...new Set(opcoes.alvos)];
  const indefinida = (motivo: NonNullable<ResultadoNotaNecessaria['motivo']>): ResultadoNotaNecessaria => ({
    status: 'indefinida',
    meta,
    notas: {},
    mediaResultante: null,
    motivo,
  });

  if (alvos.length === 0) return indefinida('sem_alvos');
  const avaliacoes = todasAsAvaliacoes(disciplina);
  const maximos = new Map<string, number>();
  for (const id of alvos) {
    const avaliacao = avaliacoes.find((a) => a.id === id);
    if (avaliacao === undefined) return indefinida('alvo_inexistente');
    maximos.set(id, notaMaximaEfetiva(avaliacao, criterio.escala));
  }

  const maiorMaximo = Math.max(...maximos.values());
  const passosTotais = Math.max(1, Math.round(maiorMaximo * 100));
  const notasExatas = (k: number): Map<string, number> =>
    new Map([...maximos].map(([id, maximo]) => [id, (maximo * k) / passosTotais]));
  const notasRelatadas = (k: number): Map<string, number> =>
    new Map(
      [...maximos].map(([id, maximo]) => [id, Math.min(maximo, arredondarParaCima((maximo * k) / passosTotais, 2))]),
    );
  const media = (notas: ReadonlyMap<string, number>): number | null =>
    calcularMedia(comNotas(disciplina, notas), { detalhar: false }).media;
  const atinge = (valor: number | null): boolean =>
    valor !== null &&
    (comparar === 'bruta' ? valor >= meta - TOLERANCIA : arredondar(valor, criterio.casasDecimais) >= meta);
  const atingeNoPasso = (k: number): boolean => atinge(media(notasExatas(k)));

  const mediaNoZero = media(notasExatas(0));
  if (atinge(mediaNoZero)) {
    return {
      status: 'ja_atingida',
      meta,
      notas: Object.fromEntries(alvos.map((id) => [id, 0])),
      mediaResultante: mediaNoZero,
    };
  }

  const mediaNoMaximo = media(notasExatas(passosTotais));
  const impossivel = (): ResultadoNotaNecessaria =>
    mediaNoMaximo === null && mediaNoZero === null
      ? indefinida('media_indefinida')
      : { status: 'impossivel', meta, notas: Object.fromEntries(maximos), mediaResultante: mediaNoMaximo };

  let k: number | null = null;
  if (!podeNaoSerMonotona(disciplina)) {
    if (!atinge(mediaNoMaximo)) return impossivel();
    let abaixo = 0;
    let acima = passosTotais;
    while (acima - abaixo > 1) {
      const meio = Math.floor((abaixo + acima) / 2);
      if (atingeNoPasso(meio)) acima = meio;
      else abaixo = meio;
    }
    k = acima;
  } else {
    // Busca linear; acima de 20 mil passos, anda em saltos e refina para trás.
    const salto = Math.max(1, Math.ceil(passosTotais / PASSOS_MAXIMOS_BUSCA_LINEAR));
    let anterior = 0;
    for (let passo = salto; anterior < passosTotais; passo += salto) {
      const atual = Math.min(passo, passosTotais);
      if (atual === passosTotais ? atinge(mediaNoMaximo) : atingeNoPasso(atual)) {
        k = atual;
        for (let fino = anterior + 1; fino < atual; fino += 1) {
          if (atingeNoPasso(fino)) {
            k = fino;
            break;
          }
        }
        break;
      }
      anterior = atual;
    }
    if (k === null) return impossivel();
  }

  // As notas relatadas são arredondadas para cima; confere de novo com elas.
  for (let tentativa = k; tentativa <= passosTotais; tentativa += 1) {
    const notas = notasRelatadas(tentativa);
    const resultante = media(notas);
    if (atinge(resultante)) {
      return { status: 'possivel', meta, notas: Object.fromEntries(notas), mediaResultante: resultante };
    }
  }
  return impossivel();
}

export interface CelulaMapa {
  readonly media: number | null;
  readonly situacao: Situacao;
}

export interface MapaDeAprovacao {
  readonly valoresX: readonly number[];
  readonly valoresY: readonly number[];
  /** Linhas por valor de Y, colunas por valor de X. */
  readonly celulas: readonly (readonly CelulaMapa[])[];
}

/**
 * Grade de cenários para duas avaliações ("e se eu tirar X na P2 e Y na P3?"),
 * para desenhar um mapa de calor de situações.
 */
export function mapaDeAprovacao(
  disciplina: DisciplinaCalculo,
  eixos: { readonly eixoX: string; readonly eixoY: string; readonly divisoes?: number },
): MapaDeAprovacao {
  const avaliacoes = todasAsAvaliacoes(disciplina);
  const maximo = (id: string): number => {
    const avaliacao = avaliacoes.find((a) => a.id === id);
    return avaliacao === undefined ? 0 : notaMaximaEfetiva(avaliacao, disciplina.criterio.escala);
  };
  const divisoes = Math.max(1, Math.min(100, Math.trunc(eixos.divisoes ?? 10)));
  const valores = (id: string): number[] =>
    Array.from({ length: divisoes + 1 }, (_, i) => arredondar((maximo(id) * i) / divisoes, 2));
  const valoresX = valores(eixos.eixoX);
  const valoresY = valores(eixos.eixoY);
  const celulas = valoresY.map((y) =>
    valoresX.map((x) => {
      const resultado = calcularMedia(
        comNotas(
          disciplina,
          new Map([
            [eixos.eixoX, x],
            [eixos.eixoY, y],
          ]),
        ),
        { detalhar: false },
      );
      return { media: resultado.mediaArredondada, situacao: resultado.situacao };
    }),
  );
  return { valoresX, valoresY, celulas };
}
