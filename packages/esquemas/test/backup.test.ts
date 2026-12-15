import { calcularMedia, type DisciplinaCalculo } from '@gerenciador/motor-notas';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { criarBackup, type DisciplinaDados, FORMATO_BACKUP, LIMITES, lerBackup } from '../src/index.ts';
import { dadosDeExemplo } from './exemplos.ts';

const agora = new Date('2026-12-14T03:00:00.000Z');

function backupValido(): Record<string, unknown> {
  const criado = criarBackup(dadosDeExemplo(), { agora, versaoApp: '0.1.0' });
  if (!criado.ok) throw new Error(JSON.stringify(criado.problemas));
  return JSON.parse(criado.texto) as Record<string, unknown>;
}

const ler = (objeto: unknown) => lerBackup(JSON.stringify(objeto));

describe('criarBackup e lerBackup', () => {
  it('ida e volta preserva os dados', () => {
    const criado = criarBackup(dadosDeExemplo(), { agora });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    expect(criado.nomeArquivo).toBe('gerenciador-backup-2026-12-14.json');
    const lido = lerBackup(criado.texto);
    expect(lido.ok).toBe(true);
    if (!lido.ok) return;
    expect(lido.origem).toBe('v2');
    expect(lido.dados).toEqual(dadosDeExemplo());
    expect(lido.resumo).toEqual({ periodos: 2, disciplinas: 1, avaliacoes: 4, blocos: 1, eventos: 1, cenarios: 1 });
  });

  it('os dados validados servem direto para o motor de notas', () => {
    const lido = lerBackup(JSON.stringify(backupValido()));
    if (!lido.ok) throw new Error('backup inválido');
    // Checagem de tipos: o esquema e o motor concordam sobre o formato.
    const paraMotor = (d: DisciplinaDados): DisciplinaCalculo => d;
    const [disciplina] = lido.dados.disciplinas;
    if (disciplina === undefined) throw new Error('sem disciplina');
    const r = calcularMedia(
      paraMotor({
        ...disciplina,
        avaliacoes: disciplina.avaliacoes.map((a) => (a.id === 'a2' ? { ...a, nota: 8 } : a)),
      }),
    );
    // MP = (6,5 + 2 × 8) / 3 = 7,5 → 0,8 × 7,5 + 0,2 × 9 = 7,8
    expect(r.mediaArredondada).toBe(7.8);
  });

  it('não aceita dados inválidos na hora de criar', () => {
    const dados = dadosDeExemplo();
    const criado = criarBackup({ ...dados, eventos: [{ ...dados.eventos[0], data: '2025-02-30' } as never] });
    expect(criado.ok).toBe(false);
  });
});

