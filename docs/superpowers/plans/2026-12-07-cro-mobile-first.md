# CRO Mobile-First e Refinamento da Vitrine — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Melhorar a conversão da home em pedidos via WhatsApp, priorizando mobile, sem alterar catálogo, preços, horários, SKUs, SEO ou checkout existente.

**Architecture:** Manter o site estático HTML gerado, Tailwind/DaisyUI compilado e JavaScript vanilla. A primeira iteração reorganiza a composição da home e pequenos estados de interação, preservando os IDs públicos, o estado do carrinho e o fluxo de checkout. O Combo Ovomaltine será destacado usando o conteúdo e a imagem já existentes.

**Tech Stack:** HTML estático, Tailwind CSS 4, DaisyUI, JavaScript vanilla, Node.js build script, testes Python/Node existentes.

**Spec:** `docs/superpowers/specs/2026-12-07-cro-mobile-first-design.md`

## Global Constraints

- Não alterar preços, horários, produtos, SKUs ou área de atendimento.
- Não migrar o site estático para outro framework.
- Não trocar WhatsApp por outro checkout.
- Não inventar avaliações, descontos, selos, frete, disponibilidade ou afirmações comerciais.
- Preservar canonical, sitemap, redirects, dados estruturados, IDs públicos, URLs de produto e atribuição de campanhas.
- Manter Poppins e a paleta terracota já aprovada: `#FFF8F2`, `#FFFFFF`, `#C2410C`, `#9A3412`, `#FFF1E8`.
- Respeitar teclado, viewport estreito, toque e `prefers-reduced-motion`.
- Não tratar clique em WhatsApp como venda confirmada.

## Review Focus

- CTA em viewport estreito: deve levar ao cardápio/oferta sem adicionar automaticamente produto nem esconder categorias; testar em 320px e 375px.
- Combo Ovomaltine: deve usar o SKU/imagem/preço já existentes e não criar divergência entre destaque, cardápio e carrinho; testar os dados do card.
- Filtros e navegação: devem continuar alterando a visibilidade dos cards e preservando âncoras públicas; testar todos os filtros e links de categoria.
- Carrinho persistente: deve continuar aparecendo apenas com itens, refletir quantidade/total e abrir o modal; testar add, remove, total e checkout sem alterar o fluxo.
- Tracking: não duplicar eventos nem remover eventos existentes ao mover elementos; testar presença e unicidade dos hooks/atributos e revisar o código de instrumentação.

---

### Task 1: Congelar baseline e criar regressões da primeira iteração

**Files:**
- Create: `tests/cro_home_regression.py`
- Modify: `package.json:3-4`
- Test: `tests/cro_home_regression.py`

**Interfaces:**
- Consumes: `index.html`, `assets/js/cardapio.json`, `assets/js/script.js` e a saída de `npm run build`.
- Produces: testes executáveis pelo comando `npm test`, sem depender de rede ou navegador.

- [ ] **Step 1: Escrever os testes de baseline que inicialmente descrevem a mudança aprovada**

Criar testes para verificar: título e copy do primeiro bloco; CTA para `#cardapio`/`#cardapio-grid`; presença do Combo Ovomaltine com seu SKU existente, imagem existente e preço atual; presença dos IDs `cardapio`, `cardapio-grid`, `bottom-bar`, `btn-bottombar-carrinho`, `modal_carrinho`; preservação das URLs institucionais, canonical, JSON-LD, horário e links WhatsApp.

- [ ] **Step 2: Executar os testes novos antes da implementação**

Run: `python3 tests/cro_home_regression.py`
Expected: FAIL somente nas asserções da nova composição/CTA ainda não implementadas; invariantes atuais devem passar.

- [ ] **Step 3: Registrar o teste no `npm test`**

Inserir `python3 tests/cro_home_regression.py` no script de testes sem remover os testes existentes.

- [ ] **Step 4: Confirmar o baseline existente**

