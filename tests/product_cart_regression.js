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
  context.alterarQuantidade=(...args)=>calls.push(args);
  for (const action of ['add','remove','add']) handlers.click({target:{closest:()=>({dataset:{id:'emp_carne',action}})}});
  assert.deepEqual(calls,[['emp_carne',1],['emp_carne',-1],['emp_carne',1]]);
  assert.equal(vm.runInContext('IMAGEM_FALLBACK',context), '/assets/js/img/placeholder-produto.svg');
  console.log('PASS: root-relative menu, fallback and delegated product add/remove');
})().catch(e=>{console.error(e);process.exitCode=1;});
