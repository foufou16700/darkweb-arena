import page from "./index.html";
import online from "./online.html";
import key from "./validation-key.txt";

const API = "https://api.minepi.com/v2/payments/";
const json = (d, s = 200) => Response.json(d, { status: s });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (path === "/ws") {
      const room = url.searchParams.get("room") || "";
      if (req.headers.get("Upgrade") !== "websocket" || !/^[a-z0-9]{3,12}$/.test(room))
        return json({ error: "bad request" }, 400);
      return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
    }
    if (req.method === "GET" && path === "/online")
      return new Response(online, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (req.method === "GET") {
      if (path === "/validation-key.txt")
        return new Response(key.trim(), { headers: { "content-type": "text/plain" } });
      if (path === "/health") return json({ ok: true, hasApiKey: !!env.PI_API_KEY });
      return new Response(page, { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    if (req.method !== "POST" || (path !== "/approve" && path !== "/complete"))
      return json({ error: "not found" }, 404);

    const { paymentId, txid } = await req.json().catch(() => ({}));
    if (!/^[\w-]+$/.test(paymentId || "")) return json({ error: "bad paymentId" }, 400);
    const headers = { Authorization: `Key ${env.PI_API_KEY}`, "Content-Type": "application/json" };

    const found = await fetch(API + paymentId, { headers });
    if (!found.ok) return json({ error: "payment not found" }, 400);
    const p = await found.json();
    if (p.amount !== 0.1 || p.metadata?.item !== "pro" || p.direction !== "user_to_app")
      return json({ error: "wrong payment" }, 400);

    const step = path.slice(1);
    const r = await fetch(`${API}${paymentId}/${step}`, {
      method: "POST",
      headers,
      body: step === "complete" ? JSON.stringify({ txid }) : undefined,
    });
    return json(await r.json(), r.status);
  },
};

export class Room {
  constructor(ctx) { this.ctx = ctx; }

  async fetch(req) {
    const q = new URL(req.url).searchParams;
    const pid = (q.get("pid") || "").slice(0, 40);
    const players = (await this.ctx.storage.get("players")) || [];
    let seat = players.indexOf(pid);
    if (seat < 0 && players.length < 2) {
      seat = players.push(pid) - 1;
      await this.ctx.storage.put("players", players);
    }
    const [client, server] = Object.values(new WebSocketPair());
    const who = { color: ["w", "b"][seat] || "", name: (q.get("name") || "").slice(0, 20) };
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(who);
    const moves = (await this.ctx.storage.get("moves")) || [];
    server.send(JSON.stringify({ t: "state", you: who.color, moves }));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 1000) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const who = ws.deserializeAttachment();
    if (m.t === "chat") {
      const out = JSON.stringify({ t: "chat", name: who.name, text: String(m.text).slice(0, 200) });
      for (const s of this.ctx.getWebSockets()) s.send(out);
      return;
    }
    if (!who.color) return;
    let moves = (await this.ctx.storage.get("moves")) || [];
    if (m.t === "new") moves = [];
    else if (m.t === "move" && m.n === moves.length && who.color === "wb"[moves.length % 2])
      moves.push({ from: String(m.from), to: String(m.to) });
    else return;
    await this.ctx.storage.put("moves", moves);
    for (const s of this.ctx.getWebSockets())
      s.send(JSON.stringify({ t: "state", you: s.deserializeAttachment().color, moves }));
  }
}
