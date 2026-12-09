import http from 'node:http';
import { handleApiRequest } from './handler.mjs';

const PORT = Number(process.env.PORT || 3001);

const server = http.createServer((req, res) => {
  void handleApiRequest(req, res);
});

server.listen(PORT, () => {
  console.log(`Universal Creator AI Backend + SQLite rodando em http://localhost:${PORT}`);
});
