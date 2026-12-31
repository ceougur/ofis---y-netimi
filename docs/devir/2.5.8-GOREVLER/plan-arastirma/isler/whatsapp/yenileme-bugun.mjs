// 16. iş: bugünkü davranış. node yenileme-bugun.mjs <depo>
import path from "node:path"; import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2]);
const { startWa, URLS, TOKEN, WABA, PNID } = await import(pathToFileURL(path.join(repo, "test/whatsapp-248-ortak.mjs")));
const DAY = 86_400_000, T0 = Date.parse("2026-12-18T12:00:00+03:00");
const ctx = await startWa({ connect: false, now: { time: new Date(T0).toISOString(), fixed: true } });
const emb = () => ctx.server.app.context.whatsapp.connection.saveEmbedded(ctx.store.get("SELECT * FROM users WHERE username='admin'"), { token: TOKEN, wabaId: WABA, phoneNumberId: PNID, olay: "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING", appId: "1505264761663625" });
emb();
const p = await ctx.account("Uydurma Kişi", "0500 111 22 33", 100);
for (const d of [0, 30, 52, 53, 59, 60, 61]) {
  ctx.clock.set(T0 + d * DAY + 1000); await ctx.wa.scheduler.maintain();
  const v = (await ctx.api.get(URLS.conn)).data.data.tokenExpiry; const n = (await ctx.api.post(`${URLS.conn}/expiry-notice`, {})).data.data;
  const pr = await ctx.api.post(URLS.preview, { kind: "statement", ids: [p.id], preset: "thisMonth" });
  console.log(`${d}. gün: durum=${v.state} kalan=${v.daysLeft} bitiş=${v.expiresAt} bildirim=${n.show} önizleme=${pr.status} ${pr.data.code || ""} | ${v.message}`);
}
console.log("oauth / yenileme isteği:", ctx.fake.requests.filter(r => /oauth/.test(r.path)).length);
// G3 (135000): eşitleme ilk bağlanışta tamam, yeniden bağlanınca Meta reddediyor
const conn = ctx.server.app.context.whatsapp.connection; const admin = ctx.store.get("SELECT * FROM users WHERE username='admin'");
const steps = async () => (await ctx.api.get(URLS.conn)).data.data.embedded.steps.map(s => `${s.name}:${s.ok ? "tamam" : `tamamlanamadı — ${s.message}`}`).join(" · ");
ctx.fake.state.failNext = { sticky: true, match: /smb_app_data/, status: 200, body: { messaging_product: "whatsapp", request_id: "1" } };
emb(); await conn.embeddedSteps(admin); console.log("ilk bağlanış:", await steps());
ctx.fake.state.failNext = { sticky: true, match: /smb_app_data/, status: 400, body: { error: { message: "Synchronization Request made outside of allowed time window", type: "OAuthException", code: 135000 } } };
emb(); await conn.embeddedSteps(admin); console.log("yeniden bağlanış:", await steps());
await ctx.close(); process.exit(0);
