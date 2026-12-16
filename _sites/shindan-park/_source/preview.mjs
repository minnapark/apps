// Serve the same handler used by Pages on this computer.
import { createServer } from 'node:http';
import worker from './worker/_worker.js';

const port = Number(process.argv[2] || 8080);
const origin = 'http://127.0.0.1:' + port;
createServer(async (req, res) => {
  try {
    const result = await worker.fetch(new Request(new URL(req.url, origin), { method: req.method }));
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch (error) {
    res.writeHead(500);
    res.end('Preview error');
    console.error(error);
  }
}).listen(port, '127.0.0.1', () => console.log(origin + '/'));
