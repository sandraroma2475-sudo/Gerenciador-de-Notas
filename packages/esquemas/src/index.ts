export {
  type Backup,
  backupSchema,
  type CodigoErroBackup,
  criarBackup,
  FORMATO_BACKUP,
  lerBackup,
  type Problema,
  type ResultadoCriacao,
  type ResultadoLeitura,
  type ResumoDados,
  VERSAO_ESQUEMA,
} from './backup.ts';
export * from './dominio.ts';
export { CHAVES_PROIBIDAS, LIMITES } from './limites.ts';
export { type Aviso, type BackupV1, backupV1Schema, migrarV1, type OpcoesMigracao, pareceBackupV1 } from './v1.ts';
