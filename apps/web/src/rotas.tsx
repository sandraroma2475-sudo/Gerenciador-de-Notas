import { createRootRoute, createRoute, createRouter, lazyRouteComponent } from '@tanstack/react-router';
import { LayoutApp } from './layouts/LayoutApp.tsx';
import { LayoutPublico } from './layouts/LayoutPublico.tsx';
import { Raiz } from './layouts/Raiz.tsx';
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

// App, com a navegação inferior (celular) ou lateral (computador).
const app = createRoute({ getParentRoute: () => raiz, path: '/app', component: LayoutApp });

const inicioDoApp = createRoute({
  getParentRoute: () => app,
  path: '/',
  component: lazyRouteComponent(() => import('./paginas/app/PaginasDoApp.tsx'), 'InicioDoApp'),
});

const disciplinas = createRoute({
  getParentRoute: () => app,
  path: '/disciplinas',
  component: lazyRouteComponent(() => import('./paginas/app/PaginasDoApp.tsx'), 'Disciplinas'),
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
  app.addChildren([inicioDoApp, disciplinas, simular, mais]),
]);

export const roteador = createRouter({
  routeTree: arvoreDeRotas,
  defaultPreload: 'intent',
  scrollRestoration: true,
  defaultPendingComponent: () => <Carregando />,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof roteador;
  }
}
