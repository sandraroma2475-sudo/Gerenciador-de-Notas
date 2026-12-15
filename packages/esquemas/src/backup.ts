/**
 * Formato de backup da v2: um JSON com envelope fixo e os dados validados.
 *
 * A leitura recusa qualquer arquivo que não siga o modelo do site (campos a
 * mais, tipos errados, referências quebradas, tamanho acima do limite) e
 * aceita o backup da v1, que é migrado na hora.
 */
import { z } from 'zod';
import { type Dados, dadosSchema } from './dominio.ts';
import { LIMITES } from './limites.ts';
import { type Aviso, backupV1Schema, migrarV1, type OpcoesMigracao, pareceBackupV1 } from './v1.ts';

export const FORMATO_BACKUP = 'gerenciador-academico/backup';
export const VERSAO_ESQUEMA = 2;

export const backupSchema = z.strictObject({
  formato: z.literal(FORMATO_BACKUP),
  versaoEsquema: z.literal(VERSAO_ESQUEMA),
  exportadoEm: z.iso.datetime({ offset: true }),
  app: z
    .strictObject({
      versao: z
        .string()
        .max(40)
        .regex(/^[0-9A-Za-z.+-]+$/),
    })
    .optional(),
  dados: dadosSchema,
});

export type Backup = z.infer<typeof backupSchema>;

export interface Problema {
  /** Caminho no JSON, ex.: "dados.disciplinas.3.avaliacoes.0.nota". */
  readonly caminho: string;
  readonly mensagem: string;
}

export interface ResumoDados {
  readonly periodos: number;
  readonly disciplinas: number;
  readonly avaliacoes: number;
  readonly blocos: number;
  readonly eventos: number;
  readonly cenarios: number;
}

export type CodigoErroBackup = 'muito_grande' | 'json_invalido' | 'formato_desconhecido' | 'versao_futura' | 'invalido';

export type ResultadoLeitura =
  | {
      readonly ok: true;
      readonly origem: 'v2' | 'v1';
      readonly dados: Dados;
      readonly avisos: readonly Aviso[];
      readonly resumo: ResumoDados;
    }
  | {
      readonly ok: false;
      readonly erro: {
        readonly codigo: CodigoErroBackup;
        readonly mensagem: string;
        readonly problemas: readonly Problema[];
      };
    };

const mensagensEmPortugues = z.locales.pt().localeError;

function resumir(dados: Dados): ResumoDados {
  return {
    periodos: dados.periodos.length,
    disciplinas: dados.disciplinas.length,
    avaliacoes: dados.disciplinas.reduce(
      (total, d) => total + d.avaliacoes.length + (d.componentes ?? []).reduce((s, c) => s + c.avaliacoes.length, 0),
      0,
    ),
    blocos: dados.blocos.length,
    eventos: dados.eventos.length,
    cenarios: dados.cenarios.length,
  };
}

function problemas(erro: z.ZodError): Problema[] {
  const lista = erro.issues.slice(0, LIMITES.problemasListados).map((issue) => ({
    caminho: issue.path.map(String).join('.') || '(raiz)',
    mensagem: issue.message,
  }));
  const restantes = erro.issues.length - lista.length;
  return restantes > 0 ? [...lista, { caminho: '…', mensagem: `e mais ${restantes} problema(s).` }] : lista;
}

function falha(codigo: CodigoErroBackup, mensagem: string, lista: Problema[] = []): ResultadoLeitura {
  return { ok: false, erro: { codigo, mensagem, problemas: lista } };
}

function tamanhoEmBytes(texto: string): number {
  return new TextEncoder().encode(texto).length;
}

/**
 * Lê um arquivo de backup (v2 ou v1). Nunca lança exceção: devolve `ok: false`
 * com o motivo e a lista de problemas para mostrar na tela.
 */
