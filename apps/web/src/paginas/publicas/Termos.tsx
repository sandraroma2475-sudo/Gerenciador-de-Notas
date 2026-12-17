import { Link } from '@tanstack/react-router';
import { EMAIL_DO_PROJETO, RELATO_DE_SEGURANCA, REPOSITORIO, VERSAO_DOS_DOCUMENTOS } from '../../conteudo/projeto.ts';
import { Documento } from './Documento.tsx';

/*
 * RASCUNHO para revisão jurídica antes do lançamento. A verificar: alcance da
 * limitação de responsabilidade diante do Código de Defesa do Consumidor,
 * idade mínima e regras do ECA Digital (Lei 15.211/2025).
 */
export function Termos() {
  return (
    <Documento
      titulo="Termos de uso"
      resumo="As regras para usar o Gerenciador Acadêmico. Ao criar uma conta, você concorda com elas e com a Política de privacidade."
      versaoPreliminar={VERSAO_DOS_DOCUMENTOS}
    >
      <h2>1. O que é o serviço</h2>
      <p>
        O Gerenciador Acadêmico ajuda estudantes a organizar disciplinas, notas e médias. É um projeto estudantil
        independente, gratuito e sem anúncios. <strong>Não é um site oficial da Universidade de São Paulo</strong> e não
        tem acesso aos sistemas da universidade.
      </p>

      <h2>2. Sua conta</h2>
      <ul>
        <li>Use um e-mail que seja seu e guarde a sua senha; ninguém do projeto vai pedi-la.</li>
        <li>Cada conta é de uma pessoa. Você responde pelo que for feito nela.</li>
        <li>Se desconfiar que alguém entrou na sua conta, troque a senha e encerre as outras sessões.</li>
      </ul>

      <h2>3. Os cálculos ajudam, mas não são oficiais</h2>
      <p>
        Médias, notas necessárias e simulações são estimativas feitas a partir do que você cadastra e do critério que
        você copia. O registro oficial é o da universidade (JupiterWeb) e de quem dá a disciplina. Confira sempre o
        critério no e-Disciplinas. O site pode ter erros; se achar um, conte para a gente.
      </p>

      <h2>4. O que não é permitido</h2>
      <ul>
        <li>Tentar acessar dados de outras pessoas.</li>
        <li>Tentar derrubar, sobrecarregar ou burlar as proteções do site.</li>
        <li>Usar robôs para criar contas ou fazer pedidos em massa.</li>
        <li>Usar o site para qualquer coisa ilegal.</li>
      </ul>
      <p>
        Achou uma falha de segurança? Conte em privado pelo{' '}
        <a href={RELATO_DE_SEGURANCA} className="link">
          relato de segurança do GitHub
        </a>
        , sem acessar dados de ninguém além dos seus.
      </p>

      <h2>5. Seus dados</h2>
      <p>
        O que você cadastra é seu. Como tratamos esses dados está na{' '}
        <Link to="/privacidade" className="link">
          Política de privacidade
        </Link>
        .
      </p>

      <h2>6. Código aberto</h2>
      <p>
        O código do site está no{' '}
        <a href={REPOSITORIO} className="link">
          GitHub
        </a>
        , sob a licença AGPL-3.0 (o motor de notas, sob a MIT). Estes termos valem para o uso do site no ar.
      </p>

      <h2>7. Disponibilidade</h2>
      <p>
        O serviço é gratuito e mantido por estudante. Pode ficar fora do ar, mudar ou ser encerrado. Antes de encerrar,
        avisamos com antecedência e deixamos você baixar os seus dados.
      </p>

      <h2>8. Responsabilidade</h2>
      <p>
        Na medida permitida pela lei, o projeto não responde por decisões tomadas com base nos cálculos do site nem por
        perdas causadas por períodos fora do ar.
      </p>

      <h2>9. Encerramento da conta</h2>
      <p>
        Você pode excluir a sua conta quando quiser, e tudo é apagado. Contas que descumprirem estes termos podem ser
        suspensas.
      </p>

      <h2>10. Mudanças e lei aplicável</h2>
      <p>
        Avisamos no site e por e-mail antes de qualquer mudança nestes termos passar a valer. Valem as leis do Brasil.
      </p>

      <h2>11. Contato</h2>
      <p>
        <a href={`mailto:${EMAIL_DO_PROJETO}`} className="link">
          {EMAIL_DO_PROJETO}
        </a>
      </p>
    </Documento>
  );
}
