// ikinci.mjs <dir>: 002 şirketi açar, orada AYNI sınıfları kurar; 001'de fazladan bir cari farkı yok
import { ac, kur, oku, tablo, saat, YENI, yukle, kaydet, islemler } from "./ortak.mjs";
const [dir] = process.argv.slice(2); const S = saat("2026-12-20"); const side = await ac(YENI, dir, S.now);
const r = await side.api.post("/api/companies", { name: "İkinci Şirket", select: false }); const id = r.data.company?.id || r.data.id; console.log("002", r.status, id);
const { C, sorun } = await kur(side, S, id); console.log("SORUN", JSON.stringify(sorun)); const x = islemler(side.api, id); await x.fatura(C["F1 Vadesi Geçmiş"].id, "2026-12-10", 1, { rest: "open" }, { fiyat: 77, vade: "2026-12-12" }); C["F1 Vadesi Geçmiş"].b = [67700, 67700];
kaydet(`${dir}/C-${id}.json`, C); tablo("002", await oku(side, C, id), C, 0); tablo("001", await oku(side, yukle(`${dir}/C.json`)), yukle(`${dir}/C.json`), 0); await side.kapat();
