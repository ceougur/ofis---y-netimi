// Excel ön izlemesinde sütunun türü: aynı satırlar, iki sürüm (yalnız okuma, dosya yazmaz)
const kokler = { "2.5.3": "/root/destek-ortam/ana-yk/son3", "2.5.4": "/root/destek-ortam/ana-yk/rest-dene" };
const tipler = ["Satılık Daire", "Kiralık Dükkân", "Satılık Arsa", "Kiralık Daire", "Satılık Villa", "Devren Dükkân"];
const adlar = ["Deniz Yapı", "Ada Market", "Bora Elektrik", "Cem Kaya", "Ela Demir", "Fatih Ak"];
const uret = n => Array.from({ length: n }, (_, i) => ({ "Emlak Tipi": tipler[i % 6], "Müşteri": `${adlar[i % 6]}${n > 6 ? " " + (i + 1) : ""}`, "Telefon": `0500 111 22 ${String(10 + i)}`, "Fiyat": 1000000 + i * 25000, "Açıklama": i % 2 ? "Köşe başı" : "Deniz manzaralı" }));
const kolonlar = ["Emlak Tipi", "Müşteri", "Telefon", "Fiyat", "Açıklama"];
for (const [ad, kok] of Object.entries(kokler)) {
  const m = await import(`${kok}/server/lib/insight/columns.mjs`);
  for (const n of [2, 3, 6, 12, 20]) {
    const r = m.analyzeColumns(uret(n), kolonlar);
    const liste = Array.isArray(r) ? r : (r.columns || Object.values(r));
    console.log(ad, n, "satır ·", liste.slice(0, 5).map(c => `${c.column || c.name || c.header}: ${c.role || c.kind || c.type}/${c.level || c.confidence || ""}`).join(" · "));
  }
}
