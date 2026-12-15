/**
 * Limites de tamanho dos dados. Servem para validar backups e, mais tarde, as
 * requisições da API: nada de arquivo gigante travando o navegador ou o servidor.
 */
export const LIMITES = {
  /** Tamanho máximo do arquivo de backup, em bytes (5 MB). */
  bytesBackup: 5 * 1024 * 1024,
  periodos: 40,
  disciplinas: 400,
  avaliacoesPorDisciplina: 60,
  componentesPorDisciplina: 12,
  blocos: 600,
  eventos: 3000,
  cenarios: 200,
  /** Problemas listados ao recusar um backup (o resto é resumido). */
  problemasListados: 20,
} as const;

/** Chaves que nunca podem virar nome de propriedade (proteção contra prototype pollution). */
export const CHAVES_PROIBIDAS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);
