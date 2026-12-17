import { Outlet, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { ProvedorDeAvisos } from '../ui/index.ts';

/**
 * Ao trocar de página (não na primeira carga), leva o foco ao título da página
 * nova, para quem usa teclado ou leitor de tela não ficar perdido no topo.
 */
function useFocoAoNavegar() {
  const roteador = useRouter();
  useEffect(
    () =>
      roteador.subscribe('onResolved', (evento) => {
        if (!evento.fromLocation || !evento.pathChanged) return;
        const alvo = document.querySelector<HTMLElement>('main h1') ?? document.getElementById('conteudo');
        if (!alvo) return;
        if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
        alvo.focus({ preventScroll: true });
      }),
    [roteador],
  );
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
