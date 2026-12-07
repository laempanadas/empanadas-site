# Cardápio editorial e correção da vitrine — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remover a promoção duplicada, elevar o cardápio como superfície principal de pedido, corrigir enquadramento de bebidas e limpar os ícones sociais do rodapé.

**Architecture:** Manter HTML estático gerado, JavaScript vanilla e Tailwind/DaisyUI compilado. A home continua usando o carrossel original; o bloco `home-offer` e sua hidratação deixam de existir. A apresentação dos cards será dirigida pela categoria existente no HTML, sem mudar a fonte de dados.

**Tech Stack:** HTML estático, JavaScript vanilla, Tailwind CSS 4/DaisyUI, Node.js, testes Python/Node.

**Spec:** `docs/superpowers/specs/2026-12-08-cardapio-menu-editorial-design.md`

## Global Constraints

- Não alterar preços, produtos, SKUs, nomes, descrições, horários ou imagens do catálogo.
- Não duplicar promoções ou criar nova fonte comercial.
- Preservar configurador de combos, carrinho, WhatsApp, SEO, JSON-LD, canonical, sitemap, redirects e tracking.
- Usar o TikTok exatamente em `https://www.tiktok.com/@laempanadas39?_r=1&_t=ZS-9C1GuJvXfwf`.
- Não exibir `@laempanadas39` nem qualquer nome genérico no rodapé; os links sociais terão somente ícones e `aria-label`.
- Respeitar foco visível, alvo mínimo de toque, viewport estreito e `prefers-reduced-motion`.
- Não enviar pedido real durante os testes.

## Review Focus

- A remoção do painel estático não pode remover o carrossel original nem quebrar o carregamento do catálogo.
- A geração de páginas de produto não pode reintroduzir o bloco removido.
- As classes de imagem devem diferenciar bebidas de empanadas e não deformar latas/garrafas.
- Os dois links sociais devem ter URL, `aria-label` e somente SVG visível.
- A contagem de cards, preços, IDs, filtros e controles deve permanecer igual.

---

### Task 1: Remover a promoção duplicada e atualizar regressões

**Files:**
- Modify: `index.html`
- Modify: `assets/js/script.js`
- Modify: `assets/css/input.css`
- Modify: `tests/cro_home_regression.py`
- Modify: `tests/integration_regression.py` se necessário

- [ ] Escrever asserções que exigem zero `home-offer`, zero `data-oferta-*` e exatamente um `carousel-track`, mantendo a oferta original do carrossel.
- [ ] Executar os testes e confirmar que a regressão falha no painel duplicado atual.
- [ ] Remover somente o bloco estático da home, sua função de hidratação e as regras CSS específicas.
- [ ] Executar testes focados e confirmar que a home continua com carrossel, cardápio, filtros e CTA.

### Task 2: Refinar cards do cardápio e imagens por categoria

**Files:**
- Modify: `index.html`
- Modify: `assets/css/input.css`
- Regenerate/compile: `assets/css/styles.min.css` conforme o toolchain local
- Modify: `tests/cro_home_regression.py`

- [ ] Adicionar teste para garantir que itens `bebida` recebem apresentação contida (`object-contain`/área própria) e empanadas preservam enquadramento de comida.
- [ ] Ajustar a composição do grid e os espaçamentos para leitura rápida, sem alterar markup de ação ou dados comerciais.
- [ ] Aplicar tratamento visual específico para latas e garrafas: fundo limpo, padding interno e `object-contain`; manter combos/empanadas em `object-cover`.
- [ ] Validar que os cards em 320px, 375px, 390px e desktop não cortam preço ou ação.

### Task 3: Corrigir rodapé social

**Files:**
- Modify: `index.html`
- Modify: `produto-template.html`
- Regenerate: páginas em `produtos/` e raiz via `node gerar-paginas.js` quando aplicável
- Modify: `assets/css/input.css`
- Modify: testes de integração

- [ ] Escrever regressão para os links exatos de Instagram e TikTok, sem texto de usuário visível.
- [ ] Substituir o link textual do Instagram por botão/link circular somente com SVG e `aria-label`.
- [ ] Adicionar TikTok com o URL fornecido, somente SVG e `aria-label`.
- [ ] Compilar/regenerar páginas e verificar que o rodapé dos templates permanece consistente.

### Task 4: Validação visual e regressão completa

**Files:**
- Test: suíte existente, build e navegador

- [ ] Executar `npm run build`.
- [ ] Executar `npm test`, `node --check assets/js/script.js` e `git diff --check`.
- [ ] Abrir home local em 320px, 375px, 390px e desktop; confirmar um único banner, cardápio legível, bebidas proporcionais e ícones sociais.
- [ ] Testar filtros, adicionar produto simples, configurador de combo e abertura do carrinho sem enviar pedido.
- [ ] Comparar URLs, preços, SKUs, JSON-LD, sitemap e redirects com os testes de baseline.
- [ ] Fazer revisão independente antes de commit/publicação.
