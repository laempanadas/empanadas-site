const NUMERO_WHATSAPP = "551126690644";
const IMAGEM_FALLBACK = "/assets/js/img/placeholder-produto.svg";

// Horário de funcionamento por dia da semana (0 = domingo), em horas de Brasília
const HORARIOS_FUNCIONAMENTO = {
  0: [18, 23],
  1: [18, 22],
  2: [18, 22],
  3: [18, 22],
  4: [18, 22],
  5: [18, 23],
  6: [18, 23]
};

let cardapioOriginal = { categorias: [], itens: [] };
let carrinhoState = {};
let carrinhoCombos = [];
let categoriaAtiva = "todos";
let comboConfiguracaoAtiva = null;

const QUANTIDADES_COMBO = Object.freeze({
  combo_coca: 4,
  combo_quatro: 4,
  combo_quatro_ovomaltine: 4,
  combo_quatro_cheesecake: 4,
  combo_familia: 8
});

document.addEventListener("DOMContentLoaded", async () => {
  configurarEventosDelegados();
  configurarFallbackImagens();
  atualizarStatusFuncionamento();
  setInterval(atualizarStatusFuncionamento, 60000);
  preencherAnoAtual();
  habilitarArrastarComMouse("categorias-container");
  iniciarAutoplayCarrossel();

  await carregarCardapio();
  atualizarRotulosCombos();

  if (window.lucide) {
    window.lucide.createIcons();
  }
});

function obterQuantidadeSaboresCombo(comboId) {
  return QUANTIDADES_COMBO[comboId] || 0;
}

