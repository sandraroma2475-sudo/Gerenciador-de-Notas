import { Link } from '@tanstack/react-router';
import { CRIADORA } from '../../conteudo/criadora.ts';
import { EMAIL_DO_PROJETO, VERSAO_DOS_DOCUMENTOS } from '../../conteudo/projeto.ts';
import { Documento, estilosDoDocumento } from './Documento.tsx';

/*
 * RASCUNHO para revisão jurídica antes do lançamento. A verificar:
 * - bases legais escolhidas para cada finalidade (art. 7º da LGPD);
 * - redação sobre transferência internacional (art. 33) e garantias dos fornecedores;
 * - regras para adolescentes (LGPD art. 14 e ECA Digital, Lei 15.211/2025);
 * - obrigações de agente de pequeno porte (encarregado e canal de contato).
 */

interface Tratamento {
  readonly dados: string;
  readonly finalidade: string;
  readonly base: string;
}

const TRATAMENTOS: readonly Tratamento[] = [
  {
    dados: 'E-mail, nome de exibição, senha (só o hash) e data de aceite dos termos',
    finalidade: 'Criar e manter a conta, entrar e recuperar a senha',
    base: 'Execução do contrato (art. 7º, V)',
  },
  {
    dados: 'Identificador e e-mail da conta Google',
    finalidade: 'Entrar com Google, se você escolher',
    base: 'Execução do contrato (art. 7º, V)',
  },
  {
    dados: 'Semestres, disciplinas, avaliações, notas, critérios, cenários, curso e unidade',
    finalidade: 'Guardar, sincronizar e calcular as suas médias',
    base: 'Execução do contrato (art. 7º, V)',
  },
  {
    dados: 'Sessões (início, último dia de uso, tipo de aparelho) e contagens de tentativas de login, cifradas',
    finalidade: 'Proteger a conta contra invasões e abusos',
    base: 'Legítimo interesse (art. 7º, IX)',
  },
  {
    dados: 'Token de "lembrar este aparelho"',
    finalidade: 'Entrar com um toque no mesmo aparelho',
    base: 'Consentimento (art. 7º, I), que você pode revogar',
  },
  {
    dados: 'Mensagens de feedback e de contato',
    finalidade: 'Responder e melhorar o site',
    base: 'Legítimo interesse (art. 7º, IX)',
  },
];

export function Privacidade() {
  const responsavel = CRIADORA.nome ?? 'a criadora do projeto';

  return (
    <Documento
      titulo="Política de privacidade"
      resumo={
        <>
          Como o Gerenciador Acadêmico trata dados pessoais, nos termos da Lei Geral de Proteção de Dados (Lei
          13.709/2018). Para um resumo em linguagem simples, veja{' '}
          <Link to="/como-tratamos-seus-dados" className="link">
            Como tratamos seus dados
          </Link>
          .
        </>
      }
      versaoPreliminar={VERSAO_DOS_DOCUMENTOS}
    >
      <h2>1. Quem é responsável</h2>
      <p>
        O Gerenciador Acadêmico é um projeto estudantil independente, gratuito e sem vínculo com a Universidade de São
        Paulo. A controladora dos dados é {responsavel}, pessoa física, que atende pelo e-mail{' '}
        <a href={`mailto:${EMAIL_DO_PROJETO}`} className="link">
          {EMAIL_DO_PROJETO}
        </a>
        .
      </p>

      <h2>2. Quais dados, para quê e com que base legal</h2>
      <div className={estilosDoDocumento.tabela}>
        <table>
          <thead>
            <tr>
              <th scope="col">Dados</th>
              <th scope="col">Para quê</th>
              <th scope="col">Base legal</th>
            </tr>
          </thead>
          <tbody>
            {TRATAMENTOS.map((t) => (
              <tr key={t.dados}>
                <td>{t.dados}</td>
                <td>{t.finalidade}</td>
                <td>{t.base}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        As contagens de uso do site são agregadas por dia, sem identificar ninguém e sem notas; por isso não são dados
        pessoais (art. 12). Não tratamos dados pessoais sensíveis e não pedimos número USP.
      </p>

      <h2>3. Com quem compartilhamos</h2>
      <p>Só com os fornecedores que fazem o site funcionar, cada um limitado ao seu papel:</p>
      <ul>
        <li>Supabase: banco de dados, em servidor na região de São Paulo.</li>
        <li>Vercel: hospedagem do site e do servidor do app, com processamento em São Paulo.</li>
        <li>Google: envio de e-mails pela conta Gmail do projeto e, se você escolher, login com Google.</li>
        <li>Cloudflare: proteção contra robôs (Turnstile) no cadastro e no login.</li>
      </ul>
      <p>
        Não vendemos dados e não os compartilhamos para publicidade. Dados só são entregues a autoridades quando a lei
        obrigar.
      </p>

      <h2>4. Transferência internacional</h2>
      <p>
        Alguns desses fornecedores são empresas estrangeiras e podem tratar dados fora do Brasil, com as garantias
        previstas nos seus termos de proteção de dados, conforme o art. 33 da LGPD.
      </p>

      <h2>5. Por quanto tempo</h2>
      <p>
        Enquanto a conta existir. Ao excluir a conta, os dados saem do banco na hora; cópias de segurança automáticas do
        provedor, quando existem, são substituídas em poucos dias. Contagens de tentativas de login são descartadas
        depois de pouco tempo.
      </p>

      <h2>6. Segurança</h2>
      <p>
        Conexões cifradas (HTTPS), senhas guardadas com Argon2id, sessões que podem ser encerradas a qualquer momento e
        banco de dados que só entrega a cada conta as suas próprias linhas. O código é aberto, para que qualquer pessoa
        possa conferir essas proteções.
      </p>

      <h2>7. Seus direitos</h2>
      <p>
        Você pode pedir confirmação e acesso aos seus dados, correção, portabilidade (uma cópia em arquivo), eliminação,
        informação sobre compartilhamento e revogação de consentimento (art. 18). A maior parte vai poder ser feita no
        próprio app; o resto, pelo e-mail acima. Respondemos em até 15 dias.
      </p>

      <h2>8. Menores de 18 anos</h2>
      <p>
        O site é feito para estudantes de graduação. Se você tem menos de 18 anos, use-o com o conhecimento de quem é
        responsável por você.
      </p>

      <h2>9. Incidentes</h2>
      <p>
        Se um incidente de segurança puder trazer risco a você, avisamos você e, quando a lei exigir, a Autoridade
        Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>10. Mudanças nesta política</h2>
      <p>Avisamos no site e por e-mail antes de qualquer mudança passar a valer.</p>
    </Documento>
  );
}
