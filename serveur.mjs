// Petit serveur local : node serveur.mjs, puis http://localhost:4321
// La page se recharge toute seule quand un fichier change.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('.', import.meta.url)), port = Number(process.env.PORT) || 4321;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const clients = new Set();
let attente;
watch(racine, { recursive: true }, () => {
  clearTimeout(attente); attente = setTimeout(() => { for (const c of clients) c.write('data: 1\n\n'); }, 120);
});
createServer(async (req, res) => {
  const chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (chemin === '/_recharge') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
    clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  const fichier = normalize(join(racine, chemin.endsWith('/') ? chemin + 'index.html' : chemin));
  if (!fichier.startsWith(racine.endsWith(sep) ? racine : racine + sep)) { res.writeHead(403).end(); return; }
  try {
    let corps = await readFile(fichier);
    if (extname(fichier) === '.html') corps = corps.toString().replace('</body>', '<script>new EventSource("/_recharge").onmessage=()=>location.reload()</script>\n</body>');
    res.writeHead(200, { 'content-type': types[extname(fichier)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(corps);
  } catch { res.writeHead(404).end('Introuvable'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
