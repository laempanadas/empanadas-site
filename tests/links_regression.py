"""Static link and routing regression checks: python3 tests/links_regression.py."""
import json
import unittest
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, unquote
ROOT = Path(__file__).resolve().parents[1]
class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.links=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        for key in ('href','src'):
            if key in a: self.links.append(a[key])
class LinkTests(unittest.TestCase):
    def test_legacy_redirects(self):
        config=ROOT / 'vercel.json'
        self.assertTrue(config.exists(), 'Missing legacy redirects')
        routes=json.loads(config.read_text(encoding='utf-8'))['routes']
        self.assertIn({'handle':'filesystem'}, routes)
        self.assertEqual(routes[-1]['dest'], '/api/legacy-redirect')
        self.assertEqual(routes[-1]['methods'], ['GET', 'HEAD'])

    def test_internal_files_exist(self):
        failures=[]
        for page in [*ROOT.glob('*.html'), *ROOT.glob('produtos/*.html')]:
            if page.name == 'produto-template.html': continue
            parser=Links(); parser.feed(page.read_text(encoding='utf-8'))
            for link in parser.links:
                dest=urlsplit(urljoin('https://www.laempanadas.com.br/'+page.relative_to(ROOT).as_posix(),link))
                if dest.hostname not in ('www.laempanadas.com.br','laempanadas.com.br'): continue
                target=ROOT / (unquote(dest.path).lstrip('/') or 'index.html')
                if not target.is_file(): failures.append((page.relative_to(ROOT).as_posix(),link))
        self.assertEqual(failures, [], str(failures[:12]))
if __name__ == '__main__': unittest.main(verbosity=2)
