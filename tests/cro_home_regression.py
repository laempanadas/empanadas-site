"""Home CRO invariants and first-viewport contract; no third-party dependencies."""
import json
import re
import subprocess
import unittest
from pathlib import Path
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]
BASE = 'f141167'

class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.feed(html)
    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

class HomeCRO(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (ROOT / 'index.html').read_text()
        cls.before = subprocess.check_output(['git', 'show', f'{BASE}:index.html'], cwd=ROOT, text=True)

    def test_baseline_public_contract(self):
        tags = Page(self.html).tags
        old_ids = {a['id'] for _, a in Page(self.before).tags if 'id' in a}
        self.assertTrue(old_ids.issubset({a.get('id') for _, a in tags}))
        for id_ in ('sobre', 'carousel-track', 'cardapio', 'cardapio-grid', 'bottom-bar', 'btn-bottombar-carrinho', 'modal_carrinho'):
            self.assertEqual(sum(a.get('id') == id_ for _, a in tags), 1, id_)
        self.assertEqual(self.html.split('</head>')[0], self.before.split('</head>')[0])
        for url in ('politica.html', 'termos.html', 'exclusao.html'):
            self.assertIn(f'href="{url}"', self.html)
        for text in ('Segunda a quinta: 18h às 22h', 'Sexta, sábado e domingo: 18h às 23h'):
            self.assertIn(text, self.html)
        old_whatsapp = {a['href'] for _, a in Page(self.before).tags if 'whatsapp.com' in a.get('href', '')}
        self.assertTrue(old_whatsapp.issubset({a.get('href') for _, a in tags}))
        original = subprocess.check_output(['git', 'show', f'{BASE}:assets/js/cardapio.json'], cwd=ROOT)
        self.assertEqual(original, (ROOT / 'assets/js/cardapio.json').read_bytes())

    def test_category_and_card_contract(self):
        catalog = json.loads((ROOT / 'assets/js/cardapio.json').read_text())
        tags = Page(self.html).tags
        filters = [a for tag, a in tags if 'data-categoria-filtro' in a]
        self.assertCountEqual([a['data-categoria-filtro'] for a in filters],
                              ['todos'] + [c['id'] for c in catalog['categorias']])
        for button in filters:
            self.assertEqual(button['aria-pressed'], 'true' if button['data-categoria-filtro'] == 'todos' else 'false')
        nav = next(a for tag, a in tags if a.get('id') == 'categorias-container')
        self.assertEqual(nav['aria-label'], 'Categorias do cardápio')
        self.assertIn('overflow-x-auto', nav['class'])
        sections = {'salgada': 'cardapio-empanadas-salgadas', 'doce': 'cardapio-empanadas-doces',
                    'combo': 'cardapio-combos', 'bebida': 'cardapio-bebidas', 'vinho': 'cardapio-vinhos'}
        for category, section in sections.items():
            self.assertEqual(sum(a.get('id') == section and a.get('data-categoria') == category for _, a in tags), 1)
        cards = re.findall(r'<article\b[^>]*data-categoria="[^"]+".*?</article>', self.html, re.S)
        products = {p['id']: p for p in catalog['itens']}
        seen = []
        for card in cards:
            card_tags = Page(card).tags
            buttons = [a for tag, a in card_tags if tag == 'button' and a.get('data-action') == 'add']
            self.assertEqual(len(buttons), 1)
            sku = buttons[0]['data-id']
            seen.append(sku)
            self.assertEqual(card_tags[0][1]['data-categoria'], products[sku]['categoriaId'])
            self.assertIn(f'R$ {products[sku]["preco"]:.2f}', card)
            figure = next(a for tag, a in card_tags if tag == 'figure')
            self.assertIn('w-24', figure['class'].split(), 'Mobile images must leave room for combo controls at 320px')
            price_row = next(a for tag, a in card_tags if 'mt-auto' in a.get('class', '').split())
            self.assertIn('flex-wrap', price_row['class'].split(), 'Price and add controls must wrap on narrow cards')
            self.assertRegex(card, r'<h3\b[^>]*>[^<]+</h3>')
            self.assertRegex(card, r'<p\b[^>]*>[^<]+</p>')
        self.assertCountEqual(seen, products)

    def test_combos_lead_menu_without_hiding_other_categories(self):
        categories = [a['data-categoria'] for tag, a in Page(self.html).tags if tag == 'article' and 'data-categoria' in a]
        combo_count = categories.count('combo')
        self.assertGreater(combo_count, 0)
        self.assertEqual(categories[:combo_count], ['combo'] * combo_count,
                         'Combos should be discoverable first, in DOM and visual order')

    def test_first_block_has_clear_ordering_action(self):
        hero = re.search(r'<section id="sobre".*?</section>', self.html, re.S).group()
        self.assertIn('Empanadas argentinas assadas', hero)
        self.assertIn('WhatsApp', hero)
        self.assertIn('Santo André', hero)
        self.assertRegex(hero, r'href="#cardapio(?:-grid)?"')
        self.assertIn('Ver cardápio', hero)
        self.assertLess(self.html.index('id="sobre"'), self.html.index('id="categorias-container"'))

    def test_featured_offer_uses_catalog_without_auto_add(self):
        offer = re.search(r'<article id="home-offer".*?</article>', self.html, re.S)
        self.assertIsNotNone(offer, 'Ovomaltine must be visible outside the carousel')
        markup = offer.group()
        item = next(x for x in json.loads((ROOT / 'assets/js/cardapio.json').read_text())['itens'] if x['id'] == 'combo_quatro_ovomaltine')
        self.assertIn(item['imagem'], markup)
        self.assertIn(item['nome'], markup)
        self.assertIn('href="#cardapio-grid"', markup)
        self.assertNotIn('data-action="add"', markup)
        self.assertNotRegex(markup, r'R\$\s*\d')
        self.assertLess(self.html.index('id="home-offer"'), self.html.index('id="carousel-track"'))
        result = subprocess.run(['node', '-e', '''
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const fields = Object.fromEntries(['nome', 'descricao', 'preco', 'imagem'].map(k => [k, {}]));
const offer = {dataset: {produtoId: 'combo_quatro_ovomaltine'}, querySelector: s => fields[s.match(/data-oferta-(\\w+)/)[1]]};
const context = {document: {addEventListener(){}, getElementById: () => offer}, console};
vm.createContext(context);
vm.runInContext(fs.readFileSync('assets/js/script.js', 'utf8'), context);
const item = JSON.parse(fs.readFileSync('assets/js/cardapio.json')).itens.find(x => x.id === offer.dataset.produtoId);
context.item = item;
vm.runInContext('cardapioOriginal = {itens:[item]}; atualizarOfertaHome();', context);
assert.equal(fields.nome.textContent, item.nome);
assert.equal(fields.descricao.textContent, item.descricao);
assert.equal(fields.imagem.src, item.imagem);
assert.equal(fields.preco.textContent, item.preco.toLocaleString('pt-BR', {style:'currency', currency:'BRL'}));
item.preco = 123.45;
vm.runInContext('atualizarOfertaHome()', context);
assert.equal(fields.preco.textContent, item.preco.toLocaleString('pt-BR', {style:'currency', currency:'BRL'}));
context.document.getElementById = () => null;
vm.runInContext('atualizarOfertaHome()', context);
'''], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)

if __name__ == '__main__':
    unittest.main(verbosity=2)
