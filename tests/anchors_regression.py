import unittest
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,unquote
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__();self.ids=set();self.links=[];self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get('id'):self.ids.add(a['id'])
  if tag=='a' and a.get('name'):self.ids.add(a['name'])
  if tag=='a' and a.get('href'):self.links.append(a['href'])
class Anchors(unittest.TestCase):
 def test_all_internal_anchors(self):
  files=[*ROOT.glob('*.html'),*ROOT.glob('produtos/*.html')]
  pages={p:Page(p.read_text(encoding='utf-8')) for p in files if p.name!='produto-template.html'}
  failures=set();checked=0
  for path,page in pages.items():
   for link in page.links:
    u=urlsplit(urljoin('https://www.laempanadas.com.br/'+path.relative_to(ROOT).as_posix(),link))
    if u.hostname not in ('www.laempanadas.com.br','laempanadas.com.br') or not u.fragment:continue
    target=ROOT/(unquote(u.path).lstrip('/') or 'index.html');checked+=1
    if target not in pages or unquote(u.fragment) not in pages[target].ids:failures.add((path.relative_to(ROOT).as_posix(),link))
  self.assertEqual(sorted(failures),[],str(sorted(failures)[:15]))
  print('Checked internal anchors:',checked)
if __name__=='__main__':unittest.main(verbosity=2)
