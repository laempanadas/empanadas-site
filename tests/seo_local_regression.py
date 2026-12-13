"""Approved local SEO rules. Run: python3 tests/seo_local_regression.py"""
import json
import re
import shutil
import subprocess
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
HOST = 'https://www.laempanadas.com.br'
BASE = 'b5b4c55748fa16ee7ffc660acaab53c212a59936'


def nodes(text):
    for body in re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S):
        data = json.loads(body)
        yield from data.get('@graph', [data])


def pages(root=ROOT):
    products = sorted((root / 'produtos').glob('*.html'))
    return [root / 'index.html', root / 'produto-template.html'] + products + [root / p.name for p in products]


class SEO(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.generated = Path(cls.temp.name)
        for name in ('gerar-paginas.js', 'produto-template.html', 'assets/js/cardapio.json', 'index.html', 'politica.html', 'termos.html', 'exclusao.html'):
            dest = cls.generated / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / name, dest)
        subprocess.run(['node', 'gerar-paginas.js'], cwd=cls.generated, check=True, capture_output=True)

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def test_local_identity(self):
        for root in (ROOT, self.generated):
            home = (root / 'index.html').read_text(encoding='utf-8')
            self.assertIn('<title>La Empanadas | Empanadas Argentinas em Santo André</title>', home)
            for field in ('og:title', 'twitter:title'):
                self.assertRegex(home, field + r'" content="[^"]*Santo André')
            for page in pages(root):
                with self.subTest(page=str(page)):
                    text = page.read_text(encoding='utf-8')
                    restaurant = next(n for n in nodes(text) if n['@type'] == 'Restaurant')
                    self.assertEqual(restaurant.get('@id'), HOST + '/#restaurant')
                    self.assertEqual(restaurant.get('logo'), HOST + '/assets/js/img/logo-la-empanadas.webp')
                    self.assertEqual(restaurant.get('image'), restaurant['logo'])
                    self.assertEqual(restaurant.get('hasMenu'), HOST + '/#cardapio')
                    self.assertEqual(restaurant.get('hasMap'), 'https://share.google/RGJK7DMmQY44HEizt')
                    self.assertEqual(restaurant.get('sameAs'), ['https://www.instagram.com/laempanadassaltenhas/'])
                    if page.name == 'index.html':
                        self.assertIn('href="https://www.google.com/maps/dir/?api=1&amp;destination=R.+Marina,+474+-+Campestre,+Santo+Andr%C3%A9+-+SP+09070-510"', text)
                    else:
                        self.assertIn('href="https://share.google/RGJK7DMmQY44HEizt"', text)

    def test_confirmed_hours(self):
        expected = {day: ('18:00', '22:00' if day in ('Monday', 'Tuesday', 'Wednesday', 'Thursday') else '23:00') for day in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')}
        for root in (ROOT, self.generated):
            for page in pages(root):
                text = page.read_text(encoding='utf-8')
                with self.subTest(page=str(page)):
                    restaurant = next(n for n in nodes(text) if n['@type'] == 'Restaurant')
                    actual = {d: (h['opens'], h['closes']) for h in restaurant['openingHoursSpecification'] for d in h['dayOfWeek']}
                    self.assertEqual(actual, expected)
                    self.assertIn('Segunda a quinta: 18h às 22h', text)
                    self.assertIn('Sexta, sábado e domingo: 18h às 23h', text)
                    self.assertIn('data-status-funcionamento', text)
                    self.assertIn('data-status-texto', text)
                    self.assertNotIn('23:30', text)

    def test_sitemap_local_targets(self):
        for root in (ROOT, self.generated):
            urls = [e.text for e in ET.parse(root / 'sitemap.xml').findall('{*}url/{*}loc')]
            expected = {HOST + '/', *(HOST + '/' + n for n in ('politica.html', 'termos.html', 'exclusao.html'))}
            expected.update(HOST + '/produtos/' + p.name for p in (ROOT / 'produtos').glob('*.html'))
            with self.subTest(tree=str(root)):
                self.assertEqual({unquote(url) for url in urls}, expected)
                self.assertEqual(len(urls), len(set(urls)))
                for url in urls:
                    parsed = urlsplit(url)
                    self.assertEqual((parsed.scheme, parsed.netloc, parsed.fragment, parsed.query), ('https', 'www.laempanadas.com.br', '', ''))
                    self.assertTrue((root / (unquote(parsed.path).lstrip('/') or 'index.html')).is_file(), url)


if __name__ == '__main__':
    unittest.main(verbosity=2)
