// Only reached for explicit aliases or after Vercel's filesystem miss.
// Destinations are fixed local paths: never accept a caller-supplied URL.
module.exports = function legacyRedirect(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    return res.end();
  }
  const url = new URL(req.url, 'https://www.laempanadas.com.br');
  const targets = {home:'/', cardapio:'/#cardapio', sobre:'/#sobre', contato:'/#contato', politica:'/politica.html', termos:'/termos.html', exclusao:'/exclusao.html'};
  const key = url.searchParams.get('__legacy');
  url.searchParams.delete('__legacy');
  const target = new URL(Object.hasOwn(targets, key) ? targets[key] : '/', url.origin);
  target.search = url.searchParams.toString();
  res.statusCode = 301;
  res.setHeader('Location', target.pathname + target.search + target.hash);
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.end();
};
