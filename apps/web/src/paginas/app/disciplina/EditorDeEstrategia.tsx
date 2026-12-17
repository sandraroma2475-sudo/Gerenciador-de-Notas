import type { AvaliacaoDados } from '@gerenciador/esquemas';
import { chaveDoTipo } from '@gerenciador/motor-notas';
import { useId } from 'react';
import { type EstrategiaSimples, tiposPresentes } from '../../../dominio/edicao.ts';
import { CaixaDeSelecao, Selecao } from '../../../ui/index.ts';
import { CampoNumerico } from '../componentes/CampoNumerico.tsx';
import estilos from './EditorDeEstrategia.module.css';
import { EditorDeFormula } from './EditorDeFormula.tsx';

type ComRegras = Extract<EstrategiaSimples, { tipo: 'ponderada' | 'porTipo' }>;

/** Tipo que o descarte pega primeiro: atividades (como na v1), senão o primeiro que não é prova. */
function tipoParaDescartar(tipos: readonly string[]): string {
  return (
    tipos.find((t) => chaveDoTipo(t).includes('atividade')) ??
    tipos.find((t) => chaveDoTipo(t) !== 'prova') ??
    tipos[0] ??
    'Atividade'
  );
}

function RegrasComuns({
  estrategia,
  tipos,
  aoMudar,
}: {
  readonly estrategia: ComRegras;
  readonly tipos: readonly string[];
  readonly aoMudar: (estrategia: ComRegras) => void;
}) {
  const idTipos = useId();
  const descarte = estrategia.descartarMenores;
  const { descartarMenores: _semDescarte, ...semDescarte } = estrategia;
  const { faltanteComoZero: _semZero, ...semZero } = estrategia;
  // Tipos da regra que não existem mais continuam na lista, para a pessoa poder tirar.
  const opcoes = [
    ...tipos,
    ...(descarte?.tipos ?? []).filter((t) => !tipos.some((x) => chaveDoTipo(x) === chaveDoTipo(t))),
  ];

  return (
    <div className={estilos.regras}>
      <CaixaDeSelecao
        rotulo="Descartar as menores notas"
        dica="Como em “a menor nota de lista não conta”."
        checked={descarte !== undefined}
        onChange={(evento) =>
          aoMudar(
            evento.target.checked
              ? { ...estrategia, descartarMenores: { quantidade: 1, tipos: [tipoParaDescartar(tipos)] } }
              : semDescarte,
          )
        }
      />
      {descarte && (
        <div className={estilos.subcampos}>
          <Selecao
            rotulo="Quantas descartar"
            value={descarte.quantidade}
            onChange={(evento) =>
              aoMudar({ ...estrategia, descartarMenores: { ...descarte, quantidade: Number(evento.target.value) } })
            }
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n === 1 ? 'A menor nota' : `As ${n} menores notas`}
              </option>
            ))}
          </Selecao>
          <fieldset className={estilos.grupoDeCaixas} aria-describedby={idTipos}>
            <legend className={estilos.legenda}>De quais tipos</legend>
            <p id={idTipos} className={estilos.ajuda}>
              As notas são comparadas já divididas pelo quanto cada avaliação vale.
            </p>
            {opcoes.map((tipo) => {
              const marcado = descarte.tipos.some((t) => chaveDoTipo(t) === chaveDoTipo(tipo));
              const unico = marcado && descarte.tipos.length === 1;
              return (
                <CaixaDeSelecao
                  key={tipo}
                  rotulo={tipo}
                  checked={marcado}
                  disabled={unico}
                  onChange={(evento) => {
                    const novos = evento.target.checked
                      ? [...descarte.tipos, tipo]
                      : descarte.tipos.filter((t) => chaveDoTipo(t) !== chaveDoTipo(tipo));
                    if (novos.length > 0) aoMudar({ ...estrategia, descartarMenores: { ...descarte, tipos: novos } });
                  }}
                />
              );
            })}
          </fieldset>
        </div>
      )}
      <CaixaDeSelecao
        rotulo="Avaliação sem nota conta como zero"
        dica="Desligado, quem ainda não tem nota fica fora da conta e a média vale “até aqui”."
        checked={estrategia.faltanteComoZero === true}
        onChange={(evento) => aoMudar(evento.target.checked ? { ...estrategia, faltanteComoZero: true } : semZero)}
      />
    </div>
  );
}

function PesosPorTipo({
  estrategia,
  tipos,
  aoMudar,
}: {
  readonly estrategia: Extract<EstrategiaSimples, { tipo: 'porTipo' }>;
  readonly tipos: readonly string[];
  readonly aoMudar: (estrategia: Extract<EstrategiaSimples, { tipo: 'porTipo' }>) => void;
}) {
  const padrao = estrategia.pesoTiposNaoListados ?? 1;
  const pesoDe = (tipo: string): number => {
    const chave = Object.keys(estrategia.pesosPorTipo).find((t) => chaveDoTipo(t) === chaveDoTipo(tipo));
    return chave === undefined ? padrao : (estrategia.pesosPorTipo[chave] ?? padrao);
  };
  return (
    <fieldset className={estilos.grupoDeCaixas}>
      <legend className={estilos.legenda}>Peso de cada tipo</legend>
      {tipos.length === 0 ? (
        <p className={estilos.ajuda}>Adicione avaliações na aba Notas para dar peso aos tipos delas.</p>
      ) : (
        <div className={estilos.pesos}>
          {tipos.map((tipo) => (
            <CampoNumerico
              key={tipo}
              rotulo={tipo}
              valor={pesoDe(tipo)}
              aoMudar={(peso) => {
                const outros = Object.fromEntries(
                  Object.entries(estrategia.pesosPorTipo).filter(([t]) => chaveDoTipo(t) !== chaveDoTipo(tipo)),
                );
                aoMudar({ ...estrategia, pesosPorTipo: { ...outros, [tipo]: peso } });
              }}
            />
          ))}
        </div>
      )}
      <p className={estilos.ajuda}>
        Dentro de cada tipo, vale o peso de cada avaliação. Um tipo novo entra com peso {padrao}.
      </p>
    </fieldset>
  );
}

export interface PropsEditorDeEstrategia {
  readonly estrategia: EstrategiaSimples;
  readonly avaliacoes: readonly AvaliacaoDados[];
  readonly aoMudar: (estrategia: EstrategiaSimples) => void;
}

/** Ajustes de uma estratégia simples: descarte e faltantes, pesos por tipo ou a fórmula. */
export function EditorDeEstrategia({ estrategia, avaliacoes, aoMudar }: PropsEditorDeEstrategia) {
  const tipos = tiposPresentes(avaliacoes);
  switch (estrategia.tipo) {
    case 'ponderada':
      return <RegrasComuns estrategia={estrategia} tipos={tipos} aoMudar={aoMudar} />;
    case 'porTipo':
      return (
        <div className={estilos.editor}>
          <PesosPorTipo estrategia={estrategia} tipos={tipos} aoMudar={aoMudar} />
          <RegrasComuns estrategia={estrategia} tipos={tipos} aoMudar={aoMudar} />
        </div>
      );
    case 'formula':
      return (
        <EditorDeFormula
          expressao={estrategia.expressao}
          avaliacoes={avaliacoes}
          grupos={estrategia.grupos}
          aoMudar={(expressao) => aoMudar({ ...estrategia, expressao })}
        />
      );
  }
}
