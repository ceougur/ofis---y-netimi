// Ana oturumun kendi denetimi (2.5.4 ilk dalga hazırlığı): iki iddia bugünkü programın gerçek işlevleriyle yeniden üretilir.
// (1) EH-2: kayıt satırına boş hücreler kaynağın sırasıyla yazılsa bile kişi sütunu SATICI'ya döner mi? (2) alici.mjs yurt dışı numaraları ne yapıyor?
const KOK = process.env.KOK || "/root/destek-ortam/ana-yk/son3";
const { analyzeColumns, primaryColumns } = await import(`${KOK}/server/lib/insight/columns.mjs`);
const { waNumber, e164Of } = await import(`${KOK}/server/lib/whatsapp/alici.mjs`);
const alici = ["Ayşe Yılmaz", "Mehmet Kaya", "Fatma Demir", "Ali Çelik"], satici = ["Hasan Şahin", "Zeynep Arslan", "Murat Doğan", "Elif Koç"];
const kaynak = alici.map((a, i) => ({ "TARİH": `0${i + 1}.12.2026`, "ALICI": a, "SATICI": satici[i], "TUTAR": String(1000 * (i + 1)) }));
const kisi = rows => { const cols = [...new Set(rows.flatMap(r => Object.keys(r)))]; const out = analyzeColumns(rows, cols); const list = Array.isArray(out) ? out : out.columns || out.analyses; return primaryColumns(list).person; };
const eksik = { "SATICI": "Kemal Aydın", "TUTAR": "5000" };
const sirali = { "TARİH": "", "ALICI": "", "SATICI": "Kemal Aydın", "TUTAR": "5000" };
console.log("yalnız kaynak satırlar            →", kisi(kaynak));
console.log("bugünkü yazım (eksik alanlar yok) →", kisi([...kaynak, eksik]), "· kayıt başta:", kisi([eksik, ...kaynak]));
console.log("planın düzeltmesi (sıra + boşlar) →", kisi([...kaynak, sirali]), "· kayıt başta:", kisi([sirali, ...kaynak]));
for (const t of ["+53 5 123 45 67", "+51 987 654 321", "+56 9 8765 4321", "+47 912 34 567", "+45 20 12 34 56", "+49 1512 3456789", "0049 1512 3456789", "+90 500 111 22 33", "0500 111 22 33", "+0500 111 22 33"]) {
  const w = waNumber(t), e = e164Of(t);
  console.log(t.padEnd(20), "→ wa.me", w.wa.padEnd(14), w.valid ? "GEÇERLİ" : `geçersiz (${w.reason})`, "· Business", e.valid ? e.e164 : `geçersiz (${e.reason})`);
}
