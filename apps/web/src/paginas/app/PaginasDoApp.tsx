import { Link } from '@tanstack/react-router';
import { REPOSITORIO } from '../../conteudo/projeto.ts';
import { Cartao, EstadoVazio } from '../../ui/index.ts';
import { useTitulo } from '../../utilidades/titulo.ts';

/*
 * Telas provisórias da Etapa 1.1: a casca do app com navegação. O conteúdo de
 * verdade (disciplinas, simulador, cenários) chega na Etapa 1.2.
 */

export function InicioDoApp() {
  useTitulo('Início');
  return (
    <>
      <h1>Seu semestre</h1>
      <EstadoVazio
        titulo="Nenhuma disciplina ainda"
        texto="Logo dá para criar disciplinas, copiar o critério de cada professor e simular as notas."
      />
    </>
  );
}

export function Disciplinas() {
  useTitulo('Disciplinas');
  return (
    <>
      <h1>Disciplinas</h1>
      <EstadoVazio titulo="Nada por aqui ainda" texto="As disciplinas de cada semestre vão aparecer nesta tela." />
    </>
  );
}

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
