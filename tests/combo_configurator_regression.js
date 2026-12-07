const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({
  console,
  document: { addEventListener() {}, getElementById: () => null, querySelector: () => null, body: { classList: { toggle() {} } } },
  window: {},
  fetch: async () => ({ ok: true, json: async () => ({ itens: [] }) })
});
vm.runInContext(fs.readFileSync('assets/js/script.js', 'utf8'), context);

const combos = [
  ['combo_coca', 4],
  ['combo_quatro', 4],
  ['combo_quatro_ovomaltine', 4],
  ['combo_quatro_cheesecake', 4],
  ['combo_familia', 8]
];
const sabores = ['emp_carne', 'emp_carne', 'emp_queijo_cebola', 'empcalabresa', 'emp_romeu', 'empchocolate'];
vm.runInContext(`cardapioOriginal = {
  itens: ` + JSON.stringify([
    ...sabores.map(id => ({ id, nome: id, categoriaId: id === 'emp_romeu' || id === 'empchocolate' ? 'doce' : 'salgada' })),
    { id: 'beb_coca_600', categoriaId: 'bebida' },
    { id: 'vin_cavic', categoriaId: 'vinho' },
    { id: 'combo_quatro_ovomaltine', nome: 'Combo 4 Empanadas + Tortinha de Ovomaltine', categoriaId: 'combo', preco: 69 }
  ]) + `
};`, context);
/* The assignment above populates the script's lexical cardapioOriginal. */

for (const [id, quantidade] of combos) {
  assert.equal(context.obterQuantidadeSaboresCombo(id), quantidade, `${id} must expose its flavor count`);
}
assert.equal(
  JSON.stringify(context.obterSaboresPermitidosCombo()),
  JSON.stringify(['emp_carne', 'emp_queijo_cebola', 'empcalabresa', 'emp_romeu', 'empchocolate']),
  'only empanadas may be selected as combo flavors'
);
assert.equal(context.validarSaboresCombo('combo_quatro_ovomaltine', sabores.slice(0, 4)), true);
assert.equal(context.validarSaboresCombo('combo_quatro_ovomaltine', sabores.slice(0, 3)), false, 'incomplete choices must be rejected');
assert.equal(context.validarSaboresCombo('combo_familia', sabores), false, 'family combo needs eight choices');
assert.equal(context.validarSaboresCombo('combo_quatro', ['beb_coca_600', 'emp_carne', 'emp_queijo_cebola', 'empcalabresa']), false, 'drinks cannot be combo flavors');
assert.equal(context.validarSaboresCombo('combo_quatro', ['emp_carne', 'emp_carne', 'emp_carne', 'emp_carne']), true, 'repeated flavors must be allowed');
vm.runInContext('adicionarComboConfigurado("combo_quatro_ovomaltine", ["emp_carne", "emp_carne", "emp_queijo_cebola", "empcalabresa"]);', context);
vm.runInContext('adicionarComboConfigurado("combo_quatro_ovomaltine", ["empcalabresa", "emp_carne", "emp_queijo_cebola", "emp_carne"]);', context);
assert.equal(vm.runInContext('totalItens()', context), 2, 'same flavor set in another order merges as quantity');
assert.equal(vm.runInContext('calcularTotal()', context), 138, 'two configured combos keep the catalog price');
assert.equal(context.escaparHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;', 'catalog text must be safe for HTML rendering');
assert.equal(vm.runInContext('alterarQuantidadeCombo(0, -1); totalItens()', context), 1, 'combo quantity can be decremented');
assert.equal(vm.runInContext('alterarQuantidadeCombo(0, -1); totalItens()', context), 0, 'last configured combo can be removed');
assert.equal(vm.runInContext('calcularTotal()', context), 0, 'removing the combo clears its total');
assert.equal(
  vm.runInContext('formatarSaboresCombo(["emp_carne", "emp_carne", "emp_queijo_cebola", "empcalabresa"])', context),
  '2x emp_carne, 1x emp_queijo_cebola, 1x empcalabresa',
  'the summary groups repeated flavor ids'
);
console.log('PASS: combo flavor rules, fixed quantities and repeated flavors');
