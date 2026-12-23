// a.mjs: yeni kodla veri kur, oku; kopyasını eski kodla oku (ayrı süreç: a-oku.mjs)
import { ac, kur, oku, tablo, saat, YENI, SON3, ESKI, kaydet } from "./ortak.mjs";
const [kok, dir] = process.argv.slice(2); const root = { yeni: YENI, eski: ESKI, son3: SON3 }[kok];
const S = saat("2026-12-20"); const side = await ac(root, dir, S.now);
const { C, sorun } = await kur(side, S); console.log("SORUN", JSON.stringify(sorun, null, 1));
tablo(`${kok} kurar ve okur`, await oku(side, C), C, 0);
const x = (await import("./ortak.mjs")).islemler(side.api, "sirket-001"); try { await x.mutabakat("m"); console.log("mutabakat tamam"); } catch (e) { console.log(String(e.message).slice(0, 700)); }
kaydet(`${dir}/C.json`, C); await side.kapat();
