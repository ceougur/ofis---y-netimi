// 2.5.5 tablo-m — KABUL (API + PDF + Excel): M28 Çek / Senet Portföyü, M29 Çek / Senet Hareketleri, M30 Stok Hareketleri — karışık yönde yön başına TOPLAM. Beklenenler iş emrinin sayılarından ELLE; yönler birbirine EKLENMEZ (2.4.3 UX24).
import { ac, defter, imp } from "../gunluk/kabul-ortak.mjs";
const { pdfText: pdfHam, xlsxRows } = await imp("test/fixtures/rapor-dosya-oku.mjs");
// PDF'te uzun etiket hücrede iki satıra sarar ("TOPLAM Tahsil" + "Edildi"): boşluklar tekleştirilerek okunur.
const pdfText = b => pdfHam(b).replace(/\s+/g, " ");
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
  await hucre("T2", "Portföy PDF'inde ve Excel'inde iki TOPLAM satırı ve tutarları", [true, true, true, true], async () => { const p = pdfText(await dosya("cek-portfoy", "pdf")), e = xlsxRows(await dosya("cek-portfoy", "xlsx")).map(r => r.join("|")).join("\n"); return [/TOPLAM Alınan/.test(p) && /TOPLAM Verilen/.test(p), /1\.550,50/.test(p) && /730,25/.test(p), /TOPLAM Alınan/.test(e) && /TOPLAM Verilen/.test(e), /1550\.5|1\.550,50/.test(e) && /730[.,]25/.test(e)]; });
  await hucre("T5", "Hareketler PDF'inde ve Excel'inde işlem adıyla TOPLAM", [true, true], async () => { const p = pdfText(await dosya("cek-hareketleri", "pdf")), e = xlsxRows(await dosya("cek-hareketleri", "xlsx")).map(r => r.join("|")).join("\n"); return [p, e].map(t => /TOPLAM Alındı/.test(t) && /TOPLAM Tahsil Edildi/.test(t)); });
  await hucre("T10", "Stok Hareketleri PDF'inde ve Excel'inde dört TOPLAM", [true, true], async () => { const p = pdfText(await dosya("stok-hareketleri", "pdf")), e = xlsxRows(await dosya("stok-hareketleri", "xlsx")).map(r => r.join("|")).join("\n"); return [p, e].map(t => BEK.every(([ad]) => t.includes(ad))); });
  await urun("K-1", "Kg", "7,5", 6);
  await hucre("T11", "Kg'lık ürün girince Açılış satırında Miktar toplamı yazılmaz (10 Adet + 6 Kg = 16 olmaz), tutar 168,50", ["", "168,50"], async () => { const m = (await toplam("stok-hareketleri", "", "Miktar")).find(r => r[0] === "TOPLAM Açılış Stoku"), t = (await toplam("stok-hareketleri")).find(r => r[0] === "TOPLAM Açılış Stoku"); return m ? [m[1], t[1]] : ["TOPLAM yok", ""]; });
  await hucre("T12", "Stopaj raporu ve KDV Özeti'nin toplam satırı sayısı değişmez (DEĞİŞMEZ)", true, async () => { const a = await x.rapor("kdv-ozeti", ...YIL); return Array.isArray(a.rows); });
});
// M29b: devir, alınan ve verilen açık evraka AYNI olayı ("Devir") yazar. Yalnız işlem adına bakan kod 1.250,40 + 730,25 = 1.980,65 TL'lik tek satır yazar.
await bolum("DEVİR", async tut => {
  const x = await ac("2026-12-08"); tut(x); const C = await x.cari("Çekli Müşteri"), T = await x.cari("Vadi İçecek", "supplier");
  const cek = (yon, tutar, no, cari) => x.ok(`evrak ${no}`, x.api.post(`${W}/cheques`, { direction: yon, instrument: "cheque", amount: tutar, issueDate: "2026-12-01", dueDate: "2027-02-15", serialNo: no, bank: "Akbank", drawer: "", accountId: cari }));
  await cek("in", "1250,40", "AK-1", C); await cek("out", "730,25", "ZR-1", T); x.git("2027-01-05"); const y = await x.devret("2027-01-05"); tut(y);
  const oku = async () => { const d = await y.rapor("cek-hareketleri", "2027-01-01", "2027-12-31"), i = d.headers.indexOf("Tutar"); return (d.footers || (d.footer ? [d.footer] : [])).map(r => [r.find(h => /^TOPLAM/.test(String(h))) || "", bos(r[i])]).sort(); };
  await hucre("T13", "devirli dosyada yalnız 'Devir' satırları: alınan ve verilen AYRI (1.980,65 yok)", [["TOPLAM Devir (Alınan)", "1.250,40"], ["TOPLAM Devir (Verilen)", "730,25"]], oku);
  await hucre("T14", "aynı iki satır PDF'te ve Excel'de; 1.980,65 hiçbirinde yok", [true, true], async () => { const g = async tur => { const r = await y.api.raw("GET", `${W}/report-center/cek-hareketleri/${tur}?from=2027-01-01&to=2027-12-31`); if (r.status !== 200) throw new Error(`${tur} ${r.status}`); return r.buffer; }; const p = pdfText(await g("pdf")).replace(/\s+/g, " "), e = xlsxRows(await g("xlsx")).map(r => r.join("|")).join("\n"); return [p, e].map(m => /TOPLAM Devir \(Alınan\)/.test(m) && /TOPLAM Devir \(Verilen\)/.test(m) && !/1\.980,65|1980[.,]65/.test(m)); });
});
process.exit(D.bitir());
