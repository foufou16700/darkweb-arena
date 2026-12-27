import page from "./index.html";
import key from "./validation-key.txt";

const API = "https://api.minepi.com/v2/payments/";
const json = (d, s = 200) => Response.json(d, { status: s });

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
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
