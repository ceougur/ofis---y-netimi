// hiz-yenile.mjs'in küçük denemesi için devredilmiş 002 verisi (yalnız betik sınaması; ölçüm değildir)
import fs from "node:fs"; const [dir] = process.argv.slice(2); fs.mkdirSync(`${dir}/data`, { recursive: true }); fs.mkdirSync(`${dir}/backups`, { recursive: true });
const { ac } = await import("/root/destek-ortam/254-hazirlik/dalga2/yenile/ortak-y.mjs");
const d = await ac("2026-01-02", { dizin: { dataDir: `${dir}/data`, backupDir: `${dir}/backups` } }); await d.sirket("Hız Deneme"); d.gun("2026-12-10");
const C = await d.cari("Deneme Cari"); await d.kayit(C, "debt", 640, "2026-12-10"); d.gun("2027-01-08"); await d.devir(); fs.writeFileSync(`${dir}/sirket.txt`, d.co()); await d.kapat(); console.log("hazır", d.co()); process.exit(0);
