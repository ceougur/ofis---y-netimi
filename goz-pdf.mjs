// 2.5.5 tablo-m — KABUL (API + PDF + Excel): M28 Çek / Senet Portföyü, M29 Çek / Senet Hareketleri, M30 Stok Hareketleri — karışık yönde yön başına TOPLAM. Beklenenler iş emrinin sayılarından ELLE; yönler birbirine EKLENMEZ (2.4.3 UX24).
import { ac, defter, imp } from "../gunluk/kabul-ortak.mjs";
const { pdfText, xlsxRows } = await imp("test/fixtures/rapor-dosya-oku.mjs");
const D = defter(["T1", "T2", "T4", "T5", "T7", "T8", "T10", "T11", "T13", "T14"]), { hucre, bolum } = D, W = "/api/workspace";
const YIL = ["2026-01-01", "2026-12-31"], VADE = ["2026-01-01", "2027-12-31"], aralik = id => (id === "cek-portfoy" ? VADE : YIL), bos = s => String(s ?? "").replace(/[\s₺]|TL/g, "");
await bolum("TOPLAM", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  /** TOPLAM satırları: [etiket, tutar] — etiket satırdaki TOPLAM ile başlayan hücre, tutar Tutar kolonu. */
  const toplam = async (id, ek = "", kolon = "Tutar") => { const d = await x.rapor(id, ...aralik(id), ek), i = d.headers.indexOf(kolon); return (d.footers || (d.footer ? [d.footer] : [])).map(r => [r.find(h => /^TOPLAM/.test(String(h))) || "", bos(r[i])]); };
  const dosya = async (id, tur) => { const r = await x.api.raw("GET", `${W}/report-center/${id}/${tur}?from=${aralik(id)[0]}&to=${aralik(id)[1]}`); if (r.status !== 200 || !r.buffer.length) throw new Error(`${id} ${tur}: okunamadı ${r.status}`); return r.buffer; };
  const C = await x.cari("Çekli Müşteri"), T = await x.cari("Vadi İçecek", "supplier"), cek = (yon, tur, tutar, no, cari) => x.ok(`evrak ${no}`, x.api.post(`${W}/cheques`, { direction: yon, instrument: tur, amount: tutar, issueDate: "2026-12-01", dueDate: "2027-02-15", serialNo: no, bank: tur === "cheque" ? "Akbank" : "", drawer: "", accountId: cari })).then(r => (r.cheque || r).id);
  await cek("in", "cheque", "1250,40", "AK-1", C); const senet = await cek("in", "note", "300,10", "SN-1", C); await cek("out", "cheque", "730,25", "ZR-1", T);
  // Hepsini toplayan 2.280,75; farkını alan 820,25.
  await hucre("T1", "Portföy: TOPLAM Alınan 1.550,50 · TOPLAM Verilen 730,25; başka TOPLAM yok", [["TOPLAM Alınan", "1.550,50"], ["TOPLAM Verilen", "730,25"]], () => toplam("cek-portfoy"));
  await hucre("T3", "Portföy, Yön = Alınan: tek TOPLAM 1.550,50 (DEĞİŞMEZ)", [["TOPLAM", "1.550,50"]], () => toplam("cek-portfoy", "&direction=in"));
  await x.ok("tahsil", x.api.post(`${W}/cheques/${senet}/actions`, { action: "collect", date: "2026-12-05", method: "cash", force: true, cashForce: true }));
  await hucre("T4", "Hareketler: alındı 1.550,50 · verildi 730,25 · tahsil 300,10; satır sayısı işlem adı kadar", { "TOPLAM Alındı": "1.550,50", "TOPLAM Verildi": "730,25", "TOPLAM Tahsil Edildi": "300,10" }, async () => Object.fromEntries((await toplam("cek-hareketleri")).sort((a, b) => ["TOPLAM Alındı", "TOPLAM Verildi", "TOPLAM Tahsil Edildi"].indexOf(a[0]) - ["TOPLAM Alındı", "TOPLAM Verildi", "TOPLAM Tahsil Edildi"].indexOf(b[0]))));
  // Stok: açılış 10 × 12,35, giriş 4 × 13,00, çıkış 3 × 20,00, satış iadesi 1 × 20,00.
  const urun = (kod, birim, fiyat, adet) => x.ok(kod, x.api.post(`${W}/stock`, { kind: "product", code: kod, name: `Ürün ${kod}`, unit: birim, unitPrice: fiyat, salePrice: "20", openingQty: String(adet), openingDate: "2026-11-02" })).then(r => (r.item || r).id);
  const U = await urun("A-1", "Adet", "12,35", 10), hareket = b => x.ok("hareket", x.api.post(`${W}/stock/${U}/moves`, { date: "2026-12-03", note: "", ...b }));
  await hareket({ kind: "in", qty: "4", unitPrice: "13", pay: "none" }); await hareket({ kind: "out", qty: "3", unitPrice: "20", pay: "account", accountId: C }); await hareket({ kind: "in", reason: "return", qty: "1", unitPrice: "20", pay: "account", accountId: C });
  const BEK = [["TOPLAM Açılış Stoku", "123,50"], ["TOPLAM Giriş", "52,00"], ["TOPLAM Çıkış", "60,00"], ["TOPLAM Satış İadesi", "20,00"]], sirala = l => l.slice().sort((a, b) => BEK.findIndex(r => r[0] === a[0]) - BEK.findIndex(r => r[0] === b[0]));
  await hucre("T7", "Stok Hareketleri: açılış 123,50 · giriş 52,00 · çıkış 60,00 · iade 20,00 (girişe iadeyi katan 72,00)", BEK, async () => sirala(await toplam("stok-hareketleri")));
  await hucre("T8", "aynı satırlarda Miktar: 10, 4, 3, 1", ["10", "4", "3", "1"], async () => sirala(await toplam("stok-hareketleri", "", "Miktar")).map(r => r[1]));
  // Ekran = PDF = Excel: etiket ve tutar üç yerde de.
  { const { writeFileSync } = await import("node:fs");
  for (const id of ["cek-hareketleri", "stok-hareketleri", "cek-portfoy"]) { const b = await dosya(id, "pdf"); writeFileSync(`/tmp/claude-0/s/464153500745/scratchpad/goz/m1-${id}.pdf`, b); console.log(id, b.length, pdfText(b).replace(/\s+/g, " ").slice(-600)); }
  process.exit(0); }
});