export function lerBackup(texto: string, opcoes: OpcoesMigracao = {}): ResultadoLeitura {
  // Cada caractere ocupa pelo menos 1 byte: só mede de verdade quando pode passar do limite.
  if (
    texto.length > LIMITES.bytesBackup ||
    (texto.length * 3 > LIMITES.bytesBackup && tamanhoEmBytes(texto) > LIMITES.bytesBackup)
  ) {
    return falha('muito_grande', 'O arquivo passa de 5 MB, o limite do backup.');
  }

  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return falha('json_invalido', 'O arquivo não é um JSON válido.');
  }

  if (typeof bruto === 'object' && bruto !== null && !Array.isArray(bruto) && 'formato' in bruto) {
    const envelope = bruto as { formato?: unknown; versaoEsquema?: unknown };
    if (envelope.formato !== FORMATO_BACKUP) {
      return falha('formato_desconhecido', 'Este arquivo não é um backup do Gerenciador Acadêmico.');
    }
    if (typeof envelope.versaoEsquema === 'number' && envelope.versaoEsquema > VERSAO_ESQUEMA) {
      return falha(
        'versao_futura',
        'Este backup foi feito por uma versão mais nova do site. Atualize a página e tente de novo.',
      );
    }
    const resultado = backupSchema.safeParse(bruto, { error: mensagensEmPortugues });
    if (!resultado.success) {
      return falha(
        'invalido',
        'O backup tem dados fora do modelo do site e não foi importado.',
        problemas(resultado.error),
      );
    }
    const { dados } = resultado.data;
    return { ok: true, origem: 'v2', dados, avisos: [], resumo: resumir(dados) };
  }

  if (pareceBackupV1(bruto)) {
    const v1 = backupV1Schema.safeParse(bruto, { error: mensagensEmPortugues });
    if (!v1.success) {
      return falha(
        'invalido',
        'O backup da versão antiga tem dados fora do esperado e não foi importado.',
        problemas(v1.error),
      );
    }
    const { dados, avisos } = migrarV1(v1.data, opcoes);
    const conferido = dadosSchema.safeParse(dados, { error: mensagensEmPortugues });
    if (!conferido.success) {
      return falha(
        'invalido',
        'Não foi possível converter este backup da versão antiga. Nada foi importado.',
        problemas(conferido.error),
      );
    }
    return { ok: true, origem: 'v1', dados: conferido.data, avisos, resumo: resumir(conferido.data) };
  }

  return falha(
    'formato_desconhecido',
    'Este arquivo não é um backup do Gerenciador Acadêmico (nem da versão nova, nem da antiga).',
  );
}

export type ResultadoCriacao =
  | { readonly ok: true; readonly texto: string; readonly nomeArquivo: string; readonly resumo: ResumoDados }
  | { readonly ok: false; readonly problemas: readonly Problema[] };

/** Gera o arquivo de backup a partir dos dados (validados antes de sair). */
export function criarBackup(
  dados: Dados,
  opcoes: { readonly agora?: Date; readonly versaoApp?: string } = {},
): ResultadoCriacao {
  const agora = opcoes.agora ?? new Date();
  const backup = {
    formato: FORMATO_BACKUP,
    versaoEsquema: VERSAO_ESQUEMA,
    exportadoEm: agora.toISOString(),
    ...(opcoes.versaoApp === undefined ? {} : { app: { versao: opcoes.versaoApp } }),
    dados,
  };
  const resultado = backupSchema.safeParse(backup, { error: mensagensEmPortugues });
  if (!resultado.success) return { ok: false, problemas: problemas(resultado.error) };
  const texto = `${JSON.stringify(resultado.data, null, 2)}\n`;
  if (tamanhoEmBytes(texto) > LIMITES.bytesBackup) {
    return {
      ok: false,
      problemas: [{ caminho: '(raiz)', mensagem: 'O backup passaria de 5 MB e não poderia ser importado de volta.' }],
    };
  }
  return {
    ok: true,
    texto,
    nomeArquivo: `gerenciador-backup-${agora.toISOString().slice(0, 10)}.json`,
    resumo: resumir(resultado.data.dados),
  };
}
