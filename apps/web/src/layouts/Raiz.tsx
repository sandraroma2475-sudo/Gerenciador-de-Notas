import { Outlet, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { ProvedorDeAvisos } from '../ui/index.ts';

/** Quanto esperar o título de uma página que ainda está carregando dados. */
const ESPERA_PELO_TITULO_MS = 1500;

function focar(alvo: HTMLElement): void {
  if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
  alvo.focus({ preventScroll: true });
}

/** O foco se perdeu (o elemento focado saiu da página) e ninguém o pegou ainda? */
function focoPerdido(): boolean {
  return document.activeElement === null || document.activeElement === document.body;
}

/**
 * Ao trocar de página (não na primeira carga), leva o foco ao título da página
 * nova, para quem usa teclado ou leitor de tela não ficar perdido no topo. Se o
 * título ainda não apareceu (dados carregando), espera um pouco por ele.
 */
function useFocoAoNavegar() {
  const roteador = useRouter();
  useEffect(() => {
    let pararDeEsperar: (() => void) | undefined;
    const cancelarInscricao = roteador.subscribe('onResolved', (evento) => {
      pararDeEsperar?.();
      if (!evento.fromLocation || !evento.pathChanged) return;
      const principal = document.getElementById('conteudo');
      const titulo = document.querySelector<HTMLElement>('main h1');
      if (titulo) focar(titulo);
      if (!principal) return;
      // Enquanto a página carrega, o título pode aparecer depois ou ser trocado por
      // outro (estado "carregando" → conteúdo). Se o foco se perder nisso, vai
      // para o título novo; se a pessoa já foi para outro lugar, fica onde está.
      const observador = new MutationObserver(() => {
        const atual = principal.querySelector<HTMLElement>('h1');
        if (atual && focoPerdido()) focar(atual);
      });
      const limite = window.setTimeout(() => {
        pararDeEsperar?.();
        if (focoPerdido()) focar(principal.querySelector<HTMLElement>('h1') ?? principal);
      }, ESPERA_PELO_TITULO_MS);
      pararDeEsperar = () => {
        observador.disconnect();
        window.clearTimeout(limite);
        pararDeEsperar = undefined;
      };
      observador.observe(principal, { childList: true, subtree: true });
    });
    return () => {
      pararDeEsperar?.();
      cancelarInscricao();
    };
  }, [roteador]);
}

export function Raiz() {
  useFocoAoNavegar();
  return (
    <ProvedorDeAvisos>
      <a className="pular-para-conteudo" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Outlet />
    </ProvedorDeAvisos>
  );
}
