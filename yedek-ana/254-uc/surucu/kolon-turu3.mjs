const tipler = ["Satılık Daire", "Kiralık Dükkân", "Satılık Arsa", "Kiralık Daire", "Satılık Villa", "Devren Dükkân", "Satılık Tarla", "Kiralık Ofis"];
const adlar = ["Deniz Yapı", "Ada Market", "Bora Elektrik", "Cem Kaya", "Ela Demir", "Fatih Ak"];
for (const [sur, kok] of [["2.5.3", "/root/destek-ortam/ana-yk/son3"], ["2.5.4", "/root/destek-ortam/ana-yk/rest-dene"]]) {
  const m = await import(`${kok}/server/lib/insight/columns.mjs`);
  for (const n of [10, 20, 40, 60, 100, 300, 1000]) {
    const rows = Array.from({ length: n }, (_, i) => ({ "Emlak Tipi": tipler[i % 8], "Müşteri": `${adlar[i % 6]} ${"ABCDEFGHIJKLMNOPRSTUVYZ"[i % 23]}${"aeiou"[Math.floor(i / 23) % 5]}l`, "Fiyat": 1000000 + i * 25000 }));
    const r = m.analyzeColumns(rows, ["Emlak Tipi", "Müşteri", "Fiyat"]);
    const p = m.primaryColumns(r);
    const p2 = m.primaryColumns(m.analyzeColumns(rows.map(({ "Müşteri": _, ...x }) => x), ["Emlak Tipi", "Fiyat"]));
    console.log(sur, String(n).padStart(4), "satır · Emlak Tipi:", r[0].role, r[0].confidence, "· kayıt adı sütunu:", p.person, "· Müşteri sütunu yokken:", p2.person);
  }
}
