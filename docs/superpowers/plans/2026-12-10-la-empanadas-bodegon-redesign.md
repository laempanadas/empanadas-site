# La Empanadas Bodegón Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Substituir a aparência genérica Tailwind/DaisyUI da home e do template de produto por uma identidade visual de bodegón contemporâneo, preservando integralmente o comportamento de compra, SEO, tracking e acessibilidade.

**Architecture:** Manter o HTML estático como fonte de conteúdo e hooks comportamentais, reorganizando apenas a apresentação e a semântica visual necessária. Centralizar a identidade em tokens e seletores específicos de `assets/css/input.css`; não alterar a lógica de `assets/js/script.js`. O carrossel continua com o mesmo comportamento e o Combo Ovomaltine permanece como slide 1/preload.

**Tech Stack:** HTML estático, Tailwind CSS 4, DaisyUI existente, CSS customizado em `assets/css/input.css`, JavaScript existente sem alteração de lógica, Google Fonts com fallbacks locais, scripts de regressão Python/Node.

**Spec:** `docs/superpowers/specs/2026-12-10-la-empanadas-bodegon-redesign-design.md`

## Global Constraints

- Preservar IDs, atributos `data-*`, âncoras, URLs, metatags SEO, JSON-LD e catálogo completo.
- Não alterar a lógica de `assets/js/script.js`.
- Preservar carrinho, combos, WhatsApp, tracking e fluxo de checkout.
- Usar Fraunces 500/600/700 e Manrope 400/500/600/700, com fallbacks locais.
- Usar a paleta: `#F4EBDD`, `#FFF9F0`, `#29231F`, `#C88A35`, `#A94F35`, `#66705A`.
- Garantir touch targets de pelo menos 44px, `tabular-nums`, foco visível e `prefers-reduced-motion`.
- Não tratar snapshots antigos de `integration_regression.py` como bloqueio do redesign.
- Não regenerar as 52 páginas nesta etapa.

## Review Focus

- Hooks comportamentais: filtros, controles de item, combos, carrinho e barra inferior devem continuar encontrando os mesmos IDs e `data-*`; verificar nos testes de regressão existentes e em inspeção estrutural.
- Catálogo completo: nenhuma seção/card pode desaparecer ao reorganizar o HTML; comparar IDs, categorias e quantidade de itens antes/depois.
- Mobile ordering: hero, promoção, filtros e cards devem permanecer utilizáveis em viewport estreita; verificar visualmente em mobile.
- Acessibilidade de interação: botões, links, fechar modal, filtros e CTAs devem manter foco visível e área mínima de toque; testar navegação por teclado e inspeção CSS.
- Movimento e mídia: carrossel, hover e imagens devem respeitar `prefers-reduced-motion`, mantendo `object-contain` para bebidas e fallback de imagem; verificar CSS compilado e comportamento reduzido.

## Arquivos e responsabilidades

- Modify: `index.html` — estrutura visual da home, hero, navegação e classes de apresentação; preservar conteúdo, metatags, IDs e hooks.
- Modify: `produto-template.html` — estrutura visual da página de produto e rodapé/modal; preservar placeholders, SEO, breadcrumb, CTA e hooks.
- Modify: `assets/css/input.css` — tokens, fontes, layout responsivo, cards, hero, estados e acessibilidade.
- Do not modify: `assets/js/script.js` — lógica de catálogo, filtros, carrinho, combos, WhatsApp e tracking.
- Verify: `assets/css/styles.min.css` — artefato compilado gerado pelo build, sem edição manual.
- Verify: `tests/cro_home_regression.py`, `tests/links_regression.py`, `tests/anchors_regression.py`, `tests/seo_local_regression.py`, `tests/integration_regression.py`, `tests/product_cart_regression.js`, `tests/combo_configurator_regression.js`, `tests/redirect_regression.js`.

### Task 1: Fixar tokens, fontes e base visual

**Files:**
- Modify: `assets/css/input.css`
- Modify: `index.html` — links/preload das fontes, mantendo todos os metadados existentes.
- Modify: `produto-template.html` — links/preload das fontes, mantendo todos os metadados existentes.

**Interfaces:**
- Produces: tokens CSS reutilizáveis para home, produto, cardápio, modal, footer e barra inferior.
- Preserves: classes/hooks que `script.js` usa para seleção e eventos.

- [ ] Mapear os tokens atuais e referências a Poppins, terracota e superfícies antigas antes da edição.
- [ ] Substituir a carga de fonte Poppins por Fraunces 500/600/700 e Manrope 400/500/600/700, mantendo preconnect, `display=swap`, `noscript` e fallbacks.
- [ ] Definir tokens para papel, creme, carvão, dourado, terracota, oliva, bordas e estados de foco usando os valores exatos da spec.
- [ ] Atualizar base de `body`, títulos, preços, descrições, foco, `tabular-nums`, touch targets e reduced motion sem depender de classes genéricas conflitantes.
- [ ] Rodar `npm run build` e confirmar que `assets/css/styles.min.css` é gerado sem erro.

