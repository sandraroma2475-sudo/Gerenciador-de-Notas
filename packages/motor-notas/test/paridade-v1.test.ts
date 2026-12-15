/**
 * Paridade com a v1: o motor novo dá os mesmos resultados que o código antigo
 * (copiado em ./v1), exceto nas diferenças intencionais documentadas em
 * docs/adr/0005-motor-de-notas.md. Cada exclusão abaixo aponta para uma delas.
 */
import fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  type Avaliacao,
  type Componente,
  type Criterio,
  calcularMedia,
  calcularNotaNecessaria,
  type Estrategia,
  mediaPonderada,
} from '../src/index.ts';
import { calcularMediaDisciplinaAnual, calcularMediasDisciplinas, calculateOverviewStats } from './v1/app-excerpts.js';
import { type AvaliacaoV1, calcMedia, calcMediaPorTipo, calcNotaNecessaria } from './v1/calculations.js';
import { calcularMediaPersonalizada, type FormulaV1 } from './v1/formulaEvaluator.js';

// A v1 escreve muito no console (inclusive a cada passo da busca binária).
beforeAll(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterAll(() => {
  vi.restoreAllMocks();
});

const TIPOS_V1 = ['Prova', 'Atividade', 'Trabalho', 'Portfólio', 'Extensão'] as const;

interface Especificacao {
  tipo: string;
  notaMaxima: number | undefined;
  /** Fração da nota máxima em décimos de milésimo; `null` = sem nota. */
  fracao: number | null;
  peso: number;
  salva: boolean | undefined;
}

const arbEspecificacao = (opcoes: { salvaFalse?: boolean; semNota?: boolean } = {}) =>
  fc.record({
    tipo: fc.constantFrom(...TIPOS_V1),
    notaMaxima: fc.constantFrom<number | undefined>(undefined, 10, 5, 20, 100),
    fracao:
      opcoes.semNota === false
        ? fc.integer({ min: 0, max: 10_000 })
        : fc.option(fc.integer({ min: 0, max: 10_000 }), { nil: null, freq: 4 }),
    peso: fc.integer({ min: 0, max: 1000 }).map((k) => k / 100),
    salva: opcoes.salvaFalse === false ? fc.constant(undefined) : fc.constantFrom(undefined, true, true, false),
  });

/** Nota com 2 casas, como as digitadas na v1 (que arredonda entradas em 2 casas). */
function nota(especificacao: Especificacao, escala: number): number | null {
  if (especificacao.fracao === null) return null;
  const maxima = especificacao.notaMaxima ?? escala;
  return Math.round((especificacao.fracao * maxima) / 100) / 100;
}

function paraV1(especificacoes: Especificacao[], escala: number): AvaliacaoV1[] {
  return especificacoes.map((e, i) => ({
    id: `a${i}`,
    nome: `A${i}`,
    tipo: e.tipo,
    nota: nota(e, escala),
    ...(e.notaMaxima === undefined ? {} : { nota_maxima: e.notaMaxima }),
    peso: e.peso,
    ...(e.salva === undefined ? {} : { salva: e.salva }),
  }));
}

function paraV2(especificacoes: Especificacao[], escala: number): Avaliacao[] {
  return especificacoes.map((e, i) => ({
    id: `a${i}`,
    nome: `A${i}`,
    tipo: e.tipo,
    nota: nota(e, escala),
    notaMaxima: e.notaMaxima,
    peso: e.peso,
    ativa: e.salva !== false,
  }));
}

function criterio(escala: number, estrategia: Estrategia, extra: Partial<Criterio> = {}): Criterio {
  return { escala, notaMinima: 5, casasDecimais: 2, estrategia, ...extra };
}

const nomes = (ids: readonly string[]) => ids.map((id) => `A${id.slice(1)}`);

/** Perto de um ".5" na última casa os dois arredondamentos podem discordar (diferença intencional). */
function pertoDaFronteira(media: number, casas: number): boolean {
  const deslocado = media * 10 ** casas;
  return Math.abs(deslocado - Math.floor(deslocado) - 0.5) < 1e-6;
}

const descarteV2 = (quantidade: number) =>
  quantidade > 0 ? { descartarMenores: { quantidade, tipos: ['Atividade'] } } : {};

describe('paridade com a v1: média', () => {
  it('ponderada = calcMedia (bit a bit), inclusive descarte e faltante como zero', () => {
    fc.assert(
      fc.property(
        fc.array(arbEspecificacao(), { maxLength: 12 }),
        fc.constantFrom(10, 100, 5),
        fc.integer({ min: 0, max: 3 }),
        fc.boolean(),
        (especificacoes, escala, descarte, faltanteComoZero) => {
          // Diferença intencional 1: com faltante = zero, a v2 também pode descartar a atividade sem nota.
          fc.pre(
            !(
              faltanteComoZero &&
              descarte > 0 &&
              especificacoes.some((e) => e.salva !== false && e.fracao === null && e.tipo === 'Atividade')
            ),
          );
          const v1 = calcMedia(paraV1(especificacoes, escala), escala, {
            discardLowerAtividade: descarte || false,
            missingAsZero: faltanteComoZero,
          });
          const v2 = calcularMedia({
            criterio: criterio(escala, { tipo: 'ponderada', faltanteComoZero, ...descarteV2(descarte) }),
            avaliacoes: paraV2(especificacoes, escala),
          });
          expect(v2.media).toBe(v1.media);
          expect(nomes(v2.descartadas)).toEqual(v1.detalhamento.avaliacoesDescartadas?.map((d) => d.nome) ?? []);
        },
      ),
      { numRuns: 3000 },
    );
  });

  it('por tipo = calcMediaPorTipo (bit a bit)', () => {
    fc.assert(
      fc.property(
        fc.array(arbEspecificacao(), { maxLength: 12 }),
        fc.constantFrom(10, 100),
        fc.integer({ min: 0, max: 2 }),
        fc.record({
          Prova: fc.integer({ min: 0, max: 5 }),
          Atividade: fc.integer({ min: 0, max: 5 }),
          Trabalho: fc.integer({ min: 0, max: 5 }),
        }),
        fc.boolean(),
        (especificacoes, escala, descarte, pesos, faltanteV1) => {
          const v1 = calcMediaPorTipo(paraV1(especificacoes, escala), escala, {
            modo_calculo: 'por_tipo',
            pesos_por_tipo: pesos,
            discardLowerAtividade: descarte || false,
            missingAsZero: faltanteV1,
          });
          // A migração troca peso 0 por 1 (a v1 fazia `peso || 1`) e desliga o faltante (a v1 o ignorava aqui).
          const pesosMigrados = Object.fromEntries(Object.entries(pesos).map(([t, p]) => [t, p || 1]));
          const v2 = calcularMedia({
            criterio: criterio(escala, { tipo: 'porTipo', pesosPorTipo: pesosMigrados, ...descarteV2(descarte) }),
            avaliacoes: paraV2(especificacoes, escala),
          });
          expect(v2.media).toBe(v1.media);
          expect(nomes(v2.descartadas)).toEqual(v1.detalhamento.avaliacoesDescartadas?.map((d) => d.nome) ?? []);
        },
      ),
      { numRuns: 3000 },
    );
  });

  const VARIAVEIS = ['P', 'E', 'T', 'P1', 'P2', 'P3', 'E1', 'E2', 'T1'];
  const arbNumero = fc.integer({ min: 0, max: 100 }).map((k) => String(k / 10));
  const { expr: arbExpressao } = fc.letrec<{ expr: string; folha: string }>((tie) => ({
    expr: fc.oneof(
      { depthSize: 'small' },
      tie('folha'),
      fc.tuple(tie('expr'), fc.constantFrom('+', '-', '*', '/'), tie('expr')).map(([a, op, b]) => `${a} ${op} ${b}`),
      tie('expr').map((e) => `(${e})`),
    ),
    folha: fc.oneof(fc.constantFrom(...VARIAVEIS), arbNumero),
  }));
  const arbComparacao = fc
    .tuple(arbExpressao, fc.constantFrom('>=', '<=', '>', '<', '==', '!='), arbExpressao)
    .map(([a, op, b]) => ({ texto: `${a} ${op} ${b}`, esquerda: a, direita: b }));

  const arbAvaliacoesDeFormula = fc
    .tuple(
      fc.integer({ min: 0, max: 3 }),
      fc.integer({ min: 0, max: 2 }),
      fc.integer({ min: 0, max: 1 }),
      fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 6, maxLength: 6 }),
      fc.array(fc.integer({ min: 0, max: 300 }), { minLength: 6, maxLength: 6 }),
    )
    .map(([provas, atividades, trabalhos, notas, pesos]) => {
      const tipos = [
        ...Array<string>(provas).fill('Prova'),
        ...Array<string>(atividades).fill('Atividade'),
        ...Array<string>(trabalhos).fill('Trabalho'),
      ];
      return tipos.map<Especificacao>((tipo, i) => ({
        tipo,
        notaMaxima: 10,
        fracao: (notas[i] ?? 0) * 10,
        peso: (pesos[i] ?? 0) / 100,
        salva: true,
      }));
    });

  const resultadoV2Formula = (avaliacoes: Avaliacao[], expressao: string) =>
    calcularMedia({ criterio: criterio(10, { tipo: 'formula', expressao }), avaliacoes });
  const mediaV2Formula = (avaliacoes: Avaliacao[], expressao: string) =>
    resultadoV2Formula(avaliacoes, expressao).media;
  /** Diferença intencional 8: divisão por zero no meio da conta é erro (a v1 aceitava Infinity no meio). */
  const divisaoPorZeroNoMeio = (avaliacoes: Avaliacao[], expressao: string) =>
    ['divisao_por_zero', 'resultado_invalido'].includes(
      resultadoV2Formula(avaliacoes, expressao).erroFormula?.codigo ?? '',
    );

  it('fórmula simples = calcularMediaPersonalizada', () => {
    fc.assert(
      fc.property(arbAvaliacoesDeFormula, arbExpressao, (especificacoes, expressao) => {
        const v1 = calcularMediaPersonalizada(paraV1(especificacoes, 10), {
          tipo: 'simples',
          formula_se_verdadeiro: expressao,
        });
        const avaliacoes = paraV2(especificacoes, 10);
        const v2 = mediaV2Formula(avaliacoes, expressao);
        // Diferença intencional 7: sem nenhuma nota a v2 não calcula (a v1 usava P = E = T = 0).
        if (especificacoes.length === 0) {
          expect(v2).toBeNull();
          return;
        }
        if (v2 === null && v1.media !== null && divisaoPorZeroNoMeio(avaliacoes, expressao)) return;
        expect(v2).toBe(v1.media);
      }),
      { numRuns: 3000 },
    );
  });

  it('fórmula condicional = calcularMediaPersonalizada (migrada para se(...))', () => {
    fc.assert(
      fc.property(
        arbAvaliacoesDeFormula,
        arbComparacao,
        arbExpressao,
        arbExpressao,
        (especificacoes, condicao, seVerdadeiro, seFalso) => {
          const config: FormulaV1 = {
            tipo: 'condicional',
            condicao: condicao.texto,
            formula_se_verdadeiro: seVerdadeiro,
            formula_se_falso: seFalso,
          };
          const avaliacoes = paraV2(especificacoes, 10);
          const v1 = calcularMediaPersonalizada(paraV1(especificacoes, 10), config).media;
          const expressao = `se(${condicao.texto}; ${seVerdadeiro}; ${seFalso})`;
          const v2 = mediaV2Formula(avaliacoes, expressao);
          if (v1 === v2) return;
          if (v2 === null && divisaoPorZeroNoMeio(avaliacoes, expressao)) return; // diferença 8
          if (especificacoes.length === 0 && v2 === null) return; // diferença 7
          // Diferenças intencionais 2 e 3: comparações com tolerância de 1e-9 e
          // condição com erro (variável inexistente) não vira "falso" em silêncio.
          const esquerda = mediaV2Formula(avaliacoes, condicao.esquerda);
          const direita = mediaV2Formula(avaliacoes, condicao.direita);
          const condicaoValida = esquerda !== null && direita !== null;
          if (condicaoValida && Math.abs(esquerda - direita) < 1e-6) return;
          if (!condicaoValida && v2 === null) return;
          expect(v2).toBe(v1);
        },
      ),
      { numRuns: 3000 },
    );
  });
});

