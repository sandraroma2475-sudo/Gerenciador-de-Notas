import { createRootRoute, createRoute, createRouter, lazyRouteComponent } from '@tanstack/react-router';
import { LayoutPublico } from './layouts/LayoutPublico.tsx';
import { Raiz } from './layouts/Raiz.tsx';
import { type AbaDaDisciplina, lerAba } from './paginas/app/disciplina/abas.ts';
import { ErroNaPagina } from './paginas/ErroNaPagina.tsx';
import { NaoEncontrada } from './paginas/NaoEncontrada.tsx';
import { Inicio } from './paginas/publicas/Inicio.tsx';
import { Carregando } from './ui/index.ts';

/*
 * Rotas em código (ADR 0015). A página inicial vem no pacote principal; as
 * outras são baixadas só quando abertas.
 */

const raiz = createRootRoute({ component: Raiz, notFoundComponent: NaoEncontrada });

// Páginas públicas, com topo e rodapé.
const publico = createRoute({ getParentRoute: () => raiz, id: 'publico', component: LayoutPublico });

const inicio = createRoute({ getParentRoute: () => publico, path: '/', component: Inicio });

const comoTratamosSeusDados = createRoute({
  getParentRoute: () => publico,
  path: '/como-tratamos-seus-dados',
  component: lazyRouteComponent(() => import('./paginas/publicas/ComoTratamosSeusDados.tsx'), 'ComoTratamosSeusDados'),
});

const criadora = createRoute({
  getParentRoute: () => publico,
  path: '/criadora',
  component: lazyRouteComponent(() => import('./paginas/publicas/Criadora.tsx'), 'Criadora'),
});

const termos = createRoute({
  getParentRoute: () => publico,
  path: '/termos',
  component: lazyRouteComponent(() => import('./paginas/publicas/Termos.tsx'), 'Termos'),
});

const privacidade = createRoute({
  getParentRoute: () => publico,
  path: '/privacidade',
  component: lazyRouteComponent(() => import('./paginas/publicas/Privacidade.tsx'), 'Privacidade'),
});

const entrar = createRoute({
  getParentRoute: () => publico,
  path: '/entrar',
  component: lazyRouteComponent(() => import('./paginas/publicas/EmBreve.tsx'), 'Entrar'),
});

const criarConta = createRoute({
  getParentRoute: () => publico,
  path: '/criar-conta',
  component: lazyRouteComponent(() => import('./paginas/publicas/EmBreve.tsx'), 'CriarConta'),
});

const demonstracao = createRoute({
  getParentRoute: () => publico,
  path: '/demonstracao',
  component: lazyRouteComponent(() => import('./paginas/publicas/EmBreve.tsx'), 'Demonstracao'),
});

// App, com a navegação inferior (celular) ou lateral (computador). Fica fora do
// pacote principal: quem só visita a página inicial não baixa o banco local.
const app = createRoute({
  getParentRoute: () => raiz,
  path: '/app',
  component: lazyRouteComponent(() => import('./layouts/LayoutApp.tsx'), 'LayoutApp'),
});

/** Lê um parâmetro de texto da URL; qualquer outra coisa vira ausente. */
function texto(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.length > 0 && valor.length <= 64 ? valor : undefined;
}

const inicioDoApp = createRoute({
  getParentRoute: () => app,
  path: '/',
  validateSearch: (busca: Record<string, unknown>): { semestre?: string } => {
    const semestre = texto(busca.semestre);
    return semestre ? { semestre } : {};
  },
  component: lazyRouteComponent(() => import('./paginas/app/InicioDoApp.tsx'), 'InicioDoApp'),
});

const disciplinas = createRoute({
  getParentRoute: () => app,
  path: '/disciplinas',
  component: lazyRouteComponent(() => import('./paginas/app/Disciplinas.tsx'), 'Disciplinas'),
});

const disciplina = createRoute({
  getParentRoute: () => app,
  path: '/disciplinas/$disciplinaId',
  validateSearch: (busca: Record<string, unknown>): { aba?: AbaDaDisciplina } => {
    const aba = lerAba(busca.aba);
    return aba ? { aba } : {};
  },
  component: lazyRouteComponent(() => import('./paginas/app/disciplina/Disciplina.tsx'), 'Disciplina'),
});

const simular = createRoute({
  getParentRoute: () => app,
  path: '/simular',
  component: lazyRouteComponent(() => import('./paginas/app/PaginasDoApp.tsx'), 'Simular'),
});

const mais = createRoute({
  getParentRoute: () => app,
  path: '/mais',
  component: lazyRouteComponent(() => import('./paginas/app/PaginasDoApp.tsx'), 'Mais'),
});

const arvoreDeRotas = raiz.addChildren([
  publico.addChildren([inicio, comoTratamosSeusDados, criadora, termos, privacidade, entrar, criarConta, demonstracao]),
  app.addChildren([inicioDoApp, disciplinas, disciplina, simular, mais]),
]);

export const roteador = createRouter({
  routeTree: arvoreDeRotas,
  defaultPreload: 'intent',
  scrollRestoration: true,
  defaultPendingComponent: () => <Carregando />,
  defaultErrorComponent: ErroNaPagina,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof roteador;
  }
}
