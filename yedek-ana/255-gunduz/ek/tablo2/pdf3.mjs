// Bulgu 3 (PDF toplam etiketi) ve bulgu 6 (Büyük Defter genişliği) — tablo-255 üzerinde, denetçinin 'zengin' verisiyle.
import { sunucu, api, kopya, tarayici, ekran, RC, impW } from "./ortak.mjs";
const { pdfText } = await impW("test/fixtures/rapor-dosya-oku.mjs");
const { app, base } = await sunucu(kopya("zengin", "pdf3")); const a = await api(base); const L = (...x) => console.log(...x.map(v => typeof v === "string" ? v : JSON.stringify(v)));
for (const id of ["stok-hareketleri", "cek-hareketleri", "cek-portfoy"]) {
  const y = await a.raw("GET", `/api/workspace/report-center/${id}/pdf?from=2026-01-01&to=2026-12-31`); if (y.status !== 200) { L(id, "DURUM", y.status, y.data); continue; } const r = y.buffer;
  const t = (await pdfText(r)).replace(/\s+/g, " ");
  L(id, "|", [...t.matchAll(/TOPLAM.{0,34}/g)].map(m => m[0].trim()).join(" ¦ "));
}
const b = await tarayici();
for (const [w, h] of [[1366, 768], [1440, 900], [1600, 900]]) {
  const e = await ekran(b, base, app, { w, h, dir: "pdf3" }); await e.ac("buyuk-defter");
  L(`${w}`, await e.page.evaluate(r => { const x = document.querySelector(`${r} .hof-rc-table`); const k = x.getBoundingClientRect(); return { tasma: x.scrollWidth - x.clientWidth, sutun: [...x.querySelectorAll("thead th")].map(t => [t.innerText.trim(), Math.round(t.getBoundingClientRect().width), Math.round(t.getBoundingClientRect().right - k.right)]) }; }, RC));
  await e.resim(`bd-${w}`);
}
await b.close(); await app.close();