describe('paridade com a v1: disciplina inteira (arredondamento e situação)', () => {
  it('calcularMediasDisciplinas (padrão, por tipo e fórmula) dá a mesma média exibida e situação', () => {
    const situacaoV1ParaV2 = { aprovado: 'aprovado', alerta: 'atencao', reprovado: 'reprovado' } as const;
    fc.assert(
      fc.property(
        fc.array(arbEspecificacao(), { maxLength: 10 }),
        fc.constantFrom('padrao', 'por_tipo', 'personalizado') as fc.Arbitrary<'padrao' | 'por_tipo' | 'personalizado'>,
        fc.constantFrom(1, 2, 3),
        fc.constantFrom(5, 6, 7),
        (especificacoes, modo, casas, limite) => {
          const formula = '(P + E) / 2';
          const [v1] = calcularMediasDisciplinas([
            {
              id: 'D',
              nome: 'D',
              creditos: 4,
              config: {
                escala: 10,
                arredondamento_decimais: casas,
                regra_aprovacao: { limite, tipo: '>=' },
                modo_calculo: modo,
                formula_personalizada: { tipo: 'simples', formula_se_verdadeiro: formula },
              },
              avaliacoes: paraV1(especificacoes, 10),
            },
          ]);
          const estrategia: Estrategia =
            modo === 'padrao'
              ? { tipo: 'ponderada' }
              : modo === 'por_tipo'
                ? { tipo: 'porTipo', pesosPorTipo: { Prova: 1, Atividade: 1, Trabalho: 1 } }
                : { tipo: 'formula', expressao: formula };
          // Fórmulas da v1 contavam avaliações não salvas; a v2 ignora as desligadas (diferença 4).
          const avaliacoes = paraV2(especificacoes, 10).map((a) =>
            modo === 'personalizado' ? { ...a, ativa: true } : a,
          );
          const v2 = calcularMedia({
            criterio: criterio(10, estrategia, { casasDecimais: casas, notaMinima: limite }),
            avaliacoes,
          });
          if (v1 === undefined) throw new Error('v1 não devolveu a disciplina');
          if (especificacoes.length === 0) {
            expect(v1.status).toBe('pendente');
            expect(v2.situacao).toBe('indefinido');
            return;
          }
          const algumaNota = avaliacoes.some((a) => a.ativa !== false && a.nota !== null);
          if (modo === 'personalizado' && !algumaNota) {
            expect(v2.situacao).toBe('indefinido'); // diferença 7
            return;
          }
          if (v2.media === null) {
            expect(v1.mediaAtual).toBeNull();
            return;
          }
          // Diferença intencional 5: arredondamento correto em base 10 (4,995 → 5,00).
          if (pertoDaFronteira(v2.media, casas)) return;
          expect(v2.mediaArredondada).toBe(v1.mediaAtual);
          const esperada = v1.status === 'indefinido' ? 'indefinido' : situacaoV1ParaV2[v1.status as 'aprovado'];
          expect(v2.situacao).toBe(esperada);
        },
      ),
      { numRuns: 2000 },
    );
  });

  it('disciplina anual (subdisciplinas + provas integradoras) = estratégia composta', () => {
    const arbSub = fc.record({
      creditos: fc.integer({ min: 1, max: 6 }),
      especificacoes: fc.array(arbEspecificacao({ salvaFalse: false }), { maxLength: 5 }),
      descartar: fc.boolean(),
    });
    fc.assert(
      fc.property(
        fc.array(arbSub, { minLength: 1, maxLength: 4 }),
        fc.array(fc.option(fc.integer({ min: 0, max: 1000 }), { nil: null, freq: 3 }), { maxLength: 4 }),
        fc.constantFrom([60, 40], [70, 30], [50, 50], [80, 20]),
        (subs, notasPI, [pesoSubs, pesoPIs]) => {
          const v1 = calcularMediaDisciplinaAnual({
            id: 'ANUAL',
            nome: 'Anual',
            tipo_disciplina: 'anual',
            config: { escala: 10, peso_subdisciplinas: pesoSubs, peso_provas_gerais: pesoPIs },
            subdisciplinas: subs.map((sub, i) => ({
              id: `s${i}`,
              nome: `S${i}`,
              creditos: sub.creditos,
              config: { descartar_menor_atividades: sub.descartar },
              avaliacoes: paraV1(sub.especificacoes, 10).map((a) => ({ ...a, id: `s${i}-${a.id}` })),
            })),
            provas_integradoras: notasPI.map((n, i) => ({
              id: `pi${i}`,
              nome: `PI${i}`,
              nota: n === null ? null : n / 100,
              nota_maxima: 10,
            })),
          });
          const componentes: Componente[] = subs.map((sub, i) => ({
            id: `s${i}`,
            nome: `S${i}`,
            creditos: sub.creditos,
            estrategia: { tipo: 'ponderada', ...descarteV2(sub.descartar ? 1 : 0) },
            avaliacoes: paraV2(sub.especificacoes, 10).map((a) => ({ ...a, id: `s${i}-${a.id}` })),
          }));
          const v2 = calcularMedia({
            criterio: criterio(
              10,
              { tipo: 'composta', pesoComponentes: pesoSubs, pesoGerais: pesoPIs },
              { margemAtencao: 1 },
            ),
            avaliacoes: notasPI.map((n, i) => ({
              id: `pi${i}`,
              nome: `PI${i}`,
              tipo: 'Prova integradora',
              nota: n === null ? null : n / 100,
              notaMaxima: 10,
              peso: 1,
            })),
            componentes,
          });
          if (v2.media === null) {
            expect(v1.mediaAtual).toBeNull();
            expect(v1.status).toBe('pendente');
            return;
          }
          // A v1 só expõe a média arredondada; a v2 calcula as provas gerais normalizadas
          // (mesmo valor, com ruído de ponto flutuante na 15ª casa).
          expect(Math.abs(v2.media - (v1.mediaAtual ?? Number.NaN))).toBeLessThanOrEqual(0.005 + 1e-9);
          if (pertoDaFronteira(v2.media, 2)) return;
          expect(v2.mediaArredondada).toBe(v1.mediaAtual);
          expect(v2.situacao).toBe(v1.status);
        },
      ),
      { numRuns: 2000 },
    );
  });

  it('média geral = calculateOverviewStats', () => {
    const arbDisciplina = fc.record({
      mediaAtual: fc.option(
        fc.integer({ min: 0, max: 1000 }).map((k) => k / 100),
        { nil: null },
      ),
      creditos: fc.integer({ min: 0, max: 8 }),
    });
    fc.assert(
      fc.property(fc.array(fc.array(arbDisciplina, { maxLength: 8 }), { maxLength: 6 }), (semestres) => {
        const v1 = calculateOverviewStats(semestres.map((disciplinas) => ({ disciplinas })));
        const v2 = mediaPonderada(semestres.flat().map((d) => ({ media: d.mediaAtual, creditos: d.creditos })));
        if (v1.mediaGeral === null) expect(v2.media).toBeNull();
        else expect(v2.media).toBeCloseTo(v1.mediaGeral, 9);
        expect(v2.creditos).toBe(v1.totalCreditos);
      }),
      { numRuns: 2000 },
    );
  });
});

