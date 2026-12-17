import { Link } from '@tanstack/react-router';
import { ArchiveRestore, Code, FileText, type LucideIcon, Route, Save, SlidersHorizontal } from 'lucide-react';
import { BotaoLink, Cartao, classes } from '../../ui/index.ts';
import { useTitulo } from '../../utilidades/titulo.ts';
import { DemonstracaoDaP2 } from './DemonstracaoDaP2.tsx';
import estilos from './Inicio.module.css';

interface Recurso {
  readonly titulo: string;
  readonly texto: string;
  readonly Icone: LucideIcon;
  /** Ainda não existe: mostra "em breve" (ser honesto sobre o que o site faz hoje). */
  readonly emBreve?: boolean;
}

const RECURSOS: readonly Recurso[] = [
  {
    titulo: 'Simulador e mapa de aprovação',
    texto: '"E se eu tirar 6 na P2?" responde na hora, para cada combinação de notas.',
    Icone: SlidersHorizontal,
  },
  {
    titulo: 'Cenários salvos',
    texto: 'Guarde simulações para comparar depois, sem mexer nas notas de verdade.',
    Icone: Save,
  },
  {
    titulo: 'Média ponderada de vários semestres',
    texto: 'Pelos créditos de cada disciplina, inclusive semestres que ainda vão acontecer.',
    Icone: Route,
  },
  {
    titulo: 'Traga seus dados da versão antiga',
    texto: 'O backup do Gerenciador de Notas entra com as mesmas médias.',
    Icone: ArchiveRestore,
  },
  { titulo: 'Código aberto', texto: 'Qualquer pessoa pode conferir como as contas são feitas.', Icone: Code },
  {
    titulo: 'Histórico escolar em PDF',
    texto: 'As disciplinas da sua matrícula aparecem sozinhas, lidas no seu aparelho.',
    Icone: FileText,
    emBreve: true,
  },
];

export function Inicio() {
  useTitulo();

  return (
    <>
      <section className={classes(estilos.faixa, estilos.abertura)} aria-labelledby="titulo-inicio">
        <div className={estilos.textoDeAbertura}>
          <p className="anotacao entra">feito por estudante da USP, para quem está chegando</p>
          <h1 id="titulo-inicio" className={classes(estilos.titulo, 'entra')} style={{ animationDelay: '80ms' }}>
            Sua média, <span className="grifar">sem calculadora</span>.
          </h1>
          <p className={classes(estilos.chamada, 'entra')} style={{ animationDelay: '160ms' }}>
            Organize as disciplinas, copie o critério de cada professor e veja quanto precisa em cada prova. As contas
            são feitas no seu aparelho.
          </p>
          <div className={classes(estilos.acoes, 'entra')} style={{ animationDelay: '240ms' }}>
            <BotaoLink to="/criar-conta" tamanho="grande">
              Criar minha conta
            </BotaoLink>
            <BotaoLink to="/demonstracao" variante="secundario" tamanho="grande">
              Ver demonstração <span aria-hidden="true">→</span>
            </BotaoLink>
          </div>
          <p className={estilos.letrasMiudas}>Grátis e sem anúncios. Não pedimos número USP nem e-mail USP.</p>
        </div>
        <div className={classes(estilos.lugarDaDemonstracao, 'entra')} style={{ animationDelay: '200ms' }}>
          <DemonstracaoDaP2 />
        </div>
      </section>

      <section id="como-funciona" className={classes(estilos.faixa, estilos.secao)} aria-labelledby="titulo-como">
        <div className={estilos.cabecalhoDaSecao}>
          <h2 id="titulo-como" className={estilos.tituloDaSecao}>
            Como funciona
          </h2>
          <p className="anotacao">três passos, e dá para mudar tudo depois</p>
        </div>
        <ol className={estilos.passos}>
          <Cartao elemento="li" levanta>
            <span className={classes(estilos.numeroDoPasso)} aria-hidden="true">
              <span className="marca-texto">1</span>
            </span>
            <h3 className={estilos.tituloDoPasso}>Monte o semestre</h3>
            <p>Crie suas disciplinas em poucos toques. Em breve, dá para puxar tudo do histórico escolar em PDF.</p>
          </Cartao>
          <Cartao elemento="li" levanta>
            <span className={estilos.numeroDoPasso} aria-hidden="true">
              <span className="marca-texto">2</span>
            </span>
            <h3 className={estilos.tituloDoPasso}>Copie o critério do professor</h3>
            <p>
              Provas, listas, pesos, descarte da menor nota e até fórmulas com "se", do jeito que está no e-Disciplinas.
            </p>
          </Cartao>
          <Cartao elemento="li" levanta>
            <span className={estilos.numeroDoPasso} aria-hidden="true">
              <span className="marca-texto">3</span>
            </span>
            <h3 className={estilos.tituloDoPasso}>Veja o que falta</h3>
            <p>Quanto você precisa em cada prova, simulações e a média ponderada ao longo dos semestres.</p>
          </Cartao>
        </ol>
      </section>

      <section className={classes(estilos.faixa, estilos.secao)} aria-labelledby="titulo-recursos">
        <div className={estilos.cabecalhoDaSecao}>
          <h2 id="titulo-recursos" className={estilos.tituloDaSecao}>
            O que dá para fazer
          </h2>
        </div>
        <ul className={estilos.recursos}>
          {RECURSOS.map(({ titulo, texto, Icone, emBreve }) => (
            <li key={titulo} className={estilos.recurso}>
              <Icone className={estilos.iconeDoRecurso} size={26} aria-hidden="true" />
              <div>
                <h3 className={estilos.tituloDoRecurso}>
                  {titulo}
                  {emBreve && <span className={estilos.emBreve}>em breve</span>}
                </h3>
                <p className={estilos.textoDoRecurso}>{texto}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={classes(estilos.faixa, estilos.secao, estilos.dados)} aria-labelledby="titulo-dados">
        <div className={classes('postit', estilos.combinado)}>
          <p className={estilos.tituloDoCombinado} aria-hidden="true">
            combinado:
          </p>
          <ul>
            <li>não pedimos seu número USP;</li>
            <li>suas notas servem só para você;</li>
            <li>nada de anúncio nem venda de dados;</li>
            <li>sem lembretes, rankings ou contagem regressiva.</li>
          </ul>
        </div>
        <div className={estilos.textoDosDados}>
          <h2 id="titulo-dados" className={estilos.tituloDaSecao}>
            Seus dados são seus
          </h2>
          <p>
            Você entra com o e-mail que quiser. As contas são feitas no seu aparelho, os dados ficam na sua conta para
            abrir em qualquer lugar, e você baixa ou apaga tudo quando quiser.
          </p>
          <Link to="/como-tratamos-seus-dados" className="link">
            Como tratamos seus dados
          </Link>
        </div>
      </section>

      <div className={estilos.faixa}>
        <section className={estilos.final} aria-labelledby="titulo-final">
          <h2 id="titulo-final" className={estilos.tituloDaSecao}>
            Bora largar a calculadora?
          </h2>
          <p>Leva poucos minutos para montar o primeiro semestre.</p>
          <div className={estilos.acoes}>
            <BotaoLink to="/criar-conta" tamanho="grande" className={estilos.botaoClaro}>
              Criar minha conta
            </BotaoLink>
          </div>
        </section>
      </div>
    </>
  );
}
