import { calcularMedia } from '@gerenciador/motor-notas';
import fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
// Oráculo: o código de cálculo da v1, copiado sem alterações (ver motor-notas/test/v1).
import { calcularMediasDisciplinas, type DisciplinaV1 } from '../../motor-notas/test/v1/app-excerpts.js';
import { type DisciplinaDados, dadosSchema, lerBackup } from '../src/index.ts';
import { idsEmSequencia } from './exemplos.ts';

beforeAll(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterAll(() => {
  vi.restoreAllMocks();
});

const agora = new Date('2026-12-14T03:00:00.000Z');
const config = (extra: Record<string, unknown> = {}) => ({
  escala: 10,
  regra_aprovacao: { limite: 5, tipo: '>=' },
  arredondamento_decimais: 2,
  descartar_menor_atividades: false,
  missing_as_zero: false,
  ...extra,
});
const avaliacao = (
  id: string,
  tipo: string,
  nota: number | null,
  peso: number,
  extra: Record<string, unknown> = {},
) => ({
  id,
  nome: id,
  tipo,
  nota,
  nota_maxima: 10,
  peso,
  data: '2025-04-10',
  salva: true,
  ...extra,
});

/** Backup da v1 inventado, cobrindo os modos de cálculo e as partes do site antigo. */
function backupV1() {
  return {
    semestres: [
      {
        id: '2025-1',
        nome: '1º Semestre 2025',
        disciplinas: [
          {
            id: 'MAC2166',
            nome: 'Introdução à Computação',
            creditos: 4,
            config: config({ descartar_menor_atividades: 1 }),
            avaliacoes: [
              avaliacao('P1', 'Prova', 7.5, 3),
              avaliacao('P2', 'Prova', 4.2, 3),
              avaliacao('EP1', 'Atividade', 10, 1),
              avaliacao('EP2', 'Atividade', 6, 1),
              avaliacao('EP3', 'Atividade', null, 1),
            ],
            // Campos calculados pela v1: a migração ignora e recalcula.
            mediaAtual: 6.1,
            status: 'aprovado',
            dificuldade: 'media',
            detalhamentoCalculo: { passos: ['...'] },
          },
          {
            id: 'PCC3100',
            nome: 'Representação Gráfica para Projeto',
            creditos: 2,
            config: config({
              modo_calculo: 'por_tipo',
              pesos_por_tipo: { Prova: 0, Atividade: 2, Trabalho: 1 },
              missing_as_zero: true,
            }),
            avaliacoes: [
              avaliacao('P1', 'Prova', 5.5, 1),
              avaliacao('Prancha 1', 'Atividade', 8, 1),
              avaliacao('Prancha 2', 'Atividade', null, 1),
              avaliacao('Projeto', 'Trabalho', 9, 1, { nota_maxima: 20 }),
            ],
          },
          {
            id: 'PMI3102',
            nome: 'Introdução à Engenharia de Minas',
            creditos: 2,
            config: config({
              modo_calculo: 'personalizado',
              formula_personalizada: { tipo: 'simples', formula_se_verdadeiro: '(P1 + P2) / 2 * 0.7 + E * 0.3' },
            }),
            avaliacoes: [
              avaliacao('P1', 'Prova', 6, 1),
              avaliacao('P2', 'Prova', 7, 1),
              avaliacao('L1', 'Atividade', 9, 1),
            ],
          },
          {
            id: 'PQI3101',
            nome: 'Fundamentos das Transformações Químicas',
            creditos: 4,
            config: config({
              modo_calculo: 'personalizado',
              arredondamento_decimais: 1,
              regra_aprovacao: { limite: 6, tipo: '>=' },
              formula_personalizada: {
                tipo: 'condicional',
                condicao: 'P >= 5',
                formula_se_verdadeiro: '0.6 * P + 0.4 * T',
                formula_se_falso: 'P',
              },
            }),
            avaliacoes: [
              avaliacao('P1', 'Prova', 4, 1),
              avaliacao('P2', 'Prova', 7, 2),
              avaliacao('R1', 'Trabalho', 8.5, 1),
            ],
          },
          {
            id: 'AEX0251',
            nome: 'Disciplina com condição inválida',
            creditos: 2,
            config: config({
              modo_calculo: 'personalizado',
              formula_personalizada: {
                tipo: 'condicional',
                condicao: 'P = 5 =',
                formula_se_verdadeiro: '10',
                formula_se_falso: 'P',
              },
            }),
            avaliacoes: [avaliacao('P1', 'Prova', 3, 1)],
          },
          {
            id: 'PMT3100',
            nome: 'Fundamentos de Ciência e Engenharia dos Materiais',
            creditos: 2,
            config: config({ missing_as_zero: true }),
            avaliacoes: [
              avaliacao('P1', 'Prova', 8, 2),
              avaliacao('Lista', 'Atividade', 15, 1, { nota_maxima: 20 }),
              avaliacao('P2', 'Prova', null, 2),
              avaliacao('Rascunho', 'Prova', 0, 5, { salva: false }),
            ],
          },
        ],
      },
      {
        id: '2025-2',
        nome: '2º Semestre 2025',
        disciplinas: [
          {
            id: 'MAC2166',
            nome: 'Introdução à Computação',
            creditos: 4,
            config: config(),
            avaliacoes: [avaliacao('P1', 'Prova', 9, 1)],
          },
        ],
      },
      {
        id: '2025-anual',
        nome: '1º Anual',
        disciplinas: [
          {
            id: '2000101',
            nome: 'Fundamentos Científicos e Modelagem para Engenharia I',
            tipo_disciplina: 'anual',
            creditos: 23,
            config: config({ peso_subdisciplinas: 60, peso_provas_gerais: 40 }),
            subdisciplinas: [
              {
                id: 'sub1',
                nome: 'Cálculo Diferencial e Integral I',
                creditos: 4,
                config: { descartar_menor_atividades: true },
                avaliacoes: [
                  avaliacao('P1', 'Prova', 6, 2),
                  avaliacao('L1', 'Atividade', 2, 1),
                  avaliacao('L2', 'Atividade', 9, 1),
                ],
              },
              {
                id: 'sub2',
                nome: 'Física Básica I',
                creditos: 4,
                config: { descartar_menor_atividades: false },
                avaliacoes: [avaliacao('P1', 'Prova', 5, 1)],
              },
            ],
            provas_integradoras: [
              { id: 'pi1', nome: 'PI 1º Sem - 1', semestre: '1º', nota: 7, nota_maxima: 10 },
              { id: 'pi2', nome: 'PI 1º Sem - 2', semestre: '1º', nota: 6.25, nota_maxima: 10 },
              { id: 'pi3', nome: 'PI 2º Sem - 1', semestre: '2º', nota: null, nota_maxima: 10 },
            ],
          },
        ],
      },
    ],
    gradeHoraria: {
      '2025-1': [
        {
          id: 'slot_1',
          inicio: '8:00',
          fim: '09:40',
          aulas: {
            seg: { disciplinaId: 'MAC2166', sala: 'B-04', active: true },
            qua: { disciplinaId: 'MAC2166', sala: '', active: false },
            sex: { disciplinaId: 'NAO-EXISTE', sala: 'X' },
          },
        },
        { id: 'slot_2', inicio: '', fim: '', aulas: { ter: { disciplinaId: 'PCC3100' } } },
      ],
    },
    eventosCalendario: [
      { id: 'ev1', date: '2025-04-10', tipo: 'prova', disciplinaId: 'PQI3101', titulo: 'P1', descricao: 'Sala B-04' },
      { id: 'ev2', date: 'amanhã', tipo: 'prova', disciplinaId: 'PQI3101', titulo: 'P2' },
      { id: 'ev3', date: '2025-05-02', tipo: 'atividade', disciplinaId: 'PCC3100', titulo: '' },
    ],
    atividadesExtensao: [{ id: 'x1' }, { id: 'x2' }],
    trabalhos: [{ id: 't1', titulo: 'Relatório', integrantes: [{ nome: 'Fulano de Tal', nusp: '12345678' }] }],
    simulacoesSalvas: [{ id: 's1', imagem: 'data:image/svg+xml;base64,AAAA' }],
  };
}

function migrar() {
  const resultado = lerBackup(JSON.stringify(backupV1()), { gerarId: idsEmSequencia(), agora });
  if (!resultado.ok) throw new Error(JSON.stringify(resultado.erro, null, 2));
  return resultado;
}

const SITUACAO_V1: Record<string, string> = {
  aprovado: 'aprovado',
  alerta: 'atencao',
  reprovado: 'reprovado',
  indefinido: 'indefinido',
  pendente: 'indefinido',
};

describe('migração do backup da v1', () => {
  it('lê, migra e valida', () => {
    const r = migrar();
    expect(r.origem).toBe('v1');
    expect(dadosSchema.safeParse(r.dados).success).toBe(true);
    expect(r.resumo).toMatchObject({ periodos: 3, disciplinas: 8, blocos: 2, eventos: 2, cenarios: 0 });
  });

  it('converte semestres em períodos', () => {
    expect(migrar().dados.periodos.map(({ ano, tipo, rotulo }) => ({ ano, tipo, rotulo }))).toEqual([
      { ano: 2025, tipo: 'primeiro_semestre', rotulo: undefined },
      { ano: 2025, tipo: 'segundo_semestre', rotulo: undefined },
      { ano: 2025, tipo: 'anual', rotulo: '1º Anual' },
    ]);
  });

  it('cada disciplina migrada dá a mesma média e situação da v1', () => {
    const r = migrar();
    const v1 = backupV1().semestres.flatMap((s): unknown[] => s.disciplinas) as DisciplinaV1[];
    const calculadasV1 = calcularMediasDisciplinas(v1);
    r.dados.disciplinas.forEach((disciplina, i) => {
      const antiga = calculadasV1[i];
      const nova = calcularMedia(disciplina);
      expect({ nome: disciplina.nome, media: nova.mediaArredondada, situacao: nova.situacao }).toEqual({
        nome: antiga?.nome,
        media: antiga?.mediaAtual,
        situacao: SITUACAO_V1[antiga?.status ?? ''],
      });
    });
  });

  it('mapeia o critério de cada modo', () => {
    const [mac, pcc, pmi, pqi, aex, pmt, , anual] = migrar().dados.disciplinas as DisciplinaDados[];
    expect(mac?.codigo).toBe('MAC2166');
    expect(mac?.creditos).toEqual({ aula: 4, trabalho: 0 });
    expect(mac?.criterio.estrategia).toEqual({
      tipo: 'ponderada',
      descartarMenores: { quantidade: 1, tipos: ['Atividade'] },
    });
    expect(pcc?.criterio.estrategia).toEqual({
      tipo: 'porTipo',
      pesosPorTipo: { Prova: 1, Atividade: 2, Trabalho: 1 },
    });
    expect(pmi?.criterio.estrategia).toEqual({ tipo: 'formula', expressao: '(P1 + P2) / 2 * 0.7 + E * 0.3' });
    expect(pqi?.criterio).toMatchObject({
      notaMinima: 6,
      casasDecimais: 1,
      estrategia: { tipo: 'formula', expressao: 'se(P >= 5; 0.6 * P + 0.4 * T; P)' },
    });
    expect(aex?.criterio.estrategia).toEqual({ tipo: 'formula', expressao: 'P' });
    expect(pmt?.criterio.estrategia).toEqual({ tipo: 'ponderada', faltanteComoZero: true });
    expect(pmt?.avaliacoes[3]?.ativa).toBe(false);
    expect(anual?.criterio).toMatchObject({
      notaMinima: 5,
      margemAtencao: 1,
      estrategia: { tipo: 'composta', pesoComponentes: 60, pesoGerais: 40 },
    });
    expect(anual?.componentes?.map((c) => [c.nome, c.creditos])).toEqual([
      ['Cálculo Diferencial e Integral I', 4],
      ['Física Básica I', 4],
    ]);
    expect(anual?.codigo).toBe('2000101');
  });

  it('converte grade e calendário, ignorando o que está quebrado', () => {
    const { dados } = migrar();
    const mac = dados.disciplinas[0];
    expect(
      dados.blocos.map(({ disciplinaId, dia, inicio, fim, sala, ativa }) => ({
        disciplinaId,
        dia,
        inicio,
        fim,
        sala,
        ativa,
      })),
    ).toEqual([
      { disciplinaId: mac?.id, dia: 'seg', inicio: '08:00', fim: '09:40', sala: 'B-04', ativa: true },
      { disciplinaId: mac?.id, dia: 'qua', inicio: '08:00', fim: '09:40', sala: undefined, ativa: false },
    ]);
    expect(dados.eventos.map(({ data, tipo, titulo }) => ({ data, tipo, titulo }))).toEqual([
      { data: '2025-04-10', tipo: 'prova', titulo: 'P1' },
      { data: '2025-05-02', tipo: 'entrega', titulo: 'Entrega' },
    ]);
  });

  it('avisa o que ficou para trás e por quê', () => {
    const codigos = migrar().avisos.map((a) => a.codigo);
    expect(codigos).toEqual(
      expect.arrayContaining([
        'faltante_por_tipo',
        'condicao_invalida',
        'disciplina_repetida',
        'grade_incompleta',
        'calendario_incompleto',
        'extensao_removida',
        'trabalhos_removidos',
        'simulacoes_removidas',
      ]),
    );
    const trabalhos = migrar().avisos.find((a) => a.codigo === 'trabalhos_removidos');
    expect(trabalhos?.mensagem).toContain('número USP de colegas');
  });

  it('não leva dados pessoais de colegas (LGPD)', () => {
    const texto = JSON.stringify(migrar().dados);
    expect(texto).not.toContain('12345678');
    expect(texto).not.toContain('Fulano');
  });

  it('aceita o formato mais antigo, só com a lista de disciplinas', () => {
    const r = lerBackup(
      JSON.stringify({
        disciplinas: [{ id: 'MAC2166', nome: 'Introdução à Computação', config: config(), avaliacoes: [] }],
      }),
      { gerarId: idsEmSequencia(), agora },
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.dados.periodos).toEqual([{ id: 'id-1', ano: 2026, tipo: 'outro', rotulo: 'Semestre importado' }]);
      expect(r.dados.disciplinas[0]?.creditos).toEqual({ aula: 0, trabalho: 0 });
    }
  });

  it('recusa backup da v1 com tipos absurdos', () => {
    const r = lerBackup(JSON.stringify({ semestres: [{ id: '2025-1', disciplinas: [{ avaliacoes: 'muitas' }] }] }));
    expect(r.ok ? null : r.erro.codigo).toBe('invalido');
  });
});

