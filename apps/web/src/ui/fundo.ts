/**
 * Deixa o resto da página inerte enquanto uma janela modal está aberta: nada
 * lá fora recebe foco nem clique. O Radix já esconde o fundo dos leitores de
 * tela (aria-hidden); o `inert` fecha também o teclado, como pede o WCAG.
 */
let abertas = 0;

export function travarFundo(): () => void {
  const raiz = document.getElementById('raiz');
  abertas += 1;
  raiz?.setAttribute('inert', '');
  let liberado = false;
  return () => {
    if (liberado) return;
    liberado = true;
    abertas -= 1;
    if (abertas === 0) raiz?.removeAttribute('inert');
  };
}
