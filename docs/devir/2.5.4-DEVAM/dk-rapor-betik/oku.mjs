// oku.mjs <kok> <dir> <gun> <faz> [sirket (ek adres: "sirket-001&hofArchive=…")] [kilit günü]
import { ac, oku, tablo, saat, YENI, SON3, ESKI, yukle, islemler, existsSync } from "./ortak.mjs";
const [kok, dir, gun = "2026-12-20", faz = "0", company = "sirket-001", kilit = ""] = process.argv.slice(2); const root = { yeni: YENI, eski: ESKI, son3: SON3 }[kok];
const S = saat(gun); const side = await ac(root, dir, S.now); const f = `${dir}/C-${company.split("&")[0]}.json`; const C = yukle(existsSync(f) ? f : `${dir}/C.json`);
if (kilit) { await islemler(side.api, company).kilit(kilit); console.log("kilit", kilit); }
tablo(`${kok} okur ${company}`, await oku(side, C, company), C, Number(faz)); await side.kapat();