function escaparHtml(valor) {
  return String(valor).replace(/[&<>"']/g, (caractere) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caractere]);
}

function obterSaboresPermitidosCombo() {
  return [...new Set(cardapioOriginal.itens
    .filter((item) => item.categoriaId === "salgada" || item.categoriaId === "doce")
    .map((item) => item.id))];
}

function validarSaboresCombo(comboId, sabores) {
  const quantidade = obterQuantidadeSaboresCombo(comboId);
  const permitidos = new Set(obterSaboresPermitidosCombo());

  return quantidade > 0
    && Array.isArray(sabores)
    && sabores.length === quantidade
    && sabores.every((sabor) => permitidos.has(sabor));
}

function atualizarRotulosCombos() {
  document.querySelectorAll?.('[data-action="add"][data-id]').forEach((botao) => {
    if (obterQuantidadeSaboresCombo(botao.dataset.id) > 0) {
      botao.textContent = "Escolher sabores";
    }
  });
}

function abrirConfiguradorCombo(comboId) {
  const modal = document.getElementById("modal_configurador_combo");
  const lista = document.getElementById("combo-sabores-lista");
  const titulo = document.getElementById("combo-config-titulo");
  const quantidade = obterQuantidadeSaboresCombo(comboId);
  const combo = cardapioOriginal.itens.find((item) => item.id === comboId);

  if (!modal || !lista || !titulo || !combo || !quantidade) return;

  comboConfiguracaoAtiva = comboId;
  titulo.textContent = combo.nome;
  lista.innerHTML = Array.from({ length: quantidade }, (_, index) => `
    <label class="block">
      <span class="block text-xs font-semibold text-stone-700 mb-1">Empanada ${index + 1}</span>
      <select data-combo-sabor class="select select-bordered w-full bg-white border-orange-200 focus:border-terracotta-500 focus:outline-none" required>
        <option value="">Escolha um sabor</option>
        ${obterSaboresPermitidosCombo().map((id) => {
          const item = cardapioOriginal.itens.find((produto) => produto.id === id);
          return `<option value="${escaparHtml(id)}">${escaparHtml(item.nome)}</option>`;
        }).join("")}
      </select>
    </label>
  `).join("");

  atualizarResumoCombo();
  if (!modal.open) modal.showModal();
}

function atualizarResumoCombo() {
  const form = document.getElementById("combo-config-form");
  const contador = document.getElementById("combo-config-contador");
  const submit = form?.querySelector('button[type="submit"]');
  const escolhas = form ? [...form.querySelectorAll("[data-combo-sabor]")].map((select) => select.value).filter(Boolean) : [];
  const total = form?.querySelectorAll("[data-combo-sabor]").length || 0;

  if (contador) contador.textContent = `${escolhas.length} de ${total} escolhidas`;
  if (submit) submit.disabled = escolhas.length !== total || total === 0;
}

function adicionarComboConfigurado(comboId, sabores) {
  if (!validarSaboresCombo(comboId, sabores)) return;

  const chaveSabores = sabores.slice().sort().join("|");
  const existente = carrinhoCombos.find((combo) => combo.id === comboId && combo.sabores.slice().sort().join("|") === chaveSabores);
  if (existente) {
    existente.quantidade += 1;
  } else {
    carrinhoCombos.push({ id: comboId, sabores: [...sabores], quantidade: 1 });
  }

  atualizarIndicadores();
}

function alterarQuantidadeCombo(indice, delta) {
  const combo = carrinhoCombos[indice];
  if (!combo) return;

  combo.quantidade += delta;
  if (combo.quantidade <= 0) carrinhoCombos.splice(indice, 1);

  atualizarIndicadores();
  if (document.getElementById("modal_carrinho")?.open) abrirCarrinho();
}

async function carregarCardapio() {
  try {
    const response = await fetch("/assets/js/cardapio.json");

    if (!response.ok) {
      throw new Error(`Falha ao carregar cardápio: ${response.status}`);
    }

    cardapioOriginal = await response.json();
    atualizarOfertaHome();
  } catch (error) {
    console.error("Erro de carregamento do cardápio:", error);

    if (window.Swal) {
      window.Swal.fire({
        icon: "error",
        title: "Ops!",
        text: "Não foi possível conectar o carrinho ao cardápio. Recarregue a página ou fale conosco pelo WhatsApp.",
        confirmButtonColor: "#d95d39"
      });
    }
  }
}

// A vitrine reaproveita o catálogo já carregado, sem uma segunda fonte de preço.
function atualizarOfertaHome() {
  const oferta = document.getElementById("home-offer");
  if (!oferta) return;
  const item = cardapioOriginal.itens.find((produto) => produto.id === oferta.dataset.produtoId);
  if (!item) return;
  oferta.querySelector("[data-oferta-nome]").textContent = item.nome;
  oferta.querySelector("[data-oferta-descricao]").textContent = item.descricao;
  oferta.querySelector("[data-oferta-imagem]").src = item.imagem;
  oferta.querySelector("[data-oferta-imagem]").alt = item.nome;
  oferta.querySelector("[data-oferta-preco]").textContent = item.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function configurarEventosDelegados() {
  const categorias = document.getElementById("categorias-container");

  if (categorias) {
    categorias.addEventListener("click", (event) => {
      const botao = event.target.closest("[data-categoria-filtro]");

      if (!botao) return;

      categoriaAtiva = botao.dataset.categoriaFiltro;
      atualizarEstiloBotoesCategoria();
      filtrarCardapio();
    });
  }

  const cardapioGrid = document.getElementById("cardapio-grid") || document.querySelector("main");

  if (cardapioGrid) {
    cardapioGrid.addEventListener("click", (event) => {
      const botao = event.target.closest("[data-action][data-id]");

      if (!botao) return;

      const id = botao.dataset.id;

      if (botao.dataset.action === "add" && obterQuantidadeSaboresCombo(id) > 0) {
        abrirConfiguradorCombo(id);
        return;
      }

      const delta = botao.dataset.action === "add" ? 1 : -1;

      alterarQuantidade(id, delta);
    });
  }

  const btnAbrirCarrinho = document.getElementById("btn-abrir-carrinho");
  if (btnAbrirCarrinho) {
    btnAbrirCarrinho.addEventListener("click", abrirCarrinho);
  }

  const btnBottomBar = document.getElementById("btn-bottombar-carrinho");
  if (btnBottomBar) {
    btnBottomBar.addEventListener("click", abrirCarrinho);
  }

  const btnFecharCarrinho = document.getElementById("btn-fechar-carrinho");
  if (btnFecharCarrinho) {
    btnFecharCarrinho.addEventListener("click", fecharCarrinho);
  }

  const formCheckout = document.getElementById("checkout-form");

  if (formCheckout) {
    formCheckout.addEventListener("submit", (event) => {
      event.preventDefault();

      const nome = document.getElementById("nome-cliente").value.trim();
      const endereco = document.getElementById("endereco-cliente").value.trim();
      const pagamento = document.getElementById("pagamento-cliente").value;

      enviarPedidoParaWhatsApp(nome, endereco, pagamento);
    });
  }

  const formCombo = document.getElementById("combo-config-form");
  if (formCombo) {
    formCombo.addEventListener("change", atualizarResumoCombo);
    formCombo.addEventListener("submit", (event) => {
      event.preventDefault();
      const sabores = [...formCombo.querySelectorAll("[data-combo-sabor]")].map((select) => select.value);

      if (!comboConfiguracaoAtiva || !validarSaboresCombo(comboConfiguracaoAtiva, sabores)) return;

      adicionarComboConfigurado(comboConfiguracaoAtiva, sabores);
      document.getElementById("modal_configurador_combo")?.close();
      comboConfiguracaoAtiva = null;
    });
  }

  const listaCarrinho = document.getElementById("carrinho-itens-lista");
  if (listaCarrinho) {
    listaCarrinho.addEventListener("click", (event) => {
      const botao = event.target.closest("[data-combo-action][data-combo-index]");
      if (!botao) return;
      alterarQuantidadeCombo(Number(botao.dataset.comboIndex), botao.dataset.comboAction === "add" ? 1 : -1);
    });
  }

  const btnCancelarCombo = document.getElementById("btn-cancelar-combo");
  if (btnCancelarCombo) {
    btnCancelarCombo.addEventListener("click", () => {
      document.getElementById("modal_configurador_combo")?.close();
      comboConfiguracaoAtiva = null;
    });
  }
}

function configurarFallbackImagens() {
  const aplicarFallback = (img) => {
    if (img.dataset.fallbackAplicado) return;
    img.dataset.fallbackAplicado = "true";
    img.src = IMAGEM_FALLBACK;
  };

  // Captura erros de imagens que falharem depois que o script carregou
  document.addEventListener("error", (event) => {
    const img = event.target;
    if (img instanceof HTMLImageElement && img.closest("#cardapio-grid")) {
      aplicarFallback(img);
    }
  }, true);

  // Imagens que já falharam antes do script rodar
  document.querySelectorAll("#cardapio-grid img").forEach((img) => {
    if (img.complete && img.naturalWidth === 0) {
      aplicarFallback(img);
    }
  });
}

function estaAberto(data = new Date()) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23"
  }).formatToParts(data);

  const valor = (tipo) => partes.find((parte) => parte.type === tipo).value;
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(valor("weekday"));
  const horaDecimal = Number(valor("hour")) + Number(valor("minute")) / 60;
  const [abre, fecha] = HORARIOS_FUNCIONAMENTO[dia];

  return horaDecimal >= abre && horaDecimal < fecha;
}