describe('lerBackup recusa o que não segue o modelo', () => {
  it('arquivo grande demais, antes de ler o JSON', () => {
    const gigante = `{"x":"${'a'.repeat(LIMITES.bytesBackup)}"}`;
    const r = lerBackup(gigante);
    expect(r.ok ? null : r.erro.codigo).toBe('muito_grande');
    // Acentos ocupam 2 bytes: o limite é em bytes, não em caracteres.
    const comAcentos = `"${'é'.repeat(LIMITES.bytesBackup / 2 + 10)}"`;
    expect((lerBackup(comAcentos) as { erro: { codigo: string } }).erro.codigo).toBe('muito_grande');
  });

  it.each([
    ['JSON quebrado', '{"formato": ', 'json_invalido'],
    ['outro tipo de arquivo', '{"nome": "lista de compras"}', 'formato_desconhecido'],
    ['lista solta', '[1, 2, 3]', 'formato_desconhecido'],
    ['outro formato', '{"formato": "outro-app/backup"}', 'formato_desconhecido'],
    ['versão futura', `{"formato": "${FORMATO_BACKUP}", "versaoEsquema": 3}`, 'versao_futura'],
  ])('%s', (_, texto, codigo) => {
    const r = lerBackup(texto);
    expect(r.ok ? null : r.erro.codigo).toBe(codigo);
  });

  // biome-ignore lint/suspicious/noExplicitAny: cada caso estraga o JSON de propósito, em qualquer ponto.
  type JsonQualquer = any;
  const casos: [string, (b: JsonQualquer) => void][] = [
    ['campo a mais na raiz', (b) => (b.extra = true)],
    ['campo a mais na disciplina', (b) => (b.dados.disciplinas[0].script = '<script>alert(1)</script>')],
    ['nota como texto', (b) => (b.dados.disciplinas[0].avaliacoes[0].nota = '10')],
    ['nota negativa', (b) => (b.dados.disciplinas[0].avaliacoes[0].nota = -1)],
    ['escala zero', (b) => (b.dados.disciplinas[0].criterio.escala = 0)],
    ['estratégia desconhecida', (b) => (b.dados.disciplinas[0].criterio.estrategia = { tipo: 'eval' })],
    ['período inexistente', (b) => (b.dados.disciplinas[0].periodoId = 'nao-existe')],
    ['evento de disciplina inexistente', (b) => (b.dados.eventos[0].disciplinaId = 'nao-existe')],
    ['cenário com avaliação inexistente', (b) => (b.dados.cenarios[0].notas = { zzz: 5 })],
    ['ids repetidos', (b) => b.dados.disciplinas[0].avaliacoes.push({ ...b.dados.disciplinas[0].avaliacoes[0] })],
    ['variável repetida', (b) => (b.dados.disciplinas[0].avaliacoes[1].variavel = 'PSUB')],
    ['variável reservada', (b) => (b.dados.disciplinas[0].avaliacoes[1].variavel = 'P')],
    ['horário invertido', (b) => (b.dados.blocos[0].fim = '07:00')],
    ['data inexistente', (b) => (b.dados.eventos[0].data = '2026-02-29')],
    ['caractere de controle', (b) => (b.dados.disciplinas[0].nome = 'Cálculo\u0000')],
    [
      'componentes sem estratégia composta',
      (b) =>
        (b.dados.disciplinas[0].componentes = [
          { id: 'x', nome: 'x', creditos: 1, estrategia: { tipo: 'ponderada' }, avaliacoes: [] },
        ]),
    ],
    ['número USP no perfil', (b) => (b.dados.perfil.numeroUsp = '12345678')],
    ['data de exportação inválida', (b) => (b.exportadoEm = 'ontem')],
    [
      'avaliações demais',
      (b) => {
        const base = b.dados.disciplinas[0].avaliacoes[0];
        b.dados.disciplinas[0].avaliacoes = Array.from({ length: 61 }, (_, i) => ({ ...base, id: `n${i}` }));
      },
    ],
  ];

  it.each(casos)('%s', (_, estragar) => {
    const backup = backupValido();
    estragar(backup);
    const r = ler(backup);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.erro.codigo).toBe('invalido');
      expect(r.erro.problemas.length).toBeGreaterThan(0);
    }
  });

  it('explica os problemas em português e com o caminho', () => {
    const backup = backupValido() as { dados: { disciplinas: { avaliacoes: { nota: unknown }[] }[] } };
    (backup.dados.disciplinas[0] as { avaliacoes: { nota: unknown }[] }).avaliacoes[0] = {
      ...(backup.dados.disciplinas[0]?.avaliacoes[0] ?? {}),
      nota: 'dez',
    };
    const r = ler(backup);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.erro.problemas[0]?.caminho).toBe('dados.disciplinas.0.avaliacoes.0.nota');
      expect(r.erro.problemas[0]?.mensagem).toMatch(/esperava|inválid/i);
    }
  });

  it('lista no máximo 20 problemas', () => {
    const backup = backupValido() as { dados: { eventos: unknown[] } };
    backup.dados.eventos = Array.from({ length: 50 }, (_, i) => ({
      id: `e${i}`,
      data: 'x',
      tipo: 'prova',
      titulo: 't',
    }));
    const r = ler(backup);
    expect(r.ok ? 0 : r.erro.problemas.length).toBe(21);
  });

  it('não deixa contaminar o protótipo de objetos (prototype pollution)', () => {
    const backup = backupValido() as { dados: { disciplinas: { criterio: unknown }[] } };
    const disciplina = backup.dados.disciplinas[0] as { criterio: unknown };
    disciplina.criterio = {
      escala: 10,
      notaMinima: 5,
      casasDecimais: 2,
      estrategia: { tipo: 'porTipo', pesosPorTipo: { Prova: 1 } },
    };
    const texto = JSON.stringify(backup).replace('"Prova":1', '"Prova":1,"__proto__":{"poluido":true}');
    const raizPoluida = texto.replace('{"formato"', '{"__proto__":{"poluido":true},"formato"');
    lerBackup(texto);
    lerBackup(raizPoluida);
    expect(({} as { poluido?: boolean }).poluido).toBeUndefined();
    expect(lerBackup(raizPoluida).ok).toBe(false);
  });

  it('nunca lança exceção, qualquer que seja o texto', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string(),
          fc.json(),
          fc.jsonValue().map((v) => JSON.stringify({ formato: FORMATO_BACKUP, versaoEsquema: 2, dados: v })),
        ),
        (texto) => {
          const r = lerBackup(texto);
          expect(typeof r.ok).toBe('boolean');
        },
      ),
      { numRuns: 2000 },
    );
  });
});
