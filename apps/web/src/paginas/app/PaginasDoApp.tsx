import { Link } from '@tanstack/react-router';
import { REPOSITORIO } from '../../conteudo/projeto.ts';
import { Cartao, EstadoVazio } from '../../ui/index.ts';
import { useTitulo } from '../../utilidades/titulo.ts';

/*
 * Telas ainda provisórias: o simulador e os cenários chegam na Etapa 1.2b; o
 * "Mais" ganha backup e configurações nas próximas etapas.
 */

export function Simular() {
  useTitulo('Simular');
  return (
    <>
      <h1>Simular</h1>
      <EstadoVazio
        titulo="Simulações chegam em breve"
        texto="Aqui vai dar para testar notas, ver o mapa de aprovação e guardar cenários."
      />
    </>
  );
}

export function Mais() {
  useTitulo('Mais');
  return (
    <>
      <h1>Mais</h1>
      <Cartao elemento="section" aria-label="Sobre o site">
        <ul>
          <li>
            <Link to="/como-tratamos-seus-dados" className="link">
              Como tratamos seus dados
            </Link>
          </li>
          <li>
            <Link to="/termos" className="link">
              Termos de uso
            </Link>
          </li>
          <li>
            <Link to="/privacidade" className="link">
              Política de privacidade
            </Link>
          </li>
          <li>
            <Link to="/criadora" className="link">
              Criadora e contato
            </Link>
          </li>
          <li>
            <a href={REPOSITORIO} className="link">
              Código aberto no GitHub
            </a>
          </li>
        </ul>
      </Cartao>
    </>
  );
}
