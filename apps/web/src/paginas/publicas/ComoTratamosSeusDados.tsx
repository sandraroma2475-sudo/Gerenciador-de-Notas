import { Link } from '@tanstack/react-router';
import { EMAIL_DO_PROJETO, VERSAO_DOS_DOCUMENTOS } from '../../conteudo/projeto.ts';
import { Cartao } from '../../ui/index.ts';
import { Documento } from './Documento.tsx';

/*
 * Resumo em linguagem simples. A versão formal está em Privacidade.tsx.
 * A verificar antes do lançamento (revisão jurídica): prazo das cópias de
 * segurança do provedor do banco e a redação sobre transferência internacional.
 */
export function ComoTratamosSeusDados() {
  return (
    <Documento
      titulo="Como tratamos seus dados"
      resumo={
        <>
          O resumo, em linguagem simples. A versão completa está na{' '}
          <Link to="/privacidade" className="link">
            Política de privacidade
          </Link>
          .
        </>
      }
      versaoPreliminar={VERSAO_DOS_DOCUMENTOS}
    >
      <Cartao elemento="section" aria-labelledby="em-poucas-palavras">
        <h2 id="em-poucas-palavras" className="so-leitor">
          Em poucas palavras
        </h2>
        <ul>
          <li>Você entra com o e-mail que quiser. Não pedimos número USP nem e-mail USP.</li>
          <li>Suas notas servem só para você: nada é vendido e nada vira anúncio.</li>
          <li>As médias e as simulações são calculadas no seu aparelho.</li>
          <li>Você baixa uma cópia ou apaga tudo quando quiser.</li>
        </ul>
      </Cartao>

      <h2>O que guardamos</h2>
      <ul>
        <li>
          <strong>Conta:</strong> e-mail, nome de exibição (se você quiser dar um), a senha em forma embaralhada (nem
          nós conseguimos ler) e as datas de criação da conta e de aceite dos termos. Se você entrar com Google,
          guardamos o identificador da sua conta Google e o e-mail que ela informa.
        </li>
        <li>
          <strong>O que você cadastra:</strong> semestres, disciplinas, avaliações, notas, critérios e cenários de
          simulação. Curso e unidade, se você informar.
        </li>
        <li>
          <strong>Segurança:</strong> as sessões abertas (quando começaram, o último dia de uso e o tipo de aparelho) e
          contagens de tentativas de login, guardadas de forma cifrada e descartadas depois de pouco tempo.
        </li>
        <li>
          <strong>Uso do site:</strong> contagens por dia (por exemplo, quantas simulações foram feitas), sem saber quem
          fez e sem nenhuma nota.
        </li>
      </ul>

      <h2>O que não guardamos</h2>
      <ul>
        <li>Número USP. E-mail USP só se você escolher usá-lo para entrar.</li>
        <li>
          O arquivo do histórico escolar. Quando essa função chegar, o PDF será lido no seu aparelho e descartado; só as
          disciplinas e notas que você confirmar vão para a sua conta.
        </li>
        <li>Endereço IP ou conteúdo de notas nos registros de funcionamento (logs) do site.</li>
      </ul>

      <h2>Onde os dados ficam</h2>
      <ul>
        <li>
          <strong>Banco de dados:</strong> Supabase, num servidor na região de São Paulo.
        </li>
        <li>
          <strong>Site e servidor do app:</strong> Vercel, com o processamento em São Paulo. A Vercel é uma empresa dos
          Estados Unidos e entrega os arquivos do site por uma rede mundial.
        </li>
        <li>
          <strong>E-mails</strong> de confirmação de conta e de recuperação de senha: enviados por uma conta Gmail do
          projeto (Google).
        </li>
        <li>
          <strong>Proteção contra robôs</strong> no cadastro e no login: Cloudflare Turnstile.
        </li>
        <li>
          <strong>Entrar com Google:</strong> só se você escolher essa opção.
        </li>
        <li>
          <strong>No seu aparelho:</strong> uma cópia dos seus dados, para o app funcionar sem internet. Ao sair da
          conta, essa cópia é apagada. Se você marcar "lembrar este aparelho", ficam só o nome de exibição, o e-mail
          mascarado (s•••@gmail.com) e a cor do seu cartão de conta.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        Só os necessários para o site funcionar: o da sessão, o de "lembrar este aparelho" (se você marcar) e um
        temporário durante o login com Google. Nenhum cookie de anúncio ou de rastreamento e nenhum serviço de análise
        de terceiros.
      </p>

      <h2>Quem vê suas notas</h2>
      <p>
        Só você, dentro do app. Nada é compartilhado com a USP, com empresas ou com anunciantes. A administradora do
        site tem acesso técnico ao banco de dados para mantê-lo funcionando e não consulta as notas de ninguém, a não
        ser que você peça ajuda com um problema na sua conta.
      </p>

      <h2>Por quanto tempo</h2>
      <p>
        Enquanto a sua conta existir. Ao apagar a conta, tudo sai do banco de dados na hora. Cópias de segurança
        automáticas do provedor do banco, quando existem, são substituídas em poucos dias.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Pela Lei Geral de Proteção de Dados (LGPD, art. 18), você pode confirmar se tratamos seus dados, acessá-los,
        corrigi-los, baixar uma cópia, apagá-los, saber com quem são compartilhados e revogar um consentimento (como o
        "lembrar este aparelho"). Quase tudo vai dar para fazer no próprio app; para o resto, escreva para{' '}
        <a href={`mailto:${EMAIL_DO_PROJETO}`} className="link">
          {EMAIL_DO_PROJETO}
        </a>
        .
      </p>

      <h2>Mudanças</h2>
      <p>Se algo mudar, avisamos no site e por e-mail antes de passar a valer.</p>
    </Documento>
  );
}