describe('migração: propriedades', () => {
  const arbAvaliacaoV1 = fc.record({
    id: fc.uuid(),
    nome: fc.string({ maxLength: 20 }),
    tipo: fc.constantFrom('Prova', 'Atividade', 'Trabalho', 'Portfólio', 'ATP', 'Extensão', 'Outros'),
    nota: fc.option(
      fc.integer({ min: 0, max: 1000 }).map((k) => k / 100),
      { nil: null },
    ),
    nota_maxima: fc.constantFrom(10, 10, 20, 5),
    peso: fc.integer({ min: 0, max: 500 }).map((k) => k / 100),
    salva: fc.constantFrom(true, true, false),
  });
  const FORMULAS = ['P', '(P + E) / 2', '0.7 * P + 0.3 * E', 'P1', '(P1 + P2) / 2', 'P * 0.5 + T * 0.5'];
  const arbDisciplinaV1 = fc.record({
    id: fc.constantFrom('MAC2166', 'PME3100', 'PQI3103', 'qualquer'),
    nome: fc.string({ minLength: 1, maxLength: 30 }),
    creditos: fc.integer({ min: 0, max: 8 }),
    config: fc.record({
      escala: fc.constantFrom(10, 100),
      regra_aprovacao: fc.record({ limite: fc.constantFrom(5, 6), tipo: fc.constant('>=') }),
      arredondamento_decimais: fc.constantFrom(0, 1, 2),
      descartar_menor_atividades: fc.constantFrom(false, 1, 2, true),
      missing_as_zero: fc.boolean(),
      modo_calculo: fc.constantFrom('padrao', 'por_tipo', 'personalizado'),
      pesos_por_tipo: fc.record({ Prova: fc.integer({ min: 0, max: 4 }), Atividade: fc.integer({ min: 0, max: 4 }) }),
      formula_personalizada: fc.record({
        tipo: fc.constant('simples'),
        formula_se_verdadeiro: fc.constantFrom(...FORMULAS),
      }),
    }),
    avaliacoes: fc.array(arbAvaliacaoV1, { maxLength: 8 }),
  });

  const qualquerNumero = fc.oneof(
    fc.integer({ min: -1000, max: 100_000 }),
    fc.double({ noNaN: false }),
    fc.string({ maxLength: 8 }),
    fc.constantFrom(null, true, false, '', '7,5', '1e309'),
  );
  const arbDisciplinaBagunçada = fc.record(
    {
      id: fc.oneof(fc.string({ maxLength: 12 }), fc.integer()),
      nome: fc.string({ maxLength: 300 }),
      creditos: qualquerNumero,
      tipo_disciplina: fc.constantFrom('anual', 'semestral', ''),
      config: fc.record(
        {
          escala: qualquerNumero,
          regra_aprovacao: fc.option(fc.record({ limite: qualquerNumero }), { nil: null }),
          arredondamento_decimais: qualquerNumero,
          descartar_menor_atividades: fc.oneof(qualquerNumero, fc.boolean()),
          modo_calculo: fc.constantFrom('padrao', 'por_tipo', 'personalizado', 'outro'),
          pesos_por_tipo: fc.dictionary(fc.string({ maxLength: 50 }), qualquerNumero, { maxKeys: 25 }),
          peso_subdisciplinas: qualquerNumero,
          peso_provas_gerais: qualquerNumero,
        },
        { requiredKeys: [] },
      ),
      avaliacoes: fc.array(
        fc.record(
          {
            nome: fc.string({ maxLength: 120 }),
            tipo: fc.string({ maxLength: 60 }),
            nota: qualquerNumero,
            nota_maxima: qualquerNumero,
            peso: qualquerNumero,
            data: fc.string({ maxLength: 12 }),
          },
          { requiredKeys: [] },
        ),
        { maxLength: 70 },
      ),
      subdisciplinas: fc.array(
        fc.record({
          nome: fc.string({ maxLength: 20 }),
          creditos: qualquerNumero,
          avaliacoes: fc.array(fc.record({ nota: qualquerNumero, peso: qualquerNumero }), { maxLength: 4 }),
        }),
        { maxLength: 14 },
      ),
      provas_integradoras: fc.array(fc.record({ nota: qualquerNumero, nota_maxima: qualquerNumero }), { maxLength: 5 }),
    },
    { requiredKeys: [] },
  );

  it('dados bagunçados da v1 nunca quebram a importação nem geram dados inválidos', () => {
    fc.assert(
      fc.property(fc.array(arbDisciplinaBagunçada, { maxLength: 4 }), (disciplinas) => {
        const r = lerBackup(JSON.stringify({ semestres: [{ id: '2026-1', disciplinas }] }), {
          gerarId: idsEmSequencia(),
          agora,
        });
        if (!r.ok) {
          // Só pode recusar na validação do formato da v1 (ex.: texto longo demais), nunca na conversão.
          expect(r.erro.mensagem).not.toContain('converter');
          return;
        }
        expect(dadosSchema.safeParse(r.dados).success).toBe(true);
        for (const disciplina of r.dados.disciplinas) calcularMedia(disciplina);
      }),
      { numRuns: 1500 },
    );
  });

  it('nunca lança exceção e sempre gera dados válidos', () => {
    fc.assert(
      fc.property(fc.array(arbDisciplinaV1, { maxLength: 6 }), (disciplinas) => {
        const r = lerBackup(JSON.stringify({ semestres: [{ id: '2026-1', nome: '1º Semestre 2026', disciplinas }] }), {
          gerarId: idsEmSequencia(),
          agora,
        });
        expect(r.ok).toBe(true);
        if (r.ok) expect(dadosSchema.safeParse(r.dados).success).toBe(true);
      }),
      { numRuns: 500 },
    );
  });

  it('a média migrada é a da v1 (fora das diferenças intencionais)', () => {
    fc.assert(
      fc.property(arbDisciplinaV1, (disciplina) => {
        const r = lerBackup(JSON.stringify({ semestres: [{ id: '2026-1', disciplinas: [disciplina] }] }), {
          gerarId: idsEmSequencia(),
          agora,
        });
        if (!r.ok) throw new Error('migração falhou');
        const [antiga] = calcularMediasDisciplinas([disciplina as unknown as DisciplinaV1]);
        const migrada = r.dados.disciplinas[0];
        if (antiga === undefined || migrada === undefined) throw new Error('sem disciplina');
        const nova = calcularMedia(migrada);
        const { modo_calculo: modo, missing_as_zero, descartar_menor_atividades } = disciplina.config;
        const ativas = disciplina.avaliacoes.filter((a) => a.salva !== false);
        // Diferença 1: faltante = zero com descarte, quando há atividade sem nota.
        if (
          modo === 'padrao' &&
          missing_as_zero &&
          descartar_menor_atividades &&
          ativas.some((a) => a.tipo === 'Atividade' && a.nota === null)
        )
          return;
        if (modo === 'personalizado') {
          // Diferenças 4 e 7: fórmulas ignoram avaliações desligadas e não calculam sem nenhuma nota;
          // P1, P2... contam todas as provas (a v1 pulava as sem nota).
          const provas = disciplina.avaliacoes.filter((a) => a.tipo === 'Prova');
          if (disciplina.avaliacoes.some((a) => a.salva === false) || !ativas.some((a) => a.nota !== null)) return;
          if (provas.some((p, i) => p.nota === null && provas.slice(i + 1).some((q) => q.nota !== null))) return;
        }
        if (nova.media !== null) {
          const casas = migrada.criterio.casasDecimais;
          const deslocado = nova.media * 10 ** casas;
          if (Math.abs(deslocado - Math.floor(deslocado) - 0.5) < 1e-6) return; // diferença 5 (arredondamento)
        }
        expect(nova.mediaArredondada).toBe(antiga.mediaAtual);
        expect(nova.situacao).toBe(SITUACAO_V1[antiga.status]);
      }),
      { numRuns: 2000 },
    );
  });
});
