import { useId } from 'react';
import { classes } from './classes.ts';
import estilos from './GrupoDeOpcoes.module.css';

export interface Opcao<T extends string> {
  readonly valor: T;
  readonly rotulo: string;
  readonly descricao?: string;
}

export interface PropsGrupoDeOpcoes<T extends string> {
  /** Pergunta do grupo (vira a <legend>). */
  readonly rotulo: string;
  readonly rotuloOculto?: boolean;
  readonly opcoes: readonly Opcao<T>[];
  readonly valor: T;
  readonly aoMudar: (valor: T) => void;
  /** `pilulas`: opções curtas lado a lado; `cartoes`: uma por linha, com descrição. */
  readonly aparencia?: 'pilulas' | 'cartoes';
  readonly dica?: string;
}

/** Escolha de uma opção entre poucas, com rádios nativos (setas do teclado funcionam). */
export function GrupoDeOpcoes<T extends string>({
  rotulo,
  rotuloOculto = false,
  opcoes,
  valor,
  aoMudar,
  aparencia = 'pilulas',
  dica,
}: PropsGrupoDeOpcoes<T>) {
  const nome = useId();
  const idDica = `${nome}-dica`;
  return (
    <fieldset className={estilos.grupo} aria-describedby={dica ? idDica : undefined}>
      <legend className={rotuloOculto ? 'so-leitor' : estilos.legenda}>{rotulo}</legend>
      {dica && (
        <p id={idDica} className={estilos.dica}>
          {dica}
        </p>
      )}
      <div className={classes(estilos.opcoes, estilos[aparencia])}>
        {opcoes.map((opcao) => (
          <label key={opcao.valor} className={estilos.opcao}>
            <input
              type="radio"
              name={nome}
              value={opcao.valor}
              checked={valor === opcao.valor}
              onChange={() => aoMudar(opcao.valor)}
              className={estilos.radio}
            />
            <span className={estilos.texto}>
              <span className={estilos.rotuloDaOpcao}>{opcao.rotulo}</span>
              {opcao.descricao && <span className={estilos.descricao}>{opcao.descricao}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
