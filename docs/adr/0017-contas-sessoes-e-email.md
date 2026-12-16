# 0017. Contas e sessões: detalhes de segurança e e-mail pelo Gmail do projeto

- Status: aceita
- Data: 2026-12-15
- Detalha o ADR 0006 (autenticação própria) e define o serviço de e-mail que
  ele deixou em aberto

## Contexto

O ADR 0006 decidiu login próprio na API em Go (e-mail e senha, Google,
"lembrar este aparelho" com cards). Faltava fixar os números e os fluxos, e
escolher como mandar e-mails de confirmação e de recuperação de senha sem
domínio próprio, que fica para depois do beta (ADR 0003).

## Decisão

### Senhas

- Hash **Argon2id** com 19 MiB de memória, 2 iterações e paralelismo 1 (o
  mínimo recomendado pela OWASP), sal aleatório de 16 bytes, guardado no
  formato PHC (`$argon2id$v=19$m=19456,t=2,p=1$…`). Se os parâmetros subirem,
  a senha é refeita no próximo login.
- Mínimo de 10 caracteres e máximo de 128, sem regras de "tem que ter número e
  símbolo". Recusa as 10 mil senhas mais comuns e a senha igual ao e-mail.
- Login com e-mail inexistente calcula o hash mesmo assim, para o tempo de
  resposta não revelar quem tem conta. A mensagem é sempre "E-mail ou senha
  incorretos".

### Cadastro

- E-mail (qualquer um, normalizado em minúsculas), senha, nome opcional e
  aceite dos Termos e da Política (a versão aceita e a data ficam guardadas).
  Turnstile sempre.
- **Exceção à "mesma resposta" do ADR 0006:** no cadastro, um e-mail que já
  tem conta recebe "Este e-mail já tem conta. Entre ou recupere a senha."
  Esconder isso obrigaria a bloquear o uso até a pessoa abrir o e-mail, o que
  contraria o "uso imediato". O risco (descobrir que alguém usa o site) fica
  contido pelo Turnstile e pelos limites de tentativas. No login e na
  recuperação de senha, a resposta continua igual para quem tem e quem não
  tem conta.
- Confirmação de e-mail por link (válido por 24 h), sem bloquear o uso.

### Sessão

- Token aleatório de 32 bytes; o banco guarda só o SHA-256.
- Cookie `__Host-sessao` com `HttpOnly`, `Secure`, `SameSite=Lax` e
  `Path=/`; expira depois de 30 dias sem uso e é renovado no uso (no máximo
  uma gravação por hora no banco).
- No máximo 20 sessões por conta. A lista em Configurações mostra quando
  começou, o último dia de uso e o tipo de aparelho ("Chrome no Android"),
  sem guardar o IP.
- Trocar ou redefinir a senha derruba as outras sessões e os aparelhos
  lembrados.

### "Lembrar este aparelho" e cards

- Só com a caixa marcada (desmarcada por padrão), com aviso para não marcar
  em computador público.
- Cookie `__Host-lembrar` com até 5 contas, cada uma com um token de 180 dias,
  guardado no banco só como hash e **trocado a cada uso**. Se um token já
  trocado aparecer de novo (sinal de cópia), todas as sessões e tokens da
  conta caem e a pessoa recebe um e-mail.
- Os cards no aparelho guardam só id da conta, nome de exibição, e-mail
  mascarado (s•••@gmail.com) e cor. Se o "lembrar" expirou, o card pede só a
  senha: o login aceita id da conta + senha, então o e-mail completo não fica
  guardado no aparelho.

### Recuperação de senha

- Pedido com Turnstile; resposta sempre igual. Se a conta existe, vai um link
  com token de uso único (guardado como hash), válido por 30 minutos; no
  máximo 3 por hora por conta.
- O token vai depois do `#` no link (`/redefinir-senha#token=…`), para não
  aparecer em logs nem no cabeçalho Referer.

### Entrar com Google

- OpenID Connect com código de autorização, PKCE, `state` e `nonce` (num
  cookie assinado de 10 minutos). Escopos `openid` e `email`.
- O ID token vem direto do endpoint de token do Google por TLS; a API confere
  emissor, público, validade, `nonce` e `email_verified`. Por vir dessa forma,
  a especificação OIDC dispensa conferir a assinatura (seção 3.1.3.7), o que
  evita uma biblioteca de JWT.
- A conta é achada pelo `sub` do Google. Se não houver, e existir conta com o
  mesmo e-mail: com e-mail confirmado, as duas se ligam; sem e-mail
  confirmado, a senha antiga é apagada e as sessões caem antes de ligar
  (defesa contra quem cadastra o e-mail de outra pessoa antes dela).

### Limites e Turnstile

- Contagens numa tabela do banco, por chave cifrada com HMAC (o IP e o
  e-mail não ficam guardados em claro).
- Login: 5 falhas em 15 minutos por e-mail passam a exigir Turnstile; 20 em
  uma hora bloqueiam aquele e-mail por 15 minutos. Por IP: 100 tentativas
  por hora.
- Cadastro e recuperação: Turnstile sempre e 10 por hora por IP.
- A regra de rate limiting do WAF da Vercel cobre `/api/contas`,
  `/api/sessoes` e `/api/senha` (ADR 0003).

### E-mails pelo Gmail do projeto

- Um Gmail criado só para o site, com verificação em duas etapas e uma senha
  de app, envia por SMTP (`smtp.gmail.com`, porta 465, TLS). A Vercel só
  bloqueia a porta 25. Biblioteca padrão do Go (`net/smtp`), sem dependência.
- O envio fica atrás de uma interface pequena (`Remetente`). No
  desenvolvimento, os e-mails aparecem no terminal; trocar pelo Resend com
  domínio próprio depois é escrever outro adaptador.
- Teto de 400 e-mails por dia (o Gmail permite cerca de 500). Acima disso, a
  tela pede para tentar mais tarde.
- Texto simples e direto, em português, sem rastreamento de abertura.
- O mesmo remetente avisa a autora quando chega feedback.

### Excluir conta e administração

- Excluir a conta pede a senha (ou um login com Google recente) e apaga tudo
  na hora, com e-mail de confirmação.
- O papel de administradora é marcado direto no banco. As rotas de
  administração conferem o papel no servidor e exigem login com Google, que
  tem verificação em duas etapas.

## Alternativas descartadas

- **Resend sem domínio:** só envia para o e-mail da dona da conta; serve para
  avisos de feedback, não para pessoas que se cadastram.
- **Comprar o domínio agora:** melhor entrega, mas exige decidir o nome e
  antecipa um custo que ficou para depois do beta. Continua sendo o caminho
  para o lançamento.
- **Brevo ou similares com remetente @gmail.com:** um e-mail @gmail.com
  enviado pelo servidor de outra empresa falha na autenticação (SPF, DKIM e
  DMARC) e tende a cair no spam.
- **JWT em `localStorage` ou JWT sem estado em cookie:** o primeiro fica
  exposto a XSS; o segundo não deixa revogar uma sessão.
- **Bibliotecas de OIDC e JWT:** desnecessárias com o ID token vindo direto do
  Google por TLS.

## Consequências

- Mais código de segurança nosso: cada fluxo tem testes automáticos, e o
  checklist OWASP ASVS nível 1 roda antes do beta.
- O Gmail do projeto vira uma peça de infraestrutura: senha num gerenciador
  de senhas, verificação em duas etapas e a senha de app só nas variáveis da
  Vercel.
- Custo: R$ 0. Dependência nova no Go: `golang.org/x/crypto` (Argon2id).
