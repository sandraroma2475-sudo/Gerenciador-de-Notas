import type { AvaliacaoDados } from '@gerenciador/esquemas';
import { FUNCOES_DISPONIVEIS, formatarNumero, montarVariaveis, validarFormula } from '@gerenciador/motor-notas';
import { useId, useRef } from 'react';
import { AreaDeTexto } from '../../../ui/index.ts';
import estilos from './EditorDeEstrategia.module.css';

export interface PropsEditorDeFormula {
  readonly expressao: string;
  readonly avaliacoes: readonly AvaliacaoDados[];
  readonly grupos?: Readonly<Record<string, string>> | undefined;
  readonly aoMudar: (expressao: string) => void;
}

/**
 * Editor da fórmula: diz na hora se ela está bem escrita, mostra os valores que
 * dá para usar (clicar insere o nome) e as funções disponíveis.
 */
export function EditorDeFormula({ expressao, avaliacoes, grupos, aoMudar }: PropsEditorDeFormula) {
  const campo = useRef<HTMLTextAreaElement>(null);
  const idValores = useId();
  const variaveis = [...montarVariaveis(avaliacoes, grupos).values()];
  const validacao = validarFormula(
    expressao,
    variaveis.map((v) => v.nome),
  );

  function inserir(trecho: string) {
    const elemento = campo.current;
    const inicio = elemento?.selectionStart ?? expressao.length;
    const fim = elemento?.selectionEnd ?? expressao.length;
    const nova = expressao.slice(0, inicio) + trecho + expressao.slice(fim);
    aoMudar(nova);
    requestAnimationFrame(() => {
      elemento?.focus();
      elemento?.setSelectionRange(inicio + trecho.length, inicio + trecho.length);
    });
  }

  return (
    <div className={estilos.formula}>
      <AreaDeTexto
        ref={campo}
        rotulo="Fórmula"
        rows={3}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        className={estilos.codigo}
        value={expressao}
        maxLength={2000}
        onChange={(evento) => aoMudar(evento.target.value)}
        dica="Use ; entre os valores de uma função e vírgula nos decimais (0,7). Uma linha como x = max(P1; P2) cria um nome para usar nas linhas de baixo."
        erro={validacao.valida ? null : (validacao.erro?.mensagem ?? 'A fórmula tem um problema.')}
      />
      {validacao.valida && (
        <p className={estilos.ok} role="status">
          Fórmula bem escrita.
        </p>
      )}

      <div className={estilos.bloco}>
        <p className={estilos.subtitulo} id={idValores}>
          Valores que você pode usar
        </p>
        <ul className={estilos.fichas} aria-labelledby={idValores}>
          {variaveis.map((variavel) => (
            <li key={variavel.nome}>
              <button type="button" className={estilos.ficha} onClick={() => inserir(variavel.nome)}>
                <span className="so-leitor">Inserir </span>
                <code>{variavel.nome}</code>{' '}
                <span className={estilos.valor}>
                  {variavel.valor === null ? 'sem nota' : formatarNumero(variavel.valor)}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className={estilos.ajuda}>
          P, E e T são as médias das provas, atividades e trabalhos (sem nota, valem 0). P1, P2… seguem a ordem das
          avaliações de cada tipo.
        </p>
      </div>

      <details className={estilos.funcoes}>
        <summary>Funções disponíveis</summary>
        <ul>
          {FUNCOES_DISPONIVEIS.map((funcao) => (
            <li key={funcao.nome}>
              <code>{funcao.uso}</code>
            </li>
          ))}
        </ul>
        <p className={estilos.ajuda}>
          Também valem + − × ÷ (* e /), ^, comparações (&gt;=, &lt;, ==) e as palavras e, ou, não.
        </p>
      </details>
    </div>
  );
}
