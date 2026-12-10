# La Empanadas — redesign visual bodegón contemporâneo

## Intenção

Transformar a experiência visual do site de um conjunto de componentes genéricos Tailwind/DaisyUI em uma casa de empanadas argentinas artesanais, com linguagem de papel impresso, forno e balcão contemporâneo. O objetivo é aumentar reconhecimento de marca e desejo pelo produto sem prejudicar a escolha rápida e a finalização pelo WhatsApp.

## Usuários e resultado esperado

O visitante é alguém em Santo André procurando decidir rapidamente o que pedir. Ao entrar, deve reconhecer a marca, entender que as empanadas são assadas diariamente, perceber a promoção vigente e chegar ao cardápio sem esforço.

## Escopo

- Redesenhar a estrutura visual de `index.html`.
- Redesenhar a estrutura visual de `produto-template.html`.
- Refatorar tokens, componentes visuais e responsividade em `assets/css/input.css`.
- Manter o catálogo completo, os templates e os pontos de integração atuais.
- Não alterar a lógica de `assets/js/script.js`.

## Fora do escopo

- Alterar preços, nomes, descrições ou imagens do catálogo.
- Alterar o fluxo do carrinho, combos, WhatsApp ou checkout.
- Alterar URLs, âncoras, metatags SEO, JSON-LD ou eventos de tracking.
- Regenerar as 52 páginas ou atualizar snapshots nesta etapa.
- Fazer o redesign depender da aprovação dos snapshots antigos de `integration_regression.py`.

## Antiobjetivos

- Não criar cards idênticos com aparência de dashboard/SaaS.
- Não duplicar a promoção em múltiplos pontos da abertura.
- Não usar terracota em todos os elementos interativos.
- Não sacrificar legibilidade, contraste, acessibilidade ou velocidade de pedido em favor de decoração.
- Não introduzir dependência de JavaScript para layout ou conteúdo essencial.

## Direção visual aprovada

### Paleta

- `#F4EBDD` — papel queimado, fundo principal.
- `#FFF9F0` — creme claro, superfícies de leitura.
- `#29231F` — carvão espresso, títulos e texto principal.
- `#C88A35` — dourado de forno, preços e destaque de compra.
- `#A94F35` — terracota assada, CTA e promoção.
- `#66705A` — verde oliva apagado, status e detalhes secundários.

O dourado fica reservado para valores e sinais de intenção de compra. A terracota será usada nos CTAs e na promoção, não como cor universal.

### Tipografia

- `Fraunces` para títulos, nomes de sabores e chamadas de marca.
- `Manrope` para preços, descrições, navegação e controles.
- `Georgia, serif` e `system-ui, sans-serif` como fallbacks locais.
- Google Fonts carregadas com `display=swap`, mantendo preconnect e fallback funcional.

### Princípios

1. Uma promoção dominante na dobra.
2. Fotografia de comida como principal elemento expressivo.
3. Superfícies de papel e divisores finos em vez de sombras de componentes.
4. Hierarquia assimétrica controlada no hero, com alinhamento à esquerda.
5. Interface de pedido objetiva e conservadora, especialmente no mobile.
6. Uma única grande assinatura visual: a abertura editorial com promoção integrada.

## Estrutura da home

### Cabeçalho

Manter o cabeçalho sticky, logo, status de funcionamento e botão de carrinho. A composição será mais enxuta, com fundo creme e marcação visual em carvão/terracota. O botão de carrinho continuará com `id="btn-abrir-carrinho"` e o badge `id="badge-cart"`.

### Hero

No desktop, composição em duas áreas:

- Esquerda: título da marca, mensagem sobre empanadas assadas diariamente, localização, horários e CTAs.
- Direita: promoção atual em imagem ampla, com título, preço/texto existente e CTA para a âncora do combo.

No mobile, a ordem será: marca e mensagem, CTA primário, promoção, categorias. O carrossel continuará com `id="carousel-track"`, `slide1` e `slide2`, mantendo links e âncoras existentes.

A mensagem principal será curta, em Fraunces, com largura controlada para não virar um bloco genérico de marketing.

### Categorias

Manter `id="categorias-container"`, os botões/links e `data-categoria-filtro`. Visual de etiquetas de balcão em linha horizontal, com alvo mínimo de 44px. A categoria ativa usará terracota; as demais usarão papel/creme e carvão.

