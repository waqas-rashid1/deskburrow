import http from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';

export async function startCollector(store, { port = 0 } = {}) {
  const token = randomBytes(32).toString('hex');
  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const end = code => { res.writeHead(code); res.end(); };
    if (req.headers.origin || req.headers.host !== `127.0.0.1:${server.address().port}`) return end(403);
    if (req.url !== '/events' || req.method !== 'POST') return end(404);
    const auth = Buffer.from(req.headers.authorization || '');
    const expected = Buffer.from(`Bearer ${token}`);
    if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) return end(401);
    if (!req.headers['content-type']?.startsWith('application/json')) return end(415);
    const chunks = []; let bytes = 0;
    try {
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 16_384) { end(413); req.destroy(); return; }
        chunks.push(chunk);
      }
      const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (!store.ingest(data.provider, data.payload)) return end(422);
      end(204);
    } catch { if (!res.headersSent) end(400); }
  });
  server.requestTimeout = 2000; server.headersTimeout = 2000; server.maxConnections = 32;
  await new Promise((resolve,reject) => { server.once('error',reject); server.listen(port,'127.0.0.1',resolve); });
  return { server, port: server.address().port, token, close: () => new Promise(resolve => server.close(resolve)) };
}
