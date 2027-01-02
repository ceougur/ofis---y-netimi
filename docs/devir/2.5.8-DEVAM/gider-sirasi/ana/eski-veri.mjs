// eski-veri.mjs <eski ağaç> <yeni ağaç>: 2.5.7'nin gerçek koduyla ters sırada işaretlenmiş ödemeler; yeni sürümle açılınca değişmez, en eski kutu kaldırılıp konunca düzelir
import { cpSync, mkdtempSync } from "node:fs"; import os from "node:os"; import path from "node:path";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [eski, yeni] = process.argv.slice(2);
const kutu = (go, c, x, v = true) => go.duzelt(c, x.id, { kind: "out", amount: x.a, date: x.d, expense: v, ...(v ? { expenseCode: "rent" } : {}) });
const E = await import(`${eski}/test/gider-odemesi-255-ortak.mjs`);
const go = await E.bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
const L = {};
const ode = async (c, a, d) => ({ id: (await go.odeme(c, a, d)).entryId, a, d }), gid = async (c, a, d) => ({ id: (await go.gider(c, a, d, "rent")).entryId, a, d });
const al = (c, a, d) => go.yaz(c, { kind: "in", amount: a, date: d });
{ const c = await go.cari("ters", "supplier"); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05"); const o = [await ode(c, 8000, "2026-10-10"), await ode(c, 4000, "2026-10-20")]; await kutu(go, c, o[1]); await kutu(go, c, o[0]); L.ters = [c, o]; }
{ const c = await go.cari("unutulan", "supplier"); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05"); const y = await gid(c, 4000, "2026-10-20"), e = await gid(c, 8000, "2026-10-10"); L.unutulan = [c, [e, y]]; }
{ const c = await go.cari("arada", "supplier"); await al(c, 10000, "2026-09-01"); const a = await ode(c, 50000, "2026-09-10"); await go.alis(c, 30000, "2026-09-15"); const b = await ode(c, 20000, "2026-09-20"); await kutu(go, c, a); await kutu(go, c, b); L.arada = [c, [a, b]]; }
{ const c = await go.cari("üç", "supplier"); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05"); const o = [await ode(c, 3000, "2026-10-10"), await ode(c, 5000, "2026-10-15"), await ode(c, 4000, "2026-10-20")]; for (const x of [...o].reverse()) await kutu(go, c, x); L["üç"] = [c, o]; }
const hal = async (g, [c, o]) => `${await g.bakiye(c)} | ${o.map(x => g.tutar(x.id)).join(" / ")}`;
const once = {}; for (const k of Object.keys(L)) once[k] = await hal(go, L[k]);
const dir = mkdtempSync(path.join(os.tmpdir(), "ev-")); cpSync(go.server.dataDir, dir, { recursive: true, filter: f => !f.endsWith("-shm") });
await go.server.close();
const Y = await import(`${yeni}/test/gider-odemesi-255-ortak.mjs`), H = await import(`${yeni}/test/helpers.mjs`), BO = await import(`${yeni}/test/banka-210-ortak.mjs`);
const server = await H.startTestServer({ dataDir: dir, now: { time: "2026-11-06T10:00:00+03:00" }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const ctx = { server, app: server.app, store: server.app.store, api: BO.apiOf(await H.loginAdmin(server)) };
const g2 = Y.duzenek(ctx);
for (const k of Object.keys(L)) { const acilis = await hal(g2, L[k]); const [c, o] = L[k]; await kutu(g2, c, o[0], false); await kutu(g2, c, o[0]); console.log(k.padEnd(10), "2.5.7", once[k], "· açılış", acilis, "· en eskisi", await hal(g2, L[k])); for (const x of o.slice(1)) { await kutu(g2, c, x, false); await kutu(g2, c, x); } console.log("".padEnd(10), "sırayla hepsi", await hal(g2, L[k])); }
process.exit(0);