function atualizarStatusFuncionamento() {
  const aberto = estaAberto();

  document.querySelectorAll("[data-status-funcionamento]").forEach((tag) => {
    tag.classList.toggle("bg-emerald-100", aberto);
    tag.classList.toggle("text-emerald-800", aberto);
    tag.classList.toggle("border-emerald-300", aberto);
    tag.classList.toggle("bg-gray-100", !aberto);
    tag.classList.toggle("text-gray-700", !aberto);
    tag.classList.toggle("border-gray-300", !aberto);

    const dot = tag.querySelector("[data-status-dot]");
    if (dot) {
      dot.classList.toggle("bg-emerald-600", aberto);
      dot.classList.toggle("animate-pulse", aberto);
      dot.classList.toggle("bg-gray-400", !aberto);
    }

    const texto = tag.querySelector("[data-status-texto]");
    if (texto) {
      texto.textContent = aberto ? "Aberto agora" : "Fechado";
    }
  });
}

function preencherAnoAtual() {
  document.querySelectorAll("[data-ano-atual]").forEach((elemento) => {
    elemento.textContent = new Date().getFullYear();
  });
}

function atualizarEstiloBotoesCategoria() {
  document.querySelectorAll("[data-categoria-filtro]").forEach((botao) => {
    const ativo = botao.dataset.categoriaFiltro === categoriaAtiva;

    botao.setAttribute("aria-pressed", ativo ? "true" : "false");
    botao.className = `btn btn-sm rounded-full px-5 border-none shrink-0 ${
      ativo
        ? "bg-terracotta-500 text-white shadow-sm"
        : "bg-gray-100 text-gray-700"
    }`;
  });
}

