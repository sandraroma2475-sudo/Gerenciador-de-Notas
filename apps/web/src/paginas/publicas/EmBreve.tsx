import { BotaoLink } from '../../ui/index.ts';
import { useTitulo } from '../../utilidades/titulo.ts';
import estilos from './EmBreve.module.css';

function PaginaEmBreve({
  titulo,
  texto,
  mostrarDemonstracao = true,
}: {
  readonly titulo: string;
  readonly texto: string;
  readonly mostrarDemonstracao?: boolean;
}) {
  useTitulo(titulo);
  return (
    <section className={estilos.emBreve} aria-labelledby="titulo-em-breve">
      <p className="anotacao">em breve</p>
      <h1 id="titulo-em-breve">{titulo}</h1>
      <p className={estilos.texto}>{texto}</p>
      <div className={estilos.acoes}>
        {mostrarDemonstracao && <BotaoLink to="/demonstracao">Ver demonstração</BotaoLink>}
        <BotaoLink to="/" variante="secundario">
          Voltar para o início
        </BotaoLink>
      </div>
    </section>
  );
}

export function Entrar() {
  return (
    <PaginaEmBreve
      titulo="Entrar"
      texto="As contas estão quase prontas. Enquanto isso, dá para conhecer o app pela demonstração."
    />
  );
}

export function CriarConta() {
  return (
    <PaginaEmBreve
      titulo="Criar conta"
      texto="As contas estão quase prontas. Enquanto isso, dá para conhecer o app pela demonstração."
    />
  );
}

export function Demonstracao() {
  return (
    <PaginaEmBreve
      titulo="Demonstração"
      texto="A demonstração completa, com disciplinas e notas de exemplo, chega em breve. Por enquanto, experimente a simulação da P2 na página inicial."
      mostrarDemonstracao={false}
    />
  );
}
