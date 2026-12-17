import { CRIADORA } from '../../conteudo/criadora.ts';
import { EMAIL_DO_PROJETO, RELATO_DE_SEGURANCA, REPOSITORIO, SUGESTOES_E_PROBLEMAS } from '../../conteudo/projeto.ts';
import { Cartao } from '../../ui/index.ts';
import { Documento } from './Documento.tsx';

export function Criadora() {
  return (
    <Documento titulo="Criadora e contato">
      <h2>Quem fez</h2>
      {CRIADORA.nome ? (
        <>
          <p>
            <strong>{CRIADORA.nome}</strong>
            {CRIADORA.curso && <>, {CRIADORA.curso}</>}.
          </p>
          {CRIADORA.bio.map((paragrafo) => (
            <p key={paragrafo}>{paragrafo}</p>
          ))}
          {CRIADORA.links.length > 0 && (
            <ul>
              {CRIADORA.links.map((link) => (
                <li key={link.url}>
                  <a href={link.url} className="link">
                    {link.rotulo}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p>
          O Gerenciador Acadêmico é feito por uma estudante da USP, de forma independente, sem vínculo oficial com a
          universidade.
        </p>
      )}

      <h2>Por que existe</h2>
      <p>
        Cada professor define o próprio critério de avaliação, e acompanhar o semestre vira conta de calculadora: quanto
        falta na P2, quanto pesa a lista, como fica a média ponderada se uma prova não for bem. Muita gente faz isso na
        mão ou numa planilha. Este site junta tudo num lugar só, com as contas feitas no seu aparelho e sem pressão por
        notas.
      </p>

      <h2>Contato</h2>
      <Cartao elemento="section" aria-label="Formas de contato">
        <ul>
          <li>
            <strong>Dúvidas e pedidos sobre seus dados:</strong>{' '}
            <a href={`mailto:${EMAIL_DO_PROJETO}`} className="link">
              {EMAIL_DO_PROJETO}
            </a>
          </li>
          <li>
            <strong>Sugestões e problemas:</strong>{' '}
            <a href={SUGESTOES_E_PROBLEMAS} className="link">
              abra uma issue no GitHub
            </a>
          </li>
          <li>
            <strong>Falha de segurança:</strong>{' '}
            <a href={RELATO_DE_SEGURANCA} className="link">
              relato privado no GitHub
            </a>{' '}
            (não publique numa issue aberta).
          </li>
        </ul>
      </Cartao>

      <h2>Código aberto</h2>
      <p>
        Todo o código está no{' '}
        <a href={REPOSITORIO} className="link">
          GitHub
        </a>
        , sob a licença AGPL-3.0; o motor de notas é MIT e pode ser usado em outros projetos.
      </p>
    </Documento>
  );
}