function filtrarCardapio() {
  document.querySelectorAll("#cardapio-grid > [data-categoria]").forEach((card) => {
    const categoria = card.dataset.categoria;
    const visivel = categoriaAtiva === "todos" || categoria === categoriaAtiva;

    card.hidden = !visivel;
  });
}

function alterarQuantidade(id, delta) {
  const item = cardapioOriginal.itens.find((produto) => produto.id === id);

  if (!item) {
    console.error("SKU não encontrado no cardapio.json:", id);
    return;
  }

  const quantidadeAtual = carrinhoState[id] || 0;
  const novaQuantidade = quantidadeAtual + delta;

  if (novaQuantidade <= 0) {
    delete carrinhoState[id];
  } else {
    carrinhoState[id] = novaQuantidade;
  }

  if (delta > 0) {
    if (typeof window.fbq === "function") {
      window.fbq("track", "AddToCart", {
        content_ids: [item.id],
        content_type: "product",
        value: item.preco,
        currency: "BRL"
      });
    }

    if (quantidadeAtual === 0 && window.Swal) {
      window.Swal.mixin({
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: false
      }).fire({
        icon: "success",
        title: `${item.nome} adicionado!`
      });
    }
  }

  atualizarIndicadores();
  atualizarControleItemIndividual(id);

  if (document.getElementById("modal_carrinho")?.open) {
    abrirCarrinho();
  }
}

// Otimização: Atualiza somente o item clicado em vez da lista inteira
function atualizarControleItemIndividual(id) {
  const container = document.querySelector(`[data-item-id="${id}"]`);
  if (!container) return;

  const quantidade = carrinhoState[id] || 0;

  if (quantidade > 0) {
    container.innerHTML = `
      <button
        type="button"
        data-action="remove"
        data-id="${id}"
        class="btn btn-circle w-10 h-10 min-h-10 bg-gray-100 text-gray-800 border-none hover:bg-gray-200 inline-flex items-center justify-center transition-all duration-200 active:scale-95"
        aria-label="Remover uma unidade"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      </button>

      <span class="font-semibold text-sm w-4 text-center" aria-label="${quantidade} itens">
        ${quantidade}
      </span>

      <button
        type="button"
        data-action="add"
        data-id="${id}"
        class="btn btn-circle w-10 h-10 min-h-10 bg-terracotta-500 text-white border-none hover:bg-terracotta-600 inline-flex items-center justify-center transition-all duration-200 active:scale-95"
        aria-label="Adicionar uma unidade"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      </button>
    `;
  } else {
    container.innerHTML = `
      <button
        type="button"
        data-action="add"
        data-id="${id}"
        class="btn btn-sm h-10 min-h-10 rounded-full bg-terracotta-500 hover:bg-terracotta-600 text-white border-none px-5 shadow-sm transition-all duration-200 active:scale-95"
      >
        Adicionar
      </button>
    `;
  }
}

function calcularTotal() {
  const totalItensAvulsos = Object.entries(carrinhoState).reduce((total, [id, quantidade]) => {
    const item = cardapioOriginal.itens.find((produto) => produto.id === id);
    return total + (item ? item.preco * quantidade : 0);
  }, 0);
  const totalCombos = carrinhoCombos.reduce((total, combo) => {
    const item = cardapioOriginal.itens.find((produto) => produto.id === combo.id);
    return total + (item ? item.preco * combo.quantidade : 0);
  }, 0);

  return totalItensAvulsos + totalCombos;
}

function totalItens() {
  const itensAvulsos = Object.values(carrinhoState).reduce((total, quantidade) => total + quantidade, 0);
  const itensCombos = carrinhoCombos.reduce((total, combo) => total + combo.quantidade, 0);
  return itensAvulsos + itensCombos;
}

function formatarPreco(valor) {
  return `R$ ${valor.toFixed(2)}`;
}

function formatarSaboresCombo(sabores) {
  const contagem = new Map();
  sabores.forEach((id) => contagem.set(id, (contagem.get(id) || 0) + 1));

  return [...contagem.entries()].map(([id, quantidade]) => {
    const item = cardapioOriginal.itens.find((produto) => produto.id === id);
    return `${quantidade}x ${item?.nome || id}`;
  }).join(", ");
}

