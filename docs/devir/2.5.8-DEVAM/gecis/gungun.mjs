// gungun.mjs <klasör> <gün,gün…> <ağaç…>: gecis2.mjs uret'in verisi her ağaçta açılır, hiç iş yapılmadan verilen günlerde okunur; ilk ağaç ölçüdür (2.5.7). Yazılan: <klasör>/gun-<ağaç>.json
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"; import path from "node:path";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [, , K, gunler, ...agaclar] = process.argv; const d = JSON.parse(readFileSync(`${K}/durum.json`, "utf8")); const hep = {};
for (const agac of agaclar) {
  const { startTestServer, loginAdmin } = await import(`${agac}/test/helpers.mjs`); const { apiOf } = await import(`${agac}/test/banka-210-ortak.mjs`);
  const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { gorunum } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
  const ad = path.basename(agac), kop = `${K}/g-${ad}`; if (existsSync(kop)) rmSync(kop, { recursive: true }); cpSync(`${K}/data`, kop, { recursive: true });
  for (const f of readdirSync(kop, { recursive: true })) if (String(f).endsWith("-shm")) rmSync(path.join(kop, String(f)));
  const s = saat(gunler.split(",")[0]); const srv = await startTestServer({ dataDir: kop, now: s.now }); const p = islemler(apiOf(await loginAdmin(srv)), d.company); const out = {};
  for (const g of gunler.split(",")) { s.gun(g); out[g] = {}; for (const [no, o] of Object.entries(d.O)) { try { const x = (await gorunum(p, { [no]: { ...o, p: { urun: d.urun } } }, { raporlu: false }))[no]; out[g][no] = { bak: x.bakiye / 100, gec: x.gecikmis / 100, lbak: x.liste.bakiye / 100, lgec: x.liste.gecikmis / 100, kart: x.kartlar.map(k => `${k.toplam / 100}/${k.kalan / 100}`) }; } catch (e) { out[g][no] = { HATA: e.message.slice(0, 200) }; } } }
  hep[ad] = out; writeFileSync(`${K}/gun-${ad}.json`, JSON.stringify(out)); await srv.close(); rmSync(kop, { recursive: true });
}
const [olcu, ...oburleri] = Object.keys(hep);
for (const ad of oburleri) { let ayni = 0; const f = []; for (const no of Object.keys(d.O)) { const a = [], h = []; for (const g of Object.keys(hep[olcu])) { const x = hep[olcu][g][no], y = hep[ad][g][no]; if (x.HATA || y.HATA || x.bak !== y.bak || x.gec !== y.gec || x.lbak !== y.lbak || x.lgec !== y.lgec) a.push(`${g}: ${x.HATA || `${x.bak}|${x.gec}`} → ${y.HATA || `${y.bak}|${y.gec}|liste ${y.lgec}`}`); } if (a.length) f.push(`#${no} ${a.join(" ; ")}`); else ayni += 1; } console.log(`${ad}: aynı ${ayni} farklı ${f.length}`); for (const x of f.slice(0, 40)) console.log("  ", x.slice(0, 260)); }
process.exit(0);