Run: `npm test`
Expected: os testes históricos e de Fase 1 continuam passando; o novo teste falha apenas no comportamento ainda não implementado.

- [ ] **Step 5: Commitar a base de testes**

```bash
git add tests/cro_home_regression.py package.json
git commit -m "test: define baseline da primeira iteracao de CRO"
```

### Task 2: Reorganizar o primeiro viewport da home

**Files:**
- Modify: `index.html:167-264`
- Modify: `assets/css/input.css:44-86` somente se houver regra estrutural que não possa ser expressa nas classes existentes.
- Test: `tests/cro_home_regression.py`

**Interfaces:**
- Consumes: IDs e conteúdo atuais da home, especialmente `sobre`, `cardapio`, `cardapio-grid`, `carousel-track` e o Combo Ovomaltine.
- Produces: primeiro bloco mobile com proposta de valor, operação local, CTA primário e oferta principal; todos os IDs públicos permanecem válidos.

- [ ] **Step 1: Ajustar o HTML do bloco inicial**

Organizar, nessa ordem, marca/status, headline curta, apoio sobre pedido via WhatsApp, informação operacional já publicada, CTA primário para `#cardapio-grid` ou `#cardapio` e CTA secundário para WhatsApp. Manter o conteúdo factual atual e não adicionar promessa de frete ou área nova.

- [ ] **Step 2: Promover o Combo Ovomaltine sem duplicar dados comerciais**

Usar a imagem, nome, preço, descrição e link já presentes no conteúdo atual. O bloco destacado deve levar o cliente ao cardápio/oferta; não deve adicionar o item automaticamente nem manter uma segunda fonte manual de preço.

- [ ] **Step 3: Ajustar hierarquia responsiva**

Usar classes Tailwind existentes para manter CTA e oferta legíveis em 320px/375px e confortáveis em desktop. Não criar dependência ou componente novo.

- [ ] **Step 4: Executar a regressão específica**

Run: `python3 tests/cro_home_regression.py`
Expected: PASS para composição, oferta, copy factual, IDs e links; sem falhas de invariantes.

- [ ] **Step 5: Commitar a reorganização**

```bash
git add index.html assets/css/input.css tests/cro_home_regression.py
git commit -m "feat: destacar oferta e CTA no primeiro viewport"
```

### Task 2.5: Configurador de sabores para combos

**Files:**
- Modify: `assets/js/script.js:15-123, 164-233, 425-618`
- Modify: `index.html` e `produto-template.html` adicionando o modal `modal_configurador_combo`.
- Regenerate: páginas em `produtos/` e páginas de produto na raiz via `node gerar-paginas.js`.
- Create: `tests/combo_configurator_regression.js`
- Modify: `tests/integration_regression.py` para permitir somente o modal aprovado nas páginas geradas.

**Interfaces:**
- Consumes: IDs de combos e sabores de `assets/js/cardapio.json`, estado atual do carrinho e fluxo WhatsApp.
- Produces: quatro escolhas para combos de 4, oito para o Combo Família, repetição permitida, validação antes de adicionar, resumo no carrinho e sabores no texto do WhatsApp.

- [ ] **Step 1: Escrever teste vermelho para quantidades, elegibilidade e repetição**

Verificar combos de 4 e 8, rejeitar bebidas/vinhos, rejeitar seleção incompleta e aceitar sabores repetidos.

- [ ] **Step 2: Implementar o configurador e estado de combos**

Usar `QUANTIDADES_COMBO`, `obterSaboresPermitidosCombo`, `validarSaboresCombo`, `adicionarComboConfigurado` e `carrinhoCombos`. O preço deve continuar vindo do SKU do combo.

- [ ] **Step 3: Implementar modal e resumo do pedido**

Renderizar selects nativos, contador, botão desabilitado até completar e resumo agrupado no carrinho. Não adicionar automaticamente produto nem introduzir dependência visual nova.

- [ ] **Step 4: Incluir sabores na mensagem do WhatsApp**

