import http from "http";
import { WebSocketServer } from "ws";

const PORT = process.env.PORT || 8787;
const WINDOW_MS = 5 * 60 * 1000;

const counts = Object.create(null);
const lastSubmit = new Map();

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  if (req.url === "/counts") {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ counts }, null, 2));
    return;
  }
  res.writeHead(404, { "content-type": "text/plain" });
  res.end("not found");
});

const wss = new WebSocketServer({ server });

function broadcast(obj) {
  const msg = JSON.stringify(obj);
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN) client.send(msg);
  }
}

wss.on("connection", (ws) => {
  ws._clientId = null;
  ws.send(JSON.stringify({ type: "COUNTS_UPDATE", counts }));

  ws.on("message", (buf) => {
    let msg;
    try { msg = JSON.parse(buf.toString("utf8")); } catch { return; }

    if (msg.type === "HELLO") {
      ws._clientId = typeof msg.clientId === "string" ? msg.clientId : null;
      return;
    }

    if (msg.type === "GET_COUNTS") {
      ws.send(JSON.stringify({ type: "COUNTS_UPDATE", counts }));
      return;
    }

    if (msg.type === "SUBMIT_ORDER") {
      const clientId = (typeof msg.clientId === "string" && msg.clientId) || ws._clientId;
      if (!clientId) {
        ws.send(JSON.stringify({ type: "RATE_LIMITED", retryAfterMs: 0 }));
        return;
      }

      const now = Date.now();
      const last = lastSubmit.get(clientId) || 0;

      if (now - last < WINDOW_MS) {
        ws.send(JSON.stringify({
          type: "RATE_LIMITED",
          retryAfterMs: WINDOW_MS - (now - last)
        }));
        return;
      }

      lastSubmit.set(clientId, now);

      const items = Array.from(new Set((Array.isArray(msg.items) ? msg.items : []).map(String)));
      for (const id of items) counts[id] = (counts[id] || 0) + 1;

      ws.send(JSON.stringify({ type: "SUBMIT_OK" }));
      broadcast({ type: "COUNTS_UPDATE", counts });
    }
  });
});

server.listen(PORT, () => {
  console.log(`WS running: ws://localhost:${PORT}`);
  console.log(`Debug: http://localhost:${PORT}/health , /counts`);
});
