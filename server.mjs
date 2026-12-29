import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./', import.meta.url));
const preview = process.argv.includes('--cloud-preview');
const host = preview ? '0.0.0.0' : '127.0.0.1';
const port = preview ? 3000 : Number(process.env.PROTOTYPER_PORT ?? 4173);
const staticArt = ['/docs/monochrome-village-concept.png', '/docs/art-candidates/village-02-pixel.png'];
const phaserRoute = '/vendor/phaser.js';
const phaserSource = resolve(root, 'node_modules/phaser/dist/phaser.esm.min.js');
const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.wav', 'audio/wav'],
  ['.svg', 'image/svg+xml'],
]);

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    const requested = decodeURIComponent(url.pathname);
    const pathname = requested === '/' ? '/index.html' : requested;
    if (pathname !== '/index.html' && pathname !== phaserRoute && !staticArt.includes(pathname) && !pathname.startsWith('/src/')) {
      return res.writeHead(404).end();
    }

    const file = pathname === phaserRoute ? phaserSource : resolve(root, '.' + pathname);
    const type = types.get(extname(file));
    const publicSources = resolve(root, 'src') + sep;
    const permitted = file === resolve(root, 'index.html') || file === phaserSource ||
      staticArt.some(path => file === resolve(root, '.' + path)) || file.startsWith(publicSources);
    if (!permitted || !type || !(await stat(file)).isFile()) return res.writeHead(404).end();

    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

server.listen(port, host, () => {
  process.stdout.write('Prototyper: http://' + host + ':' + port + '/\n');
});
