import type { DisciplinaDados } from '@gerenciador/esquemas';
import { calcularMedia, descreverPasso, formatarNumero, type Passo } from '@gerenciador/motor-notas';
import { formatarMedia, textoDaSituacao, textoDoMotivo } from '../../../apresentacao.ts';
import { avaliacoesSemNota } from '../../../dominio/resumo.ts';
import { Botao } from '../../../ui/index.ts';
import estilos from './AbaCalculo.module.css';

const EXPLICACAO: Record<DisciplinaDados['criterio']['estrategia']['tipo'], string> = {
  ponderada:
    'Cada nota é dividida pelo quanto a avaliação vale e multiplicada pela fatia de peso dela. A soma das fatias, levada à escala da disciplina, é a média.',
  porTipo:
    'Primeiro sai a média de cada tipo (com os pesos das avaliações dele). Depois, a média entre os tipos, com o peso de cada tipo.',
  formula: 'A média é o resultado da fórmula, com os valores abaixo.',
  composta:
    'Cada parte tem a sua média. As partes se juntam pelos créditos e, depois, entram com as avaliações gerais, cada lado com o seu peso.',
};

function Passos({ passos, rotulo }: { readonly passos: readonly Passo[]; readonly rotulo: string }) {
  if (passos.length === 0) return null;
  // Passos não têm id; a posição é a identidade deles (a lista é só de leitura).
  const linhas = passos.map((passo, posicao) => ({
    chave: `${posicao}:${passo.tipo}`,
    tipo: passo.tipo,
    texto: descreverPasso(passo),
  }));
  return (
    <ol className={estilos.passos} aria-label={rotulo}>
      {linhas.map((linha) => (
        <li key={linha.chave} data-tipo={linha.tipo}>
          {linha.texto}
        </li>
      ))}
    </ol>
  );
}

export interface PropsAbaCalculo {
  readonly disciplina: DisciplinaDados;
  readonly aoAbrirCriterio: () => void;
}

/** "Como calculamos": o passo a passo da média, com os números de verdade. */
export function AbaCalculo({ disciplina, aoAbrirCriterio }: PropsAbaCalculo) {
  const resultado = calcularMedia(disciplina, { detalhar: true });
  const { criterio } = disciplina;
  const tipo = criterio.estrategia.tipo;
  const faltaNota = avaliacoesSemNota(disciplina) > 0;

  return (
    <div className={estilos.aba}>
      <p>{EXPLICACAO[tipo]}</p>

      {tipo === 'composta' &&
        (resultado.componentes ?? []).map((parte) => (
          <section key={parte.componenteId} aria-labelledby={`calculo-${parte.componenteId}`} className={estilos.parte}>
            <h2 id={`calculo-${parte.componenteId}`} className={estilos.titulo}>
              {parte.nome}
            </h2>
            <Passos passos={parte.passos} rotulo={`Passos de ${parte.nome}`} />
            {parte.media === null && (
              <p className={estilos.ajuda}>{textoDoMotivo(parte.motivo, parte.erroFormula?.mensagem)}</p>
            )}
          </section>
        ))}

      <section aria-labelledby="calculo-final" className={estilos.parte}>
        {tipo === 'composta' && (
          <h2 id="calculo-final" className={estilos.titulo}>
            Juntando tudo
          </h2>
        )}
        {tipo !== 'composta' && (
          <h2 id="calculo-final" className="so-leitor">
            Passo a passo
          </h2>
        )}
        <Passos passos={resultado.passos} rotulo="Passo a passo da média" />
      </section>

      <div className={estilos.fim}>
        {resultado.mediaArredondada === null || resultado.media === null ? (
          <>
            <p>{textoDoMotivo(resultado.motivo, resultado.erroFormula?.mensagem)}</p>
            {(resultado.motivo === 'erro_na_formula' || resultado.motivo === 'criterio_invalido') && (
              <div>
                <Botao variante="secundario" onClick={aoAbrirCriterio}>
                  Abrir o critério
                </Botao>
              </div>
            )}
          </>
        ) : (
          <>
            <p>
              Arredondando para {criterio.casasDecimais}{' '}
              {criterio.casasDecimais === 1 ? 'casa decimal' : 'casas decimais'}:{' '}
              <strong className="marca-texto">
                {formatarMedia(resultado.mediaArredondada, criterio.casasDecimais)}
              </strong>
              .
            </p>
            <p>
              Nota mínima {formatarNumero(criterio.notaMinima)}: {textoDaSituacao(resultado.situacao, faltaNota)}.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
