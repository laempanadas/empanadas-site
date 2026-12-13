const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const handlers = {};
const root = {addEventListener: (name, fn) => { handlers[name] = fn; }};
const document = {
  addEventListener() {},
  getElementById: () => null,
  querySelector: (selector) => selector === 'main' ? root : null
};
let fetched;
const context = vm.createContext({document, console, window: {}, fetch: async url => {
  fetched=url; return {ok:true, json:async()=>({itens:[]})};
}});
vm.runInContext(fs.readFileSync('assets/js/script.js','utf8'),context);
(async () => {
  await vm.runInContext('carregarCardapio()',context);
  assert.equal(fetched, '/assets/js/cardapio.json', 'Nested products must fetch from the origin root');
  vm.runInContext('configurarEventosDelegados()',context);
  assert.equal(typeof handlers.click, 'function', 'Product main needs delegated quantity controls');
  const calls=[];
  const alterarQuantidadeOriginal = context.alterarQuantidade;
  context.alterarQuantidade=(...args)=>calls.push(args);
  for (const action of ['add','remove','add']) handlers.click({target:{closest:()=>({dataset:{id:'emp_carne',action}})}});
  assert.deepEqual(calls,[['emp_carne',1],['emp_carne',-1],['emp_carne',1]]);
  assert.equal(vm.runInContext('IMAGEM_FALLBACK',context), '/assets/js/img/placeholder-produto.svg');
  // Home uses the same delegation, including nested click targets and regenerated controls.
  const catalog = JSON.parse(fs.readFileSync('assets/js/cardapio.json', 'utf8'));
  const categoryHandlers = {}, gridHandlers = {};
  const buttons = ['todos', ...catalog.categorias.map(c => c.id)].map(id => ({
    dataset: {categoriaFiltro: id}, attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; }
  }));
  const cards = catalog.itens.map(item => ({dataset: {categoria: item.categoriaId}, hidden: false}));
  document.getElementById = id => id === 'categorias-container'
    ? {addEventListener: (name, fn) => { categoryHandlers[name] = fn; }}
    : id === 'cardapio-grid' ? {addEventListener: (name, fn) => { gridHandlers[name] = fn; }} : null;
  document.querySelectorAll = selector => selector === '[data-categoria-filtro]' ? buttons : cards;
  vm.runInContext('configurarEventosDelegados()', context);
  for (const selected of [...buttons, buttons[0]]) {
    categoryHandlers.click({target: {closest: () => selected}});
    for (const button of buttons) assert.equal(button.attributes['aria-pressed'], String(button === selected));
    cards.forEach(card => assert.equal(card.hidden,
      selected.dataset.categoriaFiltro !== 'todos' && card.dataset.categoria !== selected.dataset.categoriaFiltro));
  }
  const containers = Object.fromEntries(catalog.itens.map(item => [item.id, {innerHTML: ''}]));
  document.querySelector = selector => containers[selector.match(/data-item-id="([^"]+)"/)?.[1]] || null;
  context.catalog = catalog;
  context.alterarQuantidade = alterarQuantidadeOriginal;
  context.atualizarIndicadores = () => {};
  vm.runInContext('cardapioOriginal = catalog;', context);
  for (const item of catalog.itens.filter(item => ['salgada', 'doce', 'bebida', 'vinho'].includes(item.categoriaId))) {
    const click = action => gridHandlers.click({target: {closest: () => ({dataset: {id: item.id, action}})}});
    click('add');
    assert.equal(vm.runInContext('calcularTotal()', context), item.preco);
    assert.match(containers[item.id].innerHTML, /data-action="remove"/);
    click('add');
    assert.equal(vm.runInContext('calcularTotal()', context), item.preco * 2);
    click('remove'); click('remove');
    assert.equal(vm.runInContext('calcularTotal()', context), 0);
    assert.match(containers[item.id].innerHTML, /Adicionar/);
  }
  console.log('PASS: all category states/visibility, catalog add/remove/totals, regenerated controls and product delegation');

  // Address autocomplete formatting, house-number preservation, and Google Places service mock
  assert.equal(context.extrairNumeroDigitadoEndereco('Rua Marina, 474'), '474');
  assert.equal(context.extrairNumeroDigitadoEndereco('09070-510 125B'), '125B');
  const formatadoComNum = context.formatarSugestaoComNumero(
    { titulo: 'Rua Marina', subtitulo: 'Campestre, Santo André - SP · CEP 09070-510', logradouro: 'Rua Marina', temNumero: false },
    '474'
  );
  assert.equal(formatadoComNum.valor, 'Rua Marina, 474 - Campestre, Santo André - SP');
  assert.equal(formatadoComNum.faltaNumero, false);

  const formatadoSemNum = context.formatarSugestaoComNumero(
    { titulo: 'Rua Marina', subtitulo: 'Campestre, Santo André - SP', logradouro: 'Rua Marina', temNumero: false },
    ''
  );
  assert.equal(formatadoSemNum.faltaNumero, true);
  assert.equal(formatadoSemNum.cursorPos, 'Rua Marina, '.length);

  context.google = {
    maps: {
      places: {
        AutocompleteService: class {
          getPlacePredictions(opts, cb) {
            cb([{
              description: 'Rua Marina, 474 - Campestre, Santo André - SP, Brasil',
              structured_formatting: { main_text: 'Rua Marina, 474', secondary_text: 'Campestre, Santo André - SP, Brasil' }
            }], 'OK');
          }
        }
      }
    }
  };
  const gPreds = await context.consultarGooglePlacesSugestoes('Rua Marina 474');
  assert.equal(gPreds.length, 1);
  assert.equal(gPreds[0].completo, 'Rua Marina, 474 - Campestre, Santo André - SP');
  console.log('PASS: address autocomplete Google Places predictions and house-number formatting');
})().catch(e=>{console.error(e);process.exitCode=1;});
