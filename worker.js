import page from "./index.html";
import online from "./online.html";
import key from "./validation-key.txt";

const API = "https://api.minepi.com/v2/payments/";
const json = (d, s = 200) => Response.json(d, { status: s });

export default {
  async fetch(req, env) {
    try { return await handle(req, env); }
    catch (e) { console.log(e.message); return Response.json({ error: "server" }, { status: 502 }); }
  },
};

const handle = async (req, env) => {
    const url = new URL(req.url);
    const path = url.pathname;
    if (path === "/ws") {
      const room = url.searchParams.get("room") || "";
      if (req.headers.get("Upgrade") !== "websocket" || !/^[a-z0-9]{3,12}$/.test(room))
        return json({ error: "bad request" }, 400);
      return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
    }
    if (path === "/coins" && req.method === "POST") {
      const { token, gift, code, to, amount, play, nick, sendGift } = await req.json().catch(() => ({}));
      const me = await fetch("https://api.minepi.com/v2/me", { headers: { Authorization: `Bearer ${token}` } });
      if (!me.ok) return json({ error: "login" }, 401);
      const { uid, username } = await me.json();
      if (username) await wallet(env, "name:" + username.toLowerCase(), { setUid: uid });
      if (sendGift !== undefined) {
        const friend = await (await wallet(env, "name:" + String(to).trim().toLowerCase(), { lookup: true })).json();
        if (!friend.uid || friend.uid === uid) return json({ error: "friend not found" }, 400);
        const sent = await wallet(env, uid, { take: sendGift });
        if (sent.ok) await wallet(env, friend.uid, { receive: sendGift });
        return sent;
      }
      if (to !== undefined) {
        const n = Math.floor(+amount);
        const friend = await (await wallet(env, "name:" + String(to).trim().toLowerCase(), { lookup: true })).json();
        if (!friend.uid || friend.uid === uid || !(n >= 1 && n <= 1000)) return json({ error: "bad transfer" }, 400);
        const sent = await wallet(env, uid, { spend: n });
        if (sent.ok) await wallet(env, friend.uid, { add: n });
        return sent;
      }
      const secret = env.ACCESS_CODE || "";
      if (code !== undefined && !(secret && String(code).trim() === secret)) return json({ error: "code" }, 403);
      return wallet(env, uid, { gift, grant: code !== undefined, play: play === true, nick });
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
    if (p.amount !== { pro: 0.1, coins: 5 }[p.metadata?.item] || p.direction !== "user_to_app")
      return json({ error: "wrong payment" }, 400);

    const step = path.slice(1);
    const r = await fetch(`${API}${paymentId}/${step}`, {
      method: "POST",
      headers,
      body: step === "complete" ? JSON.stringify({ txid }) : undefined,
    });
    const out = await r.json();
    const done = step === "complete" && (r.ok || p.status?.developer_completed);
    if (done && p.metadata.item === "coins") await wallet(env, p.user_uid, { paymentId });
    return json(out, done ? 200 : r.status);
};

const wallet = (env, uid, body) =>
  env.ROOMS.get(env.ROOMS.idFromName("coins:" + uid))
    .fetch("https://do/wallet", { method: "POST", body: JSON.stringify(body) });

export class Room {
  constructor(ctx) { this.ctx = ctx; }

  async fetch(req) {
    if (new URL(req.url).pathname === "/wallet") {
      const { paymentId, gift, grant, setUid, lookup, spend, add, play, nick, take, receive } = await req.json();
      if (setUid) await this.ctx.storage.put("uid", setUid);
      if (setUid || lookup) return json({ uid: await this.ctx.storage.get("uid") });
      const w = (await this.ctx.storage.get("wallet")) || { coins: 0, gifts: [], paid: [] };
      if (paymentId && !w.paid.includes(paymentId)) { w.coins += 30; w.paid.push(paymentId); }
      if (spend) { if (w.coins < spend) return json({ error: "no coins" }, 400); w.coins -= spend; }
      if (add) w.coins += add;
      if (take !== undefined) { const i = w.gifts.indexOf(take); if (i < 0) return json({ error: "no gift" }, 400); w.gifts.splice(i, 1); }
      if (Number.isInteger(receive) && receive >= 0 && receive < 30) w.gifts.push(receive);
      if (nick && !w.nick) w.nick = String(nick).slice(0, 20);
      if (play && !w.vip) {
        if (!w.freeUsed) w.freeUsed = true;
        else if (w.coins >= 3) w.coins -= 3;
        else return json({ error: "no coins" }, 402);
      }
      if (grant && !w.vip) { w.coins += 1000; w.vip = true; }
      if (Number.isInteger(gift) && gift >= 0 && gift < 30) {
        const price = (gift + 1) * 3;
        if (w.coins < price) return json({ error: "no coins" }, 400);
        w.coins -= price; w.gifts.push(gift);
      }
      await this.ctx.storage.put("wallet", w);
      return json({ coins: w.coins, gifts: w.gifts, nick: w.nick || "", pro: !!w.vip || w.paid.length > 0 });
    }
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
    if (typeof raw !== "string" || raw.length > 40000) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const who = ws.deserializeAttachment();
    if (m.t === "profile") {
      const p = (await this.ctx.storage.get("profiles")) || {};
      if (who.color) {
        p[who.color] = {
          name: who.name,
          elo: Math.min(3500, Math.max(100, Math.round(+m.elo) || 1200)),
          fide: Math.min(3000, Math.max(0, Math.round(+m.fide) || 0)),
          av: /^data:image\/jpeg;base64,[\w+\/=]+$/.test(m.av) ? m.av : "",
        };
        await this.ctx.storage.put("profiles", p);
      }
      for (const s of this.ctx.getWebSockets()) s.send(JSON.stringify({ t: "players", p }));
      return;
    }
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
