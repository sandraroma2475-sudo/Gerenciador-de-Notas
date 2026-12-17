import { Link, Outlet } from '@tanstack/react-router';
import { Menu as IconeMenu } from 'lucide-react';
import type { ReactNode } from 'react';
import { REPOSITORIO } from '../conteudo/projeto.ts';
import { BotaoLink, ItemDeMenu, Logo, Menu, SeparadorDeMenu } from '../ui/index.ts';
import estilos from './LayoutPublico.module.css';

function Rodape() {
  return (
    <footer className={estilos.rodape}>
      <div className={estilos.faixa}>
        <p>Feito por estudante da USP. Não é um site oficial da Universidade de São Paulo.</p>
        <nav aria-label="Rodapé">
          <ul className={estilos.linksRodape}>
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
        </nav>
      </div>
    </footer>
  );
}

/** Moldura das páginas públicas: topo com navegação, conteúdo e rodapé. */
export function LayoutPublico({ children }: { readonly children?: ReactNode }) {
  return (
    <div className={estilos.pagina}>
      <header className={estilos.topo}>
        <div className={estilos.faixa}>
          <Link to="/" className={estilos.marca} aria-label="Gerenciador Acadêmico, página inicial">
            <Logo tamanho={34} />
            <span className={estilos.nome} aria-hidden="true">
              Gerenciador Acadêmico
            </span>
          </Link>

          <nav aria-label="Principal" className={estilos.navegacao}>
            <Link to="/" hash="como-funciona" className={estilos.linkNav} activeOptions={{ includeHash: true }}>
              Como funciona
            </Link>
            <Link to="/como-tratamos-seus-dados" className={estilos.linkNav}>
              Seus dados
            </Link>
            <BotaoLink to="/entrar" variante="secundario" tamanho="compacto">
              Entrar
            </BotaoLink>
            <BotaoLink to="/criar-conta" tamanho="compacto">
              Criar conta
            </BotaoLink>
          </nav>

          <div className={estilos.compacta}>
            <BotaoLink to="/entrar" variante="secundario" tamanho="compacto">
              Entrar
            </BotaoLink>
            <Menu
              gatilho={
                <button type="button" className={estilos.botaoMenu} aria-label="Abrir menu">
                  <IconeMenu size={22} aria-hidden="true" />
                </button>
              }
            >
              <ItemDeMenu comoFilho>
                <Link to="/" hash="como-funciona">
                  Como funciona
                </Link>
              </ItemDeMenu>
              <ItemDeMenu comoFilho>
                <Link to="/como-tratamos-seus-dados">Como tratamos seus dados</Link>
              </ItemDeMenu>
              <ItemDeMenu comoFilho>
                <Link to="/criadora">Criadora e contato</Link>
              </ItemDeMenu>
              <SeparadorDeMenu />
              <ItemDeMenu comoFilho>
                <Link to="/criar-conta">Criar conta</Link>
              </ItemDeMenu>
            </Menu>
          </div>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className={estilos.conteudo}>
        {children ?? <Outlet />}
      </main>

      <Rodape />
    </div>
  );
}
