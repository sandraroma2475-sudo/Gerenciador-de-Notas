# 0013. Identidade visual "Caderno", com movimento contido

- Status: aceita
- Data: 2026-12-14

## Contexto

O público são bixos da USP, que acabaram de sair do cursinho e vivem de
caderno, marca-texto e post-it. O site precisa parecer próximo e calmo, nunca
um painel de banco nem um app de cobrança (ADR 0010). Foram testadas oito
direções em telas reais (início, disciplina, simulador, grade, primeiro acesso,
página de apresentação e onboarding).

## Decisão

- **Identidade "Caderno".** Papel quadriculado, tinta azul-marinho, caneta azul
  nos links e marca-texto amarelo como único destaque.
  - Modo claro: Caderno clássico. Modo escuro: Noturno (quadro-negro azul, giz).
    O tema segue o sistema; a escolha manual chega com as configurações.
  - Elementos próprios: marca-texto, sublinhado à mão, visto desenhado, anotação
    na margem (letra cursiva), post-it e traço de lápis no carregamento.
- **Fontes:** Fraunces (títulos e números grandes), Inter (texto) e Caveat
  (anotações), todas com licença OFL.
- **Fontes auto-hospedadas** (pacotes `@fontsource-variable`), servidas pelo
  próprio site. Carregar do Google Fonts enviaria o IP de cada visita ao Google,
  um terceiro a mais sem necessidade (LGPD), e quebraria o uso offline do PWA.
- **Tokens em CSS** (`apps/web/src/estilo/tokens.css`): nenhum componente usa
  cor solta. Contraste medido: texto ≥ 4,5:1 e bordas de campos ≥ 3:1 nos dois
  modos. A cor nunca é o único sinal (a situação sempre vem escrita).
- **Movimento contido:**
  - só para confirmar uma ação (visto ao salvar, média que se reescreve) ou
    mostrar o caminho (entrada escalonada no onboarding);
  - menos de meio segundo; o único movimento repetido é o lápis, e só enquanto
    algo carrega;
  - todo efeito de mouse também vale para o foco do teclado;
  - "reduzir movimento" no sistema desliga tudo, e cada elemento aparece direto
    no estado final;
  - nunca animar "reprovado", contagens, confete ou qualquer coisa que premie nota.

## Alternativas descartadas

- **Respiro** (minimalista, muito branco) e **Prancheta** (técnica, densa):
  frias demais para quem está chegando.
- **Barro, Maré, Ipê e Grafite** (paletas alternativas sobre a mesma base): boas,
  mas o Caderno conversa melhor com o dia a dia de estudante e tem elementos
  próprios que nenhuma outra tinha.
- **Google Fonts pelo CDN:** mais simples, mas expõe o IP de quem visita.
- **Fontes do sistema apenas:** zero custo de download, mas perde a personalidade
  (o título em Fraunces e as anotações em Caveat são metade da identidade).

## Consequências

- Primeira visita baixa cerca de 160 kB de fontes (só o subconjunto latino que a
  página usa); depois ficam em cache. O service worker do PWA (Fase 1) guarda
  tudo para uso offline.
- O canvas de design (fora do repositório), com as variações, os botões
  animados, a página de apresentação e o onboarding, é a referência visual da
  Fase 1.
- Cor nova só entra como token, com o contraste conferido nos dois modos.
