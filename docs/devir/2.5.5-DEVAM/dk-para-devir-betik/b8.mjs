// D1: devrin yazdığı her şey eski ↔ yeni kodda aynı mı: aynı işlemler, döküm (kimlikler ada göre normalleştirilir). Çıktı dosyaya; dışarıda diff.
import { sirket } from "./b3.mjs"; import * as x from "./ortak.mjs"; import fs from "node:fs"; import path from "node:path";
const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, parcaliFatura, taksitliFatura, kart, taksite, tahsilat, faturaya, iade, cek, dagit, once, elle, supheli, borcYaz, alis, odeme, borcKarti, kartiKapat } = ik;
const H = {
  A: [taksitliFatura("01.12", 600, 3, "10.01"), taksite("10.12", 0, 3, 200), once(iade("03.01", 0, 100))],
  B: [parcaliFatura("01.11", 1000, "15.01"), supheli("10.12", 600), once(faturaya("03.01", 0, 300)), tahsilat("20.12", 150)],
  C: [alis("01.12", 500), fatura("05.12", 300, "20.01"), tahsilat("20.12", 100), odeme("21.12", 700)],
  D: [borcYaz("01.12", 250, "20.01"), kart("02.12", 3, 100, "05.01"), cek("22.12", 120, "20.02"), taksite("20.12", 0, 3, 100)],
  E: [borcYaz("01.12", 600), borcKarti("02.12", "02.12", 600, 3, "10.01"), supheli("09.12", 250), kartiKapat("15.12", 0)],
};
await sirket("D1", H, { sonra: async ({ dosya, oz }) => {
  const d = path.dirname(dosya); const bul = k => { const r = []; const git = q => { for (const e of fs.readdirSync(q, { withFileTypes: true })) { const f = path.join(q, e.name); if (e.isDirectory()) git(f); else r.push(f); } }; git(k); return r; };
  const dosyalar = bul(d); console.log(dosyalar.map(f => path.relative(d, f)).filter(f => !/wal|shm/.test(f)).join("\n"));
  const harita = new Map(); const norm = t => t.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, m => harita.get(m) || (harita.set(m, `U${harita.size}`), harita.get(m))).replace(/ev-[0-9a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/g, "EV").replace(/devir-2026-[0-9a-f]{8}/g, "RUN").replace(/20\d\d-\d\d-\d\dT[\d:.]+Z/g, "T");
  const jr = JSON.parse(fs.readFileSync(path.join(d, "arsiv/2026/devir-raporu.json"), "utf8")); fs.writeFileSync(`/root/destek-ortam/dk-para-devir/rapor-${x.kok.includes("eski") ? "eski" : "yeni"}.json`, norm(JSON.stringify(jr, null, 1)));
  const out = [];
  for (const f of [dosya, ...dosyalar.filter(q => /arsiv.*\.sqlite$/.test(q))]) { const db = new (await import("node:sqlite")).DatabaseSync(f, { readOnly: true });
    for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()) { if (["devir_history", "sessions", "ledger_snapshot_runs", "schema_migrations"].includes(name)) continue; const rows = db.prepare(`SELECT * FROM "${name}" `).all(); for (const r of rows) out.push(`${path.basename(f)}|${name}|${norm(JSON.stringify(r))}`); }
    db.close(); }
  fs.writeFileSync(`/root/destek-ortam/dk-para-devir/d1-${x.kok.includes("eski") ? "eski" : "yeni"}.txt`, out.join("\n")); console.log(await oz(), out.length);
} });
process.exit(0);
