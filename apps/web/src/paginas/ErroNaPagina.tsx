import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';
import { Botao, EstadoVazio } from '../ui/index.ts';
import { useTitulo } from '../utilidades/titulo.ts';

/** Erros do banco do navegador que têm explicação conhecida (nomes do Dexie e do IndexedDB). */
const SEM_BANCO = new Set(['MissingAPIError', 'OpenFailedError', 'DatabaseClosedError', 'InvalidStateError']);
const SEM_ESPACO = new Set(['QuotaExceededError']);

export function mensagemDoErro(erro: unknown): string {
  const nome = erro instanceof Error ? erro.name : '';
  if (SEM_BANCO.has(nome)) {
    return 'Não conseguimos abrir os dados guardados neste navegador. Em janela anônima ou com o armazenamento bloqueado, ele não funciona: tente numa janela normal.';
  }
  if (SEM_ESPACO.has(nome)) {
    return 'O navegador está sem espaço para guardar os dados. Libere espaço no aparelho e tente de novo.';
  }
  return 'Um erro inesperado impediu esta tela de abrir. Seus dados continuam guardados; tente de novo.';
}

/** Tela de erro de qualquer rota: explica o que houve e oferece tentar de novo. */
export function ErroNaPagina({ error, reset }: ErrorComponentProps) {
  useTitulo('Algo deu errado');
  const roteador = useRouter();
  return (
    <EstadoVazio
      nivel={1}
      titulo="Algo deu errado"
      texto={mensagemDoErro(error)}
      acao={
        <Botao
          onClick={() => {
            reset();
            void roteador.invalidate();
          }}
        >
          Tentar de novo
        </Botao>
      }
    />
  );
}
