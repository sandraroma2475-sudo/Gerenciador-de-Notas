# 0014. Interface: CSS do Caderno com componentes do Radix, sem Tailwind

- Status: aceita
- Data: 2026-12-15
- Muda a sugestão do plano de 13/12 (Tailwind 4, shadcn/ui e Motion)

## Contexto

O plano da v2 sugeria Tailwind 4, shadcn/ui e Motion para a interface. Depois
dele, a identidade "Caderno" foi escolhida (ADR 0013) e já existe em CSS
próprio: tokens de cor nos modos claro e escuro, botões, marca-texto,
sublinhado à mão, post-it, visto e as regras de movimento.

A Fase 1 precisa de componentes difíceis de acertar na acessibilidade: janelas
e painéis que sobem de baixo (com foco preso e Esc para fechar), menus, abas,
o controle deslizante do simulador, avisos com "desfazer" e popovers.

## Decisão

- **Estilo em CSS próprio.** Os tokens ficam em `apps/web/src/estilo/` e cada
  componente tem o seu arquivo `*.module.css` (CSS Modules, que o Vite já
  suporta). Classes globais só para tokens, base e utilitários do Caderno
  (marca-texto, anotação, movimento).
- **Componentes complexos sobre o Radix Primitives** (pacote `radix-ui`, sem
  estilo nenhum): Dialog (janelas e painéis de baixo), DropdownMenu, Tabs,
  Slider, Popover e Toast. O Radix cuida do foco, do teclado e dos atributos
  ARIA; o Caderno cuida da aparência.
- **Uma camada só para o Radix.** Cada primitivo é embrulhado num componente
  nosso em `apps/web/src/ui/` (por exemplo `Janela`, `Menu`, `Deslizante`). O
  resto do app importa só de `ui/`, nunca do Radix direto. Trocar de biblioteca
  mexe numa pasta, não no app inteiro.
- **HTML nativo quando basta:** `<details>`, `<select>`, campos com
  `inputMode="decimal"`, `<form>` e botões de verdade.
- **Movimento em CSS** (as animações do ADR 0013) e um hook pequeno para
  números que contam até o valor novo, que respeita "reduzir movimento".
- **Ícones:** `lucide-react` (traço fino, combina com o Caderno; cada ícone
  entra no pacote só se for usado).
- **Acessibilidade testada:** axe nas páginas principais e navegação por
  teclado nos testes de ponta a ponta (Playwright), no CI.

## Alternativas descartadas

- **Tailwind 4 + shadcn/ui (o plano original):** muito conhecidos, mas
  obrigariam a reescrever em classes o CSS do Caderno que já existe, e o
  shadcn copia dezenas de arquivos de componentes para o repositório. Mais
  dependências e um segundo jeito de estilizar.
- **React Aria Components:** excelente em acessibilidade, porém mais pesado e
  com mais conceitos para quem vai manter o projeto.
- **Só HTML nativo:** `<dialog>` e `popover` resolvem parte, mas menus, abas,
  controle deslizante e avisos exigiriam reinventar e testar acessibilidade.
- **Motion (Framer Motion):** dezenas de kB a mais para animações que o CSS já faz.

## Consequências

- Menos dependências e pacote inicial menor (meta do plano: 150 a 200 kB
  comprimidos), com a identidade do Caderno intacta.
- Mais CSS escrito à mão: cada componente novo segue os tokens e as regras do
  ADR 0013. Uma checagem no CI (a partir da Etapa 1.1) barra cor escrita fora
  dos tokens.
- Custo: R$ 0 (Radix e lucide são MIT e ISC).