Manter o combo como item do pedido e incluir os sabores agrupados, sem enviar pedido durante o teste.

- [ ] **Step 5: Regenerar páginas e validar equivalência**

O template deve levar o mesmo modal às páginas de produto. O teste de integração deve preservar todo o conteúdo histórico fora do bloco novo.

- [ ] **Step 6: Executar os testes específicos**

Run: `node tests/combo_configurator_regression.js && npm test`
Expected: PASS em regras, preço, carrinho, páginas geradas, links, SEO e redirects.

### Task 3: Melhorar navegação de categorias e cards sem mudar catálogo

**Files:**
- Modify: `index.html:201-509`
- Modify: `assets/js/script.js:58-86, 189-209, 260-305` apenas quando necessário para o novo estado visual.
- Test: `tests/cro_home_regression.py`, `tests/product_cart_regression.js`

**Interfaces:**
- Consumes: `data-categoria-filtro`, `data-categoria`, `data-action`, `data-id`, `cardapioOriginal` e `carrinhoState` existentes.
- Produces: filtros acessíveis e cards com hierarquia de nome, descrição, preço e adicionar; IDs/SKUs permanecem idênticos.

- [ ] **Step 1: Adicionar testes para filtro e CTA de card**

Verificar programaticamente todas as categorias atuais, seus IDs de seção e a existência de botão `data-action="add"` com `data-id` correspondente ao catálogo. Verificar que nenhum produto, preço ou SKU foi removido.

- [ ] **Step 2: Melhorar a ordem e destaque dos cards**

Dar destaque visual ao bloco de combos existente, sem alterar os dados. Manter navegação horizontal de categorias, estados `aria-pressed` e `aria-label`.

- [ ] **Step 3: Preservar interação delegada**

Se houver mudança de markup, garantir que os listeners delegados continuem capturando cliques em filtros, adicionar e remover. Não substituir por listeners individuais que quebrem cards gerados ou páginas de produto.

- [ ] **Step 4: Executar testes de filtro e carrinho**

Run: `python3 tests/cro_home_regression.py && node tests/product_cart_regression.js`
Expected: PASS em filtros, adicionar/remover, badge, barra inferior e total.

- [ ] **Step 5: Commitar a melhoria de navegação**

```bash
git add index.html assets/js/script.js tests/cro_home_regression.py tests/product_cart_regression.js
git commit -m "feat: melhorar descoberta de categorias e produtos"
```

### Task 4: Consolidar barra de pedido e instrumentação sem duplicação

**Files:**
- Modify: `index.html:572-584, 718-762` apenas para texto, atributos ou hooks necessários.
- Modify: `assets/js/script.js:211-461` somente se o CTA ou estado da barra exigir ajuste.
- Modify: `produto-template.html:403-527` somente se a padronização de evento for necessária e preservada na geração.
- Test: `tests/cro_home_regression.py`, `tests/integration_regression.py`

**Interfaces:**
- Consumes: `bottom-bar`, `btn-bottombar-carrinho`, `checkout-form`, `dataLayer`, `gtag`, `fbq` e links WhatsApp atuais.
- Produces: barra de pedido clara, um hook por ação rastreada e o mesmo comportamento de checkout via WhatsApp.

- [ ] **Step 1: Escrever testes de unicidade e preservação**

Verificar que a home tem uma barra de pedido e um formulário de checkout, que os eventos/hook names existentes não aparecem duplicados por causa da reorganização e que o template de produto continua contendo o tracking aprovado.

- [ ] **Step 2: Melhorar o texto e a ação da barra**

Usar texto claro para total e ação de abertura do carrinho, mantendo a barra oculta sem itens e sem cobrir o conteúdo quando visível. Preservar foco e botão de fechar do modal.

- [ ] **Step 3: Padronizar apenas hooks necessários**

Se a nova CTA exigir medição, reutilizar eventos existentes e adicionar parâmetros estáveis de localização somente onde não houver duplicação. Não criar evento que represente venda confirmada.

