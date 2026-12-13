"""Local integration guard. Run: python3 tests/integration_regression.py"""
import json
import re
import shutil
import subprocess
import tempfile
import unittest
import xml.etree.ElementTree as ET
from collections import Counter
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
# Approved local SEO baseline; the old image-only baseline predates SEO changes.
BASE = '2dfd8e0'
HOST = 'https://www.laempanadas.com.br'

def original(name):
    return subprocess.check_output(['git', 'show', f'{BASE}:{name}'], cwd=ROOT, text=True, encoding='utf-8')

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.tags = []
        self.feed(text)
    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

def html_files():
    return sorted(p for p in ROOT.rglob('*.html') if 'node_modules' not in p.parts and '.git' not in p.parts and 'dist' not in p.parts)

def local_image(url, page):
    parsed = urlsplit(unescape(url))
    if '{{' in url or parsed.scheme == 'data':
        return None
    if parsed.netloc and parsed.netloc not in ('www.laempanadas.com.br', 'laempanadas.com.br'):
        return None
    return (ROOT / unquote(parsed.path).lstrip('/')) if parsed.netloc or parsed.path.startswith('/') else page.parent / unquote(parsed.path)

class Integration(unittest.TestCase):
    def test_menu_ids_and_images(self):
        menu = json.loads((ROOT / 'assets/js/cardapio.json').read_text(encoding='utf-8'))['itens']
        before = json.loads(original('assets/js/cardapio.json'))['itens']
        ids = [x['id'] for x in menu]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(ids, [x['id'] for x in before])
        for item in menu:
            with self.subTest(item=item['id']):
                image = local_image(item['imagem'], ROOT / 'index.html')
                if image:
                    self.assertTrue(image.is_file(), image.relative_to(ROOT).as_posix())
        controls = [a['data-item-id'] for _, a in Page((ROOT / 'index.html').read_text(encoding='utf-8')).tags if 'data-item-id' in a]
        self.assertEqual(Counter(controls), Counter(ids))

    def test_all_html_images(self):
        for path in html_files():
            for tag, a in Page(path.read_text(encoding='utf-8')).tags:
                refs = []
                if tag == 'img':
                    refs.append(a.get('src', ''))
                if tag == 'link' and a.get('as') == 'image':
                    refs.append(a.get('href', ''))
                if tag == 'meta' and (a.get('property') == 'og:image' or a.get('name') == 'twitter:image'):
                    refs.append(a.get('content', ''))
                for ref in refs:
                    image = local_image(ref, path)
                    if image:
                        with self.subTest(page=path.relative_to(ROOT).as_posix(), image=ref):
                            self.assertTrue(image.is_file(), f'Missing: {image.relative_to(ROOT).as_posix()}')

    def test_product_urls_and_metadata(self):
        names = subprocess.check_output(['git', 'ls-tree', '-r', '--name-only', BASE], cwd=ROOT, text=True, encoding='utf-8').splitlines()
        products = [n for n in names if n.startswith('produtos/') and n.endswith('.html')]
        actual_products = [p.relative_to(ROOT).as_posix() for p in (ROOT / 'produtos').glob('*.html')]
        self.assertEqual(sorted(products), sorted(actual_products))
        for name in products + [Path(n).name for n in products] + ['index.html']:
            with self.subTest(page=name):
                before = Page(original(name)).tags
                after_text = (ROOT / name).read_text(encoding='utf-8')
                after = Page(after_text).tags
                canon = lambda tags: [a['href'] for t, a in tags if t == 'link' and a.get('rel') == 'canonical']
                self.assertEqual(canon(before), canon(after))
                self.assertTrue(all(u.startswith(HOST + '/') for u in canon(after)))
                self.assertNotIn('https://laempanadas.com.br', after_text)
        locs_before = [e.text for e in ET.fromstring(original('sitemap.xml')).findall('{*}url/{*}loc')]
        locs_after = [e.text for e in ET.parse(ROOT / 'sitemap.xml').findall('{*}url/{*}loc')]
        self.assertEqual(locs_before, locs_after)
        self.assertEqual(original('robots.txt').replace('\r\n', '\n'), (ROOT / 'robots.txt').read_text(encoding='utf-8').replace('\r\n', '\n'))

    def test_generated_pages_preserve_approved_content(self):
        catalog = {p['id']: p for p in json.loads((ROOT / 'assets/js/cardapio.json').read_text(encoding='utf-8'))['itens']}
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            for name in ('gerar-paginas.js', 'produto-template.html', 'assets/js/cardapio.json'):
                dest = tmp_dir / name
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(ROOT / name, dest)
            subprocess.run(['node', 'gerar-paginas.js'], cwd=tmp_dir, check=True, capture_output=True)

            products = sorted((ROOT / 'produtos').glob('*.html'))
            checked = 0
            for path in products:
                for target, fresh in ((path, tmp_dir / 'produtos' / path.name), (ROOT / path.name, tmp_dir / path.name)):
                    rel = target.relative_to(ROOT).as_posix()
                    with self.subTest(page=rel):
                        current_text = target.read_text(encoding='utf-8').replace('\r\n', '\n')
                        fresh_text = fresh.read_text(encoding='utf-8').replace('\r\n', '\n')
                        self.assertEqual(fresh_text, current_text, f'Out of sync with produto-template.html: {rel}')
                        self.assertEqual(current_text.count('id="modal_configurador_combo"'), 1)
                        self.assertIn('id="combo-config-form"', current_text)
                        self.assertEqual(current_text.count('id="endereco-cliente"'), 1)
                        self.assertEqual(current_text.count('id="endereco-sugestoes"'), 1)
                        sku_match = re.search(r'data-product-detail-cta="true"[^>]*data-item-id="([^"]+)"|data-item-id="([^"]+)"[^>]*data-product-detail-cta="true"', current_text)
                        self.assertIsNotNone(sku_match)
                        sku = sku_match.group(1) or sku_match.group(2)
                        self.assertIn(sku, catalog)
                        preco_br = f"R$ {catalog[sku]['preco']:.2f}".replace('.', ',')
                        self.assertIn(preco_br, current_text)
                    checked += 1
            print(f'Validated template sync, SKUs, prices and checkout modals in {checked} generated pages')

    def test_order_bar_and_tracking_contract(self):
        for path in html_files():
            text = path.read_text(encoding='utf-8')
            if 'id="bottom-bar"' not in text:
                continue
            with self.subTest(page=path.relative_to(ROOT).as_posix()):
                self.assertEqual(text.count('id="bottom-bar"'), 1)
                self.assertEqual(text.count('id="btn-bottombar-carrinho"'), 1)
                self.assertEqual(text.count('id="modal_carrinho"'), 1)
                self.assertNotIn("'Purchase'", text)
        script = (ROOT / 'assets/js/script.js').read_text(encoding='utf-8')
        self.assertNotIn('"Purchase"', script)
        self.assertNotIn("'Purchase'", script)
        self.assertIn('bottomBar.classList.remove("translate-y-full")', script)
        self.assertIn('bottomBar.classList.add("translate-y-full")', script)

    def test_jsonld_xml_and_js(self):
        blocks = scripts = 0
        for path in html_files():
            text = path.read_text(encoding='utf-8')
            for attrs, body in re.findall(r'<script\b([^>]*)>(.*?)</script>', text, re.S | re.I):
                if 'application/ld+json' in attrs:
                    json.loads(body)
                    blocks += 1
                    for ref in re.findall(r'"(?:image|contentUrl)"\s*:\s*"([^"]+)"', body):
                        image = local_image(ref, path)
                        if image:
                            self.assertTrue(image.is_file(), f'{path.name}: {ref}')
                elif 'src=' not in attrs:
                    result = subprocess.run(['node', '--check'], input=body, text=True, encoding='utf-8', capture_output=True)
                    self.assertEqual(result.returncode, 0, f'{path}: {result.stderr}')
                    scripts += 1
        for path in ROOT.rglob('*.xml'):
            if 'node_modules' not in path.parts and 'dist' not in path.parts:
                ET.parse(path)
        files = [p for p in ROOT.rglob('*.js') if 'node_modules' not in p.parts and '.git' not in p.parts and 'dist' not in p.parts]
        for path in files:
            result = subprocess.run(['node', '--check', str(path)], capture_output=True, text=True, encoding='utf-8')
            self.assertEqual(result.returncode, 0, result.stderr)
        print(f'Validated {len(html_files())} HTML, {blocks} JSON-LD, {scripts} inline JS, {len(files)} JS files')

    def test_preview_and_palette_preserved(self):
        preview = subprocess.check_output(['git', 'show', 'b5b4c55:preview-cores.html'], cwd=ROOT).replace(b'\r\n', b'\n')
        current_preview = (ROOT / 'preview-cores.html').read_bytes().replace(b'\r\n', b'\n')
        self.assertEqual(preview, current_preview)
        self.assertNotIn('preview-cores', (ROOT / 'index.html').read_text(encoding='utf-8'))
        css = (ROOT / 'assets/css/input.css').read_text(encoding='utf-8')
        for token in (
            '--bg-canvas: #FAF6F0',
            '--bg-card-warm: #FFFDF9',
            '--ink-primary: #1F1915',
            '--brand: #B83B24',
            '--gold: #C6832B',
            '--footer-bg: #1F1915',
            '--subfooter-bg: #17120F',
        ):
            self.assertIn(token, css)
        self.assertNotRegex(css, r'transition:\s*all\b')

if __name__ == '__main__':
    unittest.main(verbosity=2)
