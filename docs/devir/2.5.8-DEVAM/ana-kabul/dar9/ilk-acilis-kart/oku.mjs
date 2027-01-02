// node oku.mjs <AĞAÇ> <uret klasörü> <çıktı.json>: kopyayı açar; ilk okuma, yeniden açılış, ertesi gün, 20 Şubat
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os"; import path from "node:path";
import { ac, fark, islem } from "./ortak.mjs";
const [kok, src, cikti] = process.argv.slice(2);
const { ikinci, O, g1, g2, g3, gunler = ["2026-12-20", "2026-12-21", "2027-02-20"] } = JSON.parse(readFileSync(`${src}/O.json`));
const data = path.join(mkdtempSync(path.join(os.tmpdir(), "oku-")), "data");
cpSync(`${src}/data`, data, { recursive: true });
const okuHep = async x => ({ ...(await islem(x.api).oku(O.filter(o => !o.s2))), ...(await islem(x.api, ikinci).oku(O.filter(o => o.s2))) });
const t0 = Date.now();
let x = await ac(kok, { dataDir: data, gun: gunler[0] });
const t1 = Date.now();
const ilk = await okuHep(x), tekrar = await okuHep(x);
const mut = []; for (const s of ["", ikinci]) { const p = islem(x.api, s); const m = await p.X(x.api.get(p.w("ledger/integrity"))); mut.push(m.ok); if (!m.ok) console.log("MUTABAKAT", s, JSON.stringify(m.checks.filter(c => c.ok === false)).slice(0, 600)); }
await x.server.close();
x = await ac(kok, { dataDir: data, gun: gunler[0] });
const yeniden = await okuHep(x);
x.s.gun(gunler[1]); const ertesi = await okuHep(x);
x.s.gun(gunler[2]); const subat = await okuHep(x);
await x.server.close();
rmSync(path.dirname(data), { recursive: true, force: true });
writeFileSync(cikti, JSON.stringify({ ilk, tekrar, yeniden, ertesi, subat }));
console.log(`açılış ${t1 - t0} ms, mutabakat ${mut}`);
const yaz = (ad, a, b) => { const f = fark(a, b); console.log(`${ad}: ${f.length} fark`); for (const [no, k, e, y] of f.slice(0, 8)) console.log("  ", no, k, JSON.stringify(e)?.slice(0, 260), "→", JSON.stringify(y)?.slice(0, 260)); };
yaz("ilk ↔ tekrar", ilk, tekrar); yaz("ilk ↔ yeniden açılış", ilk, yeniden);
const sade = z => Object.fromEntries(Object.entries(z).map(([no, v]) => [no, { bakiye: v.bakiye, gecikmis: v.gecikmis, liste: v.liste }]));
yaz("üreten ↔ ilk (20.12)", sade(g1), sade(ilk)); yaz("üreten ↔ ertesi (21.12)", sade(g2), sade(ertesi)); yaz("üreten ↔ şubat", sade(g3), sade(subat));