### Task 2: Reestruturar a home para hero e cardápio artesanal

**Files:**
- Modify: `index.html`
- Modify: `assets/css/input.css`

**Interfaces:**
- Consumes: tokens e base tipográfica da Task 1.
- Produces: hero responsivo e cards que mantêm `cardapio-grid`, IDs de categorias, `data-categoria`, `data-action`, `data-id`, `data-item-id` e `controls-*`.

- [ ] Preservar e catalogar todos os IDs, âncoras, categorias e atributos comportamentais antes de reorganizar a marcação.
- [ ] Reestruturar a abertura para mensagem alinhada à esquerda, CTA de cardápio/WhatsApp, status/horários e promoção integrada em duas áreas no desktop e ordem mobile definida na spec.
- [ ] Manter `carousel-track`, `slide1`, `slide2`, links de promoção, preload do Combo Ovomaltine e controles atuais.
- [ ] Transformar os cards do `cardapio-grid` em fichas de balcão: imagem dominante, conteúdo em papel, divisor, sabor em Fraunces, preço dourado e botão de adicionar com pelo menos 44px.
- [ ] Preservar tratamento `object-contain` das bebidas, conteúdo completo e marcadores de combo sem introduzir novos hooks JS.
- [ ] Aplicar filtros com aparência de etiquetas de balcão, mantendo `categorias-container`, `data-categoria-filtro` e `aria-pressed`.
- [ ] Verificar manualmente desktop/mobile e executar os testes de links, âncoras, CRO e carrinho.

### Task 3: Reestruturar template de produto

**Files:**
- Modify: `produto-template.html`
- Modify: `assets/css/input.css`

**Interfaces:**
- Consumes: tokens da Task 1 e componentes visuais da home da Task 2.
- Produces: template visual consistente preservando todos os placeholders, SEO, breadcrumb, CTA WhatsApp, bottom bar, modal e controles do carrinho.

- [ ] Preservar todos os placeholders `{{...}}`, metatags, JSON-LD, canonical, Open Graph, Twitter, breadcrumb e URLs.
- [ ] Reorganizar o cabeçalho, título, categoria, preço, imagem, descrição, ingredientes e nutrição na hierarquia editorial aprovada.
- [ ] Aplicar moldura de papel e tratamento tipográfico do produto sem quebrar `food-image`, dimensões, fallback ou carregamento prioritário.
- [ ] Manter `controls-{{PRODUTO_ID}}`, `data-action`, `data-id`, `data-item-id`, `btn-pedir-whatsapp-produto`, `bottom-bar`, `btn-bottombar-carrinho` e todos os IDs de modal/formulário.
- [ ] Restilizar footer, breadcrumb, CTA de WhatsApp, modal e barra inferior com os tokens novos, mantendo contraste e alvos de toque.
- [ ] Rodar os testes de produto, combo, redirect, SEO e links; verificar uma página gerada apenas quando o template for usado em etapa posterior.

### Task 4: Verificação final e relatório de regressões intencionais

**Files:**
- Verify: arquivos modificados e `assets/css/styles.min.css`.
- Do not modify: `assets/js/script.js`.

**Interfaces:**
- Consumes: home e template visual final das Tasks 1–3.
- Produces: build verificável, testes executados e lista explícita de snapshots antigos esperadamente divergentes.

- [ ] Executar `git diff --check` e confirmar que `assets/js/script.js` permanece sem alterações.
- [ ] Executar `npm run build`.
- [ ] Executar `npm test`; registrar separadamente falhas de snapshot visual/regressão causadas pelo redesign, sem tratá-las como falha funcional automática.
- [ ] Executar verificações estruturais de IDs, `data-*`, âncoras, URLs e metatags comparando a versão anterior e a nova.
- [ ] Testar teclado/foco, viewport mobile, reduced motion, filtros, adicionar item, configuração de combo, abrir carrinho e CTA WhatsApp.
- [ ] Revisar screenshot desktop/mobile e remover qualquer ornamento que prejudique leitura ou decisão de compra.
- [ ] Reportar o que passou, o que divergiu intencionalmente e o que ficou para a regeneração das 52 páginas/snapshots.

## Ordem de execução

Executar Tasks 1–4 em sequência. Cada task deve terminar com build/teste correspondente antes da próxima. A regeneração das 52 páginas e atualização intencional dos snapshots ficam fora deste plano e exigem uma etapa posterior aprovada.