- [ ] **Step 4: Executar testes de integração**

Run: `python3 tests/integration_regression.py && node tests/product_cart_regression.js`
Expected: PASS para HTML, JSON-LD, JS, menu, imagens, add/remove e rastreamento preservado.

- [ ] **Step 5: Commitar a barra e o tracking**

```bash
git add index.html assets/js/script.js produto-template.html tests/cro_home_regression.py
git commit -m "feat: clarificar barra de pedido e preservar medicao"
```

### Task 5: Validar build, acessibilidade e comportamento responsivo

**Files:**
- Modify: `tests/cro_home_regression.py` se uma lacuna de regressão for encontrada.
- Test: suíte completa e validação manual/browser da home publicada em preview.

**Interfaces:**
- Consumes: saída da Tasks 1–4.
- Produces: artefato `dist/` gerado e evidência de que a primeira iteração é publicável.

- [ ] **Step 1: Gerar o build**

Run: `npm run build`
Expected: build concluído sem erro, com home, produtos, assets e páginas institucionais em `dist/`.

- [ ] **Step 2: Executar a suíte completa**

Run: `npm test`
Expected: todos os testes passam, incluindo links, âncoras, SEO, integração, carrinho, redirects e CRO.

- [ ] **Step 3: Verificar JavaScript e diff**

Run: `node --check assets/js/script.js && git diff --check`
Expected: exit code 0 e nenhuma sujeira de whitespace.

- [ ] **Step 4: Verificar viewport e acessibilidade**

Abrir a home em 320px, 375px e desktop; verificar foco por teclado, scroll horizontal de categorias, `prefers-reduced-motion`, leitura dos CTAs, abertura do carrinho, adicionar/remover e envio do formulário sem publicar pedido real.

- [ ] **Step 5: Comparar invariantes antes de publicar**

Executar comparação programática de preços, horários, SKUs, URLs, canonical, JSON-LD e imagens entre o baseline aprovado e o build novo. Qualquer diferença fora do escopo bloqueia a publicação.

- [ ] **Step 6: Commitar somente ajustes de verificação**

```bash
git status --short
git diff --check
```

Se houver apenas alterações aprovadas, criar commit final com `chore: validate first CRO iteration`; caso contrário, corrigir a causa antes de continuar.

### Task 6: Preview, revisão visual e publicação controlada

**Files:**
- No new product files; usa todos os arquivos aprovados nas Tasks 1–5.
- Test: preview Vercel, URLs públicas e regressão final.

**Interfaces:**
- Consumes: build aprovado e branch com commits revisáveis.
- Produces: preview verificável, PR/deploy e matriz de URLs ao vivo.

- [ ] **Step 1: Criar preview com o branch aprovado**

Publicar o branch pelo mecanismo já configurado no repositório. Não publicar produção antes de revisar o preview em mobile e desktop.

- [ ] **Step 2: Revisar o preview**

Confirmar que o Combo Ovomaltine está visível, o CTA leva ao cardápio, o carrinho funciona, o layout não corta texto e a barra não cobre conteúdo.

- [ ] **Step 3: Executar validação final no preview**

Testar home, página de produto representativa, sitemap, robots, redirects da Fase 1 e uma URL inexistente com UTM. Esperar 200/301 conforme a rota e preservar query strings.

- [ ] **Step 4: Fazer merge/publicação somente após todos os testes**

Usar PR com status dos testes, sem alterar `main` diretamente. Após merge, confirmar o hash remoto e o deploy Vercel.

- [ ] **Step 5: Verificar produção externamente**

Testar os mesmos fluxos no domínio publicado, sem finalizar pedido real. Registrar status, canonical, CTA, oferta, carrinho, sitemap, robots e redirects.

- [ ] **Step 6: Entregar relatório curto**

Reportar arquivos alterados, testes, URL de produção, comportamento observado e quais métricas ainda dependem de dados futuros. Não declarar aumento de conversão sem comparação quantitativa.
