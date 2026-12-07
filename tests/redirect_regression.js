const assert = require('node:assert/strict');
const fs = require('node:fs');
assert.ok(fs.existsSync('api/legacy-redirect.js'), 'Redirect handler must exist');
const handler = require('../api/legacy-redirect');
for (const query of ['', '?utm_source=google&gclid=abc%2B123&fbclid=xyz&utm_campaign=empanadas+abc&x=1&x=2']) {
 for (const [key,target] of [['home','/'],['cardapio','/#cardapio'],['sobre','/#sobre'],['contato','/#contato'],['politica','/politica.html'],['termos','/termos.html'],['exclusao','/exclusao.html']]) {
  const input='/old/path'+query+(query?'&':'?')+'__legacy='+key;
  const headers={};const res={setHeader:(k,v)=>headers[k]=v,end(){}};
  handler({url:input,method:'GET'},res);
  assert.equal(res.statusCode,301);
  const url=new URL(headers.Location,'https://www.laempanadas.com.br');
  const expected=new URL(target,'https://www.laempanadas.com.br');
  assert.equal(url.pathname,expected.pathname);assert.equal(url.hash,expected.hash);
  assert.equal(url.searchParams.toString(),new URLSearchParams(query).toString());
 }
}
const routes=JSON.parse(fs.readFileSync('vercel.json')).routes;
const fsIndex=routes.findIndex(r=>r.handle==='filesystem');
assert.ok(fsIndex>=0,'Filesystem must be checked before fallback');
assert.equal(routes.at(-1).dest,'/api/legacy-redirect');
assert.ok(routes.at(-1).methods.includes('GET'));
console.log('PASS: 301 redirects preserve repeated and encoded query values; filesystem-first fallback');