function atualizarIndicadores() {
  const quantidadeTotal = totalItens();
  const total = calcularTotal();

  const badge = document.getElementById("badge-cart");
  if (badge) {
    badge.textContent = quantidadeTotal;
    if (quantidadeTotal > 0) {
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  const bottomBar = document.getElementById("bottom-bar");
  const totalBottomBar = document.getElementById("bottom-bar-total");

  if (bottomBar && totalBottomBar) {
    totalBottomBar.textContent = formatarPreco(total);
    if (quantidadeTotal > 0) {
      bottomBar.classList.remove("translate-y-full");
    } else {
      bottomBar.classList.add("translate-y-full");
    }
  }

  // Evita que a barra fixa cubra o rodapé quando há itens no carrinho
  document.body.classList.toggle("pb-24", quantidadeTotal > 0);
}

function abrirCarrinho() {
  const modal = document.getElementById("modal_carrinho");
  const lista = document.getElementById("carrinho-itens-lista");
  const totalModal = document.getElementById("modal-total");

  if (!modal || !lista || !totalModal) return;

  lista.innerHTML = "";

  if (totalItens() === 0) {
    lista.innerHTML = `
      <div class="text-center py-8 text-gray-400">
        <i data-lucide="frown" class="w-12 h-12 mx-auto mb-2 opacity-50 inline-block"></i>
        <p>Seu carrinho está vazio.</p>
      </div>
    `;

    totalModal.textContent = "R$ 0,00";

    if (window.lucide) {
      window.lucide.createIcons();
    }

    if (!modal.open) {
      modal.showModal();
    }

    return;
  }

  Object.entries(carrinhoState).forEach(([id, quantidade]) => {
    const item = cardapioOriginal.itens.find((produto) => produto.id === id);
    if (!item) return;

    const linha = document.createElement("div");
    linha.className = "flex justify-between items-center bg-gray-50 p-3 rounded-xl";
    linha.innerHTML = `
      <div class="flex-1 min-w-0 pr-2">
        <h3 class="font-bold text-sm text-gray-900 truncate">${escaparHtml(item.nome)}</h3>
        <span class="text-xs text-gray-500">${formatarPreco(item.preco)} un.</span>
      </div>
      <div class="flex items-center gap-3">
        <span class="text-sm font-semibold text-gray-800">x${quantidade}</span>
        <span class="font-bold text-sm text-gray-950 min-w-[60px] text-right">${formatarPreco(item.preco * quantidade)}</span>
      </div>
    `;

    lista.appendChild(linha);
  });

  carrinhoCombos.forEach((combo, indice) => {
    const item = cardapioOriginal.itens.find((produto) => produto.id === combo.id);
    if (!item) return;

    const linha = document.createElement("div");
    linha.className = "flex justify-between items-start gap-3 bg-orange-50 p-3 rounded-xl border border-orange-100";
    linha.innerHTML = `
      <div class="flex-1 min-w-0">
        <h3 class="font-bold text-sm text-gray-900">${escaparHtml(item.nome)}</h3>
        <span class="block text-xs text-gray-600 mt-1 leading-relaxed">${escaparHtml(formatarSaboresCombo(combo.sabores))}</span>
      </div>
      <div class="text-right shrink-0">
        <div class="flex items-center justify-end gap-2">
          <button type="button" data-combo-action="remove" data-combo-index="${indice}" class="btn btn-circle btn-xs bg-white border-orange-200 text-stone-700" aria-label="Remover um combo">−</button>
          <span class="text-sm font-semibold text-gray-800">x${combo.quantidade}</span>
          <button type="button" data-combo-action="add" data-combo-index="${indice}" class="btn btn-circle btn-xs bg-terracotta-500 border-none text-white" aria-label="Adicionar outro combo igual">+</button>
        </div>
        <span class="block font-bold text-sm text-gray-950 mt-1">${formatarPreco(item.preco * combo.quantidade)}</span>
      </div>
    `;
    lista.appendChild(linha);
  });

  totalModal.textContent = formatarPreco(calcularTotal());

  if (window.lucide) {
    window.lucide.createIcons();
  }

  if (!modal.open) {
    modal.showModal();
  }
}

function fecharCarrinho() {
  const modal = document.getElementById("modal_carrinho");
  if (modal?.open) {
    modal.close();
  }
}

function enviarPedidoParaWhatsApp(nome, endereco, pagamento) {
  if (totalItens() === 0) return;

  const totalPedido = calcularTotal();
  const idsItens = [...Object.keys(carrinhoState), ...carrinhoCombos.map((combo) => combo.id)];

  if (typeof window.fbq === "function") {
    window.fbq("track", "Purchase", {
      content_ids: idsItens,
      content_type: "product",
      value: totalPedido,
      currency: "BRL"
    });
  }

  let itensTexto = "";

  Object.entries(carrinhoState).forEach(([id, quantidade]) => {
    const item = cardapioOriginal.itens.find((produto) => produto.id === id);
    if (item) {
      itensTexto += `- ${quantidade}x ${item.nome} [${id}]\n`;
    }
  });

  carrinhoCombos.forEach((combo) => {
    const item = cardapioOriginal.itens.find((produto) => produto.id === combo.id);
    if (item) {
      itensTexto += `- ${combo.quantidade}x ${item.nome} [${combo.id}]\n  Sabores: ${formatarSaboresCombo(combo.sabores)}\n`;
    }
  });

  const mensagem =
    `*LA EMPANADAS - NOVO PEDIDO* 🥟\n\n` +
    `*Cliente:* ${nome}\n` +
    `*Entregar em:* ${endereco}\n` +
    `*Pagamento:* ${pagamento}\n\n` +
    `*Itens do Pedido:*\n${itensTexto}\n` +
    `*Total Estimado:* ${formatarPreco(totalPedido)}\n\n` +
    `_Por favor, confirme meu pedido para iniciarmos o preparo!_ ✨`;

  const linkWhatsApp =
    `https://api.whatsapp.com/send?phone=${NUMERO_WHATSAPP}&text=${encodeURIComponent(mensagem)}`;

  const novaAba = window.open(linkWhatsApp, "_blank", "noopener,noreferrer");

  if (novaAba) {
    novaAba.opener = null;
  }
}

function habilitarArrastarComMouse(idContainer) {
  const container = document.getElementById(idContainer);
  if (!container) return;

  let arrastando = false;
  let posicaoInicialX = 0;
  let scrollInicial = 0;

  container.addEventListener("mousedown", (event) => {
    arrastando = true;
    container.classList.add("cursor-grabbing");
    posicaoInicialX = event.pageX - container.offsetLeft;
    scrollInicial = container.scrollLeft;
  });

  container.addEventListener("mouseleave", () => {
    arrastando = false;
    container.classList.remove("cursor-grabbing");
  });

  container.addEventListener("mouseup", () => {
    arrastando = false;
    container.classList.remove("cursor-grabbing");
  });

  container.addEventListener("mousemove", (event) => {
    if (!arrastando) return;
    event.preventDefault();
    const posicaoAtualX = event.pageX - container.offsetLeft;
    const distancia = (posicaoAtualX - posicaoInicialX) * 1.2;
    container.scrollLeft = scrollInicial - distancia;
  });
}

function iniciarAutoplayCarrossel() {
  const track = document.getElementById("carousel-track");
  if (!track) return;

  let slideAtivo = 1;
  const totalSlides = 2;

  setInterval(() => {
    // Pausa o carrossel se a aba do navegador estiver oculta
    if (document.hidden) return;

    slideAtivo = slideAtivo === totalSlides ? 1 : slideAtivo + 1;
    const slide = document.getElementById(`slide${slideAtivo}`);

    if (slide) {
      track.scrollTo({
        left: slide.offsetLeft,
        behavior: "smooth"
      });
    }
  }, 5000);
}

async function inicializarAutocomplete() {
  const autocompleteElement = document.getElementById("endereco-cliente");

  if (autocompleteElement) {
    // Importa a nova biblioteca de mapas
    const { PlaceAutocompleteElement } = await google.maps.importLibrary("places");

    // Escuta quando o usuário escolhe um endereço sugerido
    autocompleteElement.addEventListener("gmp-placeselect", async (event) => {
      const place = event.place;
      
      // Busca os detalhes e formata o endereço
      await place.fetchFields({ fields: ["formattedAddress"] });

      // Atualiza o valor para salvar no seu formulário
      autocompleteElement.value = place.formattedAddress;
    });
  }
}
