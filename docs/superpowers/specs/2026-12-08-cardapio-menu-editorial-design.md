# Cardápio editorial e vitrine de empanadas — Design

## Intenção
Corrigir a experiência publicada removendo a promoção duplicada e transformar o cardápio na principal superfície de decisão e pedido da La Empanadas. A página deve parecer um menu de comida moderno, não uma landing page formada por cards genéricos.

## Diagnóstico confirmado
- A home publicada mostra o painel estático do Combo Ovomaltine criado na última iteração e, imediatamente abaixo, o carrossel original com a mesma oferta.
- O painel estático será removido da origem (`index.html`), do JavaScript (`atualizarOfertaHome`) e do CSS (`.home-offer`).
- O cardápio atual usa imagens em caixas quadradas para bebidas; latas e garrafas ficam visualmente desproporcionais.
- O rodapé exibe texto genérico `@laempanadas39`; o Instagram real é `https://www.instagram.com/laempanadassaltenhas/` e o TikTok informado é `https://www.tiktok.com/@laempanadas39?_r=1&_t=ZS-9C1GuJvXfwf`.

## Direção visual aprovada
- Manter o carrossel existente como a única área promocional.
- Fazer o cardápio ocupar o protagonismo depois do carrossel.
- Usar composição de menu: categorias visíveis, seções claras e cards com leitura rápida.
- Reduzir sombras, bordas e ornamentos repetidos; manter a paleta terracota e a Poppins já usadas pela marca.
- Imagens de empanadas podem preencher mais o quadro; bebidas usam enquadramento contido, fundo limpo e `object-contain` para respeitar o formato real.
- Não inventar badges, avaliações, descontos, taxas ou disponibilidade.

## Estrutura
1. Cabeçalho existente com marca, status, horários e carrinho.
2. Carrossel original único.
3. Navegação horizontal de categorias, com estado ativo acessível.
4. Cardápio dividido por categorias, com combos em sua seção sem outro banner.
5. Barra inferior de pedido preservada.
6. Rodapé com Instagram e TikTok somente como ícones, com `aria-label`.

## Regras de produto
- Preços, IDs, SKUs, nomes, descrições, imagens, horários, SEO, URLs, JSON-LD, tracking, carrinho, configurador e WhatsApp permanecem iguais.
- O botão de combo continua abrindo o configurador e não adiciona item incompleto.
- Nenhum pedido real será enviado durante a validação.

## Imagens
- Ajustar classes de apresentação no template dos cards conforme a categoria.
- Bebidas: limitar caixa de imagem e usar `object-contain` com espaço interno; não deformar lata/garrafa.
- Empanadas/combos: preservar `object-cover` e melhorar a hierarquia visual sem substituir arquivos do catálogo.
- Verificar desktop e 390px/375px/320px.

## Critérios de aceite
- Existe zero ocorrência do painel `home-offer` na home gerada.
- Existe apenas um `carousel-track` na home.
- O cardápio continua exibindo todos os itens, preços, IDs e categorias.
- Bebidas não ficam esticadas nem cortadas de forma estranha.
- Footer contém dois links acessíveis, Instagram e TikTok, sem texto de usuário visível.
- Configurador, carrinho, filtros, checkout, SEO e redirects continuam passando os testes existentes.