### Cardápio

Manter `id="cardapio"`, `id="cardapio-title"`, `id="cardapio-grid"`, IDs de categorias e todos os cards/catalog items. A grade terá cards de ficha artesanal, com imagem dominante, divisor de papel e conteúdo compacto.

## Card de empanada

Estrutura visual desejada:

- Figura/imagem ampla com proporção estável.
- Conteúdo em creme claro, sem sombra padrão de DaisyUI.
- Nome em Fraunces, descrição em Manrope.
- Preço com `font-variant-numeric: tabular-nums` em dourado.
- Controle de adicionar preservando `data-action`, `data-id`, `id` de controles e `data-item-id`.
- Botão com altura e área de toque mínima de 44px.
- Combos podem ter marcador terracota discreto; bebidas preservam `object-contain`.
- Hover limitado a contraste, borda e pequeno movimento de imagem; respeitar `prefers-reduced-motion`.

## Página de produto

Manter todas as tags SEO, placeholders, JSON-LD, breadcrumb, CTA de WhatsApp, barra inferior e IDs de carrinho. Reorganizar visualmente para:

- Cabeçalho de marca compacto.
- Título e categoria próximos da imagem, com preço destacado.
- Imagem como peça principal, em moldura de papel.
- Descrição, ingredientes e informações nutricionais em seções com hierarquia editorial.
- CTA de adicionar e CTA de WhatsApp visualmente distintos, mas igualmente acessíveis.
- Navegação e rodapé no mesmo sistema visual da home.

## Compatibilidade e preservação técnica

Obrigatório preservar:

- IDs, `data-*`, âncoras e URLs existentes.
- Metatags, canonical, Open Graph, Twitter e JSON-LD.
- Catálogo completo e marcação necessária para o carregamento atual.
- Lógica de `assets/js/script.js` sem refatoração comportamental.
- Acessibilidade de teclado, `focus-visible`, contraste e touch targets de pelo menos 44px.
- Valores com `tabular-nums`.
- `prefers-reduced-motion` para transições, carrossel e animações.

As classes utilitárias existentes podem ser removidas ou reorganizadas quando forem apenas apresentação, desde que os hooks comportamentais e semânticos permaneçam.

## Verificação planejada

Depois da implementação:

1. Compilar o CSS local e verificar ausência de erro de build.
2. Validar que `script.js` não foi alterado.
3. Comparar IDs, `data-*`, URLs, âncoras e metatags antes/depois.
4. Executar os testes de integração sem tratar snapshots antigos como bloqueio do redesign.
5. Abrir a home e uma página de produto em desktop e mobile para revisão visual.
6. Testar navegação por teclado, focus-visible, áreas de toque, carrinho, combo e WhatsApp.
7. Regenerar as páginas e atualizar snapshots somente em uma etapa posterior aprovada.

## Abordagens consideradas

1. Bodegón contemporâneo: escolhida. Oferece identidade forte sem comprometer o fluxo de compra.
2. Padaria argentina de balcão: mais acolhedora, porém menos distinta e com risco de excesso de etiquetas.
3. Cardápio editorial: mais autoral no desktop, porém com maior risco de reduzir velocidade de escolha no celular.

## Decisões resolvidas após revisão

- Nesta etapa, `index.html`, `produto-template.html` e `assets/css/input.css` serão atualizados como fontes. As 52 páginas estáticas serão regeneradas somente na etapa posterior aprovada, junto com a atualização intencional dos snapshots.
- O Combo Ovomaltine continuará como slide 1 e promoção dominante da dobra, preservando o preload e a âncora existentes.
- O carrossel manterá rotação automática, ordem, controles, IDs, links e comportamento atuais. A mudança será visual; `assets/js/script.js` não será alterado.
- Google Fonts carregará Fraunces nos pesos 500, 600 e 700; Manrope nos pesos 400, 500, 600 e 700. Os fallbacks locais continuarão funcionais sem a fonte remota.

## Decisões deixadas ao implementador

O implementador escolherá espaçamentos exatos, breakpoints, proporções de imagem, níveis de contraste e detalhes de borda/sombra dentro dos tokens e princípios acima. Qualquer conflito entre estética e preservação funcional será resolvido em favor da funcionalidade, acessibilidade e hooks existentes.
