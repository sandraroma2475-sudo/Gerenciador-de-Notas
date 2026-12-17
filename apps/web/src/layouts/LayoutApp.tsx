import { Link, Outlet } from '@tanstack/react-router';
import { BookOpen, Ellipsis, House, type LucideIcon, SlidersHorizontal } from 'lucide-react';
import { ProvedorDoBancoLocal } from '../dados/BancoLocal.tsx';
import { Logo } from '../ui/index.ts';
import estilos from './LayoutApp.module.css';

interface ItemDeNavegacao {
  readonly para: '/app' | '/app/disciplinas' | '/app/simular' | '/app/mais';
  readonly rotulo: string;
  readonly Icone: LucideIcon;
}

const ITENS: readonly ItemDeNavegacao[] = [
  { para: '/app', rotulo: 'Início', Icone: House },
  { para: '/app/disciplinas', rotulo: 'Disciplinas', Icone: BookOpen },
  { para: '/app/simular', rotulo: 'Simular', Icone: SlidersHorizontal },
  { para: '/app/mais', rotulo: 'Mais', Icone: Ellipsis },
];

/** Moldura do app: navegação no rodapé (celular) ou na lateral (computador). */
export function LayoutApp() {
  return (
    <div className={estilos.app} data-navegacao-inferior="">
      <nav aria-label="App" className={estilos.navegacao}>
        <Link to="/" className={estilos.marca}>
          <Logo tamanho={30} />
          Gerenciador Acadêmico
        </Link>
        <ul className={estilos.itens}>
          {ITENS.map(({ para, rotulo, Icone }) => (
            <li key={para}>
              <Link to={para} className={estilos.item} activeOptions={{ exact: para === '/app' }}>
                <Icone size={22} aria-hidden="true" />
                <span className={estilos.rotulo}>{rotulo}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className={estilos.area}>
        <p className={estilos.previa}>
          Prévia em construção: o que você cria aqui fica só neste navegador, sem conta e sem cópia na nuvem.
        </p>
        <main id="conteudo" tabIndex={-1} className={estilos.conteudo}>
          <ProvedorDoBancoLocal>
            <Outlet />
          </ProvedorDoBancoLocal>
        </main>
      </div>
    </div>
  );
}
