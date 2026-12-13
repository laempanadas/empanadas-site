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
        cls.html = (ROOT / 'index.html').read_text(encoding='utf-8')
        cls.before = subprocess.check_output(['git', 'show', f'{BASE}:index.html'], cwd=ROOT, text=True, encoding='utf-8')

    def test_baseline_public_contract(self):
        tags = Page(self.html).tags
        old_ids = {a['id'] for _, a in Page(self.before).tags if 'id' in a}
        self.assertTrue(old_ids.issubset({a.get('id') for _, a in tags}))
        for id_ in ('sobre', 'carousel-track', 'cardapio', 'cardapio-grid', 'bottom-bar', 'btn-bottombar-carrinho', 'modal_carrinho', 'endereco-cliente', 'endereco-sugestoes'):
            self.assertEqual(sum(a.get('id') == id_ for _, a in tags), 1, id_)
        head = self.html.split('</head>')[0]
        self.assertIn('<title>La Empanadas | Empanadas Argentinas em Santo André</title>', head)
        self.assertIn('href="https://www.laempanadas.com.br/"', head)
        self.assertIn('href="assets/js/img/COMBO_4_OVOMALTINE.webp"', head)
        self.assertIn('family=Fraunces', head)
        self.assertIn('family=Plus+Jakarta+Sans', head)
        for schema_type in ('"Restaurant"', '"WebSite"', '"FAQPage"'):
            self.assertIn(schema_type, head)
        for url in ('politica.html', 'termos.html', 'exclusao.html'):
            self.assertIn(f'href="{url}"', self.html)
        for text in ('Segunda a quinta: 18h às 22h', 'Sexta, sábado e domingo: 18h às 23h'):
            self.assertIn(text, self.html)
        old_whatsapp = {a['href'] for _, a in Page(self.before).tags if 'whatsapp.com' in a.get('href', '')}
        self.assertTrue(old_whatsapp.issubset({a.get('href') for _, a in tags}))
        original = subprocess.check_output(['git', 'show', f'{BASE}:assets/js/cardapio.json'], cwd=ROOT).replace(b'\r\n', b'\n')
        self.assertEqual(original, (ROOT / 'assets/js/cardapio.json').read_bytes().replace(b'\r\n', b'\n'))

    def test_category_and_card_contract(self):
        catalog = json.loads((ROOT / 'assets/js/cardapio.json').read_text(encoding='utf-8'))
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

    def test_single_original_carousel_and_no_duplicate_offer(self):
        self.assertEqual(self.html.count('id="carousel-track"'), 1)
        self.assertNotIn('home-offer', self.html)
        self.assertNotIn('data-oferta-', self.html)
        script = (ROOT / 'assets/js/script.js').read_text(encoding='utf-8')
        css = (ROOT / 'assets/css/input.css').read_text(encoding='utf-8')
        self.assertNotIn('atualizarOfertaHome', script)
        self.assertNotIn('home-offer', css)
        self.assertNotIn('data-oferta-', css)

    def test_social_links_are_exact_icon_only_footer_links(self):
        tags = Page(self.html).tags
        social = [a for tag, a in tags if tag == 'a' and a.get('href') in {
            'https://www.instagram.com/laempanadassaltenhas/',
            'https://www.tiktok.com/@laempanadas39?_r=1&_t=ZS-9C1GuJvXfwf',
        }]
        self.assertEqual(len(social), 2)
        self.assertEqual({a['href'] for a in social}, {
            'https://www.instagram.com/laempanadassaltenhas/',
            'https://www.tiktok.com/@laempanadas39?_r=1&_t=ZS-9C1GuJvXfwf',
        })
        self.assertEqual({a.get('class', '').split()[0] for a in social}, {'social-link'})
        for link in social:
            self.assertIn('aria-label', link)
            self.assertNotIn('@laempanadas39', link.get('aria-label', ''))
            self.assertNotIn('@laempanadas39', link.get('class', ''))
        self.assertNotRegex(self.html, r'>\s*@laempanadas39\s*</a>')

    def test_image_presentation_matches_category(self):
        cards = re.findall(r'<article\b[^>]*data-categoria="[^"]+".*?</article>', self.html, re.S)
        for card in cards:
            category_match = re.search(r'data-categoria="([^"]+)"', card)
            self.assertIsNotNone(category_match)
            category = category_match.group(1)
            image = next(a for tag, a in Page(card).tags if tag == 'img')
            image_classes = image.get('class', '').split()
            if category == 'bebida':
                self.assertIn('object-contain', image_classes)
                self.assertNotIn('object-cover', image_classes)
                self.assertIn('p-4', next(a for tag, a in Page(card).tags if tag == 'figure').get('class', '').split())
            else:
                self.assertIn('object-cover', image_classes)
                self.assertNotIn('object-contain', image_classes)

if __name__ == '__main__':
    unittest.main(verbosity=2)
