import { ac, oku, tablo, saat, YENI, SON3, ESKI, yukle } from "./ortak.mjs";
const [kok, dir, gun = "2026-12-20", faz = "0"] = process.argv.slice(2); const root = { yeni: YENI, eski: ESKI, son3: SON3 }[kok];
const S = saat(gun); const side = await ac(root, dir, S.now); const C = yukle(`${dir}/C.json`);
tablo(`${kok} okur`, await oku(side, C), C, Number(faz)); await side.kapat();
