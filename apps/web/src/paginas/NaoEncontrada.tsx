import { LayoutPublico } from '../layouts/LayoutPublico.tsx';
import { BotaoLink, EstadoVazio } from '../ui/index.ts';
import { useTitulo } from '../utilidades/titulo.ts';

export function NaoEncontrada() {
  useTitulo('Página não encontrada');
  return (
    <LayoutPublico>
      <EstadoVazio
        nivel={1}
        titulo="Esta página não existe"
        texto="O endereço pode ter mudado ou estar digitado errado."
        acao={<BotaoLink to="/">Ir para o início</BotaoLink>}
      />
    </LayoutPublico>
  );
}
