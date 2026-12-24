// Tanı: devirli dosyanın açılışı neden uzuyor? Devir → açılış 1 → açılış 2 (her birinin süresi) + ikinci açılışın işlemci dökümü. node profil.mjs <kod kökü> <veri> <çıktı klasörü>
import { Session } from "node:inspector/promises";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { ac, bekle, govde, yuk, K, CO } from "./ortak.mjs";
const [root, dir, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const sn = ms => (ms / 1000).toFixed(1);
let { app, client, ms } = await ac(root, dir); console.log(`devirden önce açılış ${sn(ms)} sn · yük ${yuk()}`);
const basla = async (url, b) => govde(await client.post(url, b)), taban = { company: CO, cutoff: K, option: "borc-alacak" };
const on = await basla("/api/admin/devir/preview", taban); await bekle(client, `/api/admin/devir/preview/${on.id}`);
let s = performance.now(); const uy = await basla("/api/admin/devir/uygula", { ...taban, previewId: on.id }), is = await bekle(client, `/api/admin/devir/uygula/${uy.id}`);
console.log(`uygula ${sn(performance.now() - s)} sn · ${is.state} · geçmiş ${JSON.stringify(is.gecmis || is.result?.gecmis || null)}`); await app.close();
for (const no of [1, 2, 3]) {
  const session = new Session(); session.connect(); await session.post("Profiler.enable"); await session.post("Profiler.setSamplingInterval", { interval: 1000 }); await session.post("Profiler.start");
  ({ app, client, ms } = await ac(root, dir));
  const { profile } = await session.post("Profiler.stop"); session.disconnect();
  const self = new Map(), total = new Map(); const byId = new Map(profile.nodes.map(n => [n.id, n])); const parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  profile.samples.forEach((id, i) => { const dt = (profile.timeDeltas[i] || 0) / 1000; const name = n => `${n.callFrame.functionName || "(adsız)"} ${n.callFrame.url.split("/").slice(-2).join("/")}:${n.callFrame.lineNumber + 1}`; const n = byId.get(id); self.set(name(n), (self.get(name(n)) || 0) + dt); const seen = new Set(); for (let x = id; x !== undefined; x = parent.get(x)) { const k = name(byId.get(x)); if (!seen.has(k)) { seen.add(k); total.set(k, (total.get(k) || 0) + dt); } } });
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${String(Math.round(v)).padStart(7)} ms  ${k}`).join("\n");
  writeFileSync(path.join(out, `acilis-${no}.txt`), `açılış ${no}: ${ms} ms\n== kendi\n${top(self, 25)}\n== toplam\n${top(total, 70)}\n`);
  const t = performance.now(); await client.get("/api/workspace/accounts?limit=100000"); console.log(`açılış ${no}: ${sn(ms)} sn · ilk Cari Listesi ${sn(performance.now() - t)} sn · yük ${yuk()}`);
  const h = app.store.get("SELECT COUNT(*) AS n, SUM(substr(data,1,1)='+') AS arti FROM devir_history"); if (no === 1) console.log(JSON.stringify(h));
  await app.close();
}
process.exit(0);
