import type { DisciplinaDados } from '@gerenciador/esquemas';
import { Link } from '@tanstack/react-router';
import { formatarMedia, textoDaSituacao, textoDosCreditos } from '../../../apresentacao.ts';
import { resumirDisciplina } from '../../../dominio/resumo.ts';
import { EtiquetaDeSituacao } from '../../../ui/index.ts';
import estilos from './ListaDeDisciplinas.module.css';

/** Ordem alfabética, do jeito do português (acentos no lugar certo). */
export function emOrdemAlfabetica(disciplinas: readonly DisciplinaDados[]): DisciplinaDados[] {
  return [...disciplinas].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

function ItemDaLista({ disciplina }: { readonly disciplina: DisciplinaDados }) {
  const { resultado, semNota } = resumirDisciplina(disciplina);
  const media = resultado.mediaArredondada;
  return (
    <li>
      <Link to="/app/disciplinas/$disciplinaId" params={{ disciplinaId: disciplina.id }} className={estilos.cartao}>
        <span className={estilos.textos}>
          <span className={estilos.nome}>{disciplina.nome}</span>
          <span className={estilos.detalhes}>
            {[disciplina.codigo, textoDosCreditos(disciplina.creditos)].filter(Boolean).join(' · ')}
          </span>
          <span>
            <EtiquetaDeSituacao situacao={resultado.situacao}>
              {textoDaSituacao(resultado.situacao, semNota > 0)}
            </EtiquetaDeSituacao>
          </span>
        </span>
        <span className={estilos.media}>
          {media === null ? (
            <span aria-hidden="true">–</span>
          ) : (
            <>
              <span className="so-leitor">média </span>
              {formatarMedia(media, disciplina.criterio.casasDecimais)}
            </>
          )}
        </span>
      </Link>
    </li>
  );
}

/** Disciplinas como folhas clicáveis: nome, código, créditos, média e situação. */
export function ListaDeDisciplinas({ disciplinas }: { readonly disciplinas: readonly DisciplinaDados[] }) {
  return (
    <ul className={estilos.lista}>
      {emOrdemAlfabetica(disciplinas).map((disciplina) => (
        <ItemDaLista key={disciplina.id} disciplina={disciplina} />
      ))}
    </ul>
  );
}
