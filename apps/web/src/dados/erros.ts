import { ErroDeValidacao } from './repositorio.ts';

/** Texto curto de um erro ao salvar, para um aviso na tela. */
export function textoDoErroAoSalvar(erro: unknown): string {
  if (erro instanceof ErroDeValidacao) {
    return erro.problemas[0]?.mensagem ?? 'Algum campo tem um valor inválido.';
  }
  if (erro instanceof Error && erro.name === 'QuotaExceededError') {
    return 'O navegador está sem espaço para guardar os dados.';
  }
  return 'Não deu para salvar. Tente de novo.';
}