describe('paridade com a v1: nota necessária', () => {
  const statusV2 = { ja_atingido: 'ja_atingida', impossivel: 'impossivel', viavel: 'possivel' } as const;

  it('fórmula fechada da v1 (modo padrão, sem descarte) ≈ busca da v2', () => {
    fc.assert(
      fc.property(
        fc.array(arbEspecificacao({ salvaFalse: false }), { minLength: 1, maxLength: 10 }),
        fc.nat(),
        fc.integer({ min: 10, max: 90 }).map((k) => k / 10),
        (especificacoes, qual, meta) => {
          const indice = qual % especificacoes.length;
          const alvo = especificacoes[indice] as Especificacao;
          fc.pre(alvo.peso > 0);
          const v1 = calcNotaNecessaria(paraV1(especificacoes, 10), meta, `a${indice}`, 10);
          const v2 = calcularNotaNecessaria(
            { criterio: criterio(10, { tipo: 'ponderada' }), avaliacoes: paraV2(especificacoes, 10) },
            { alvos: [`a${indice}`], meta },
          );
          const exata = v1.notaNecessariaReal as number;
          const maxima = alvo.notaMaxima ?? 10;
          // Na fronteira exata (precisa de 0 ou da nota máxima) a tolerância da v2 decide.
          if (Math.abs(exata) < 1e-6 || Math.abs(exata - maxima) < 1e-6) return;
          expect(v2.status).toBe(statusV2[v1.status as keyof typeof statusV2]);
          if (v2.status === 'possivel') {
            const encontrada = v2.notas[`a${indice}`] as number;
            expect(encontrada).toBeGreaterThanOrEqual(exata - 1e-6);
            expect(encontrada).toBeLessThanOrEqual(exata + 0.01 + 1e-6);
          }
        },
      ),
      { numRuns: 2000 },
    );
  });

  it('busca binária da v1 (por tipo) ≈ busca da v2', () => {
    fc.assert(
      fc.property(
        fc.array(arbEspecificacao({ salvaFalse: false }), { minLength: 1, maxLength: 10 }),
        fc.nat(),
        fc.integer({ min: 10, max: 90 }).map((k) => k / 10),
        (especificacoes, qual, meta) => {
          const indice = qual % especificacoes.length;
          const config = { modo_calculo: 'por_tipo', pesos_por_tipo: { Prova: 3, Atividade: 1, Trabalho: 2 } };
          const chamarV1 = () =>
            calcNotaNecessaria(
              paraV1(especificacoes, 10),
              meta,
              `a${indice}`,
              10,
              { discardLowerAtividade: false, missingAsZero: false },
              (avaliacoes, escala, opcoes) => calcMediaPorTipo(avaliacoes, escala, { ...config, ...opcoes }),
            );
          let v1: ReturnType<typeof chamarV1>;
          try {
            v1 = chamarV1();
          } catch {
            // Defeito da v1: quebra (TypeError em null.toFixed) quando a média não pode ser
            // calculada, ex.: única avaliação com peso 0. A v2 responde "indefinida" (diferença 6).
            const v2 = calcularNotaNecessaria(
              {
                criterio: criterio(10, { tipo: 'porTipo', pesosPorTipo: config.pesos_por_tipo }),
                avaliacoes: paraV2(especificacoes, 10),
              },
              { alvos: [`a${indice}`], meta },
            );
            expect(v2.status).toBe('indefinida');
            return;
          }
          const v2 = calcularNotaNecessaria(
            {
              criterio: criterio(10, { tipo: 'porTipo', pesosPorTipo: config.pesos_por_tipo }),
              avaliacoes: paraV2(especificacoes, 10),
            },
            { alvos: [`a${indice}`], meta },
          );
          // Defeito da v1: se a meta só é atingida muito perto da nota máxima, a busca
          // termina sem acerto e devolve "viável com nota 0". A v2 corrige (diferença 6).
          if (v1.status === 'viavel' && v1.notaNecessaria === 0) return;
          expect(v2.status).toBe(statusV2[v1.status as keyof typeof statusV2]);
          if (v2.status === 'possivel') {
            const encontrada = v2.notas[`a${indice}`] as number;
            const v1Encontrada = v1.notaNecessaria as number;
            // A v2 nunca pede mais que a v1 (até o arredondamento para 2 casas)...
            expect(encontrada).toBeLessThanOrEqual(v1Encontrada + 0.006);
            // ...e pode pedir um pouco menos: a v1 comparava a média com ruído de ponto
            // flutuante (2,3999999999999995 < 2,4) e exigia 2,41 quando 2,40 bastava.
            expect(v1Encontrada - encontrada).toBeLessThanOrEqual(0.025);
          }
        },
      ),
      { numRuns: 1000 },
    );
  });
});
