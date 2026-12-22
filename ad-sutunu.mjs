// MI-3: sekmeye 'Kayıt Adı' GERÇEK sütunu gelince (bugünkü + Ekle ile) programın kararları değişiyor mu? Ekleme öncesi / sonrası.
import { startTestServer, loginAdmin, gorunum, yukle, al } from "./ortak.mjs";
const { fold } = await al("server/lib/sections.mjs");
console.log("fold:", ["Kayıt Adı", "KAYIT ADI", "Kayıt adı", "KAYIT ADİ"].map(x => `${x}→${fold(x)}`).join(" | "));
const ek = n => { const d = new Date(Date.now() + n * 864e5); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };
const N = 20, dizi = f => Array.from({ length: N }, (_, i) => f(i));
const T = {
  "emlak, Mülk Sahibi DOLU": [["İLAN TARİHİ", "EMLAK TİPİ", "FİYAT", "MÜLK SAHİBİ", "TELEFON", "ADRES"], ...dizi(i => [ek(-i), "DAİRE", `${1000 + i}.000 TL`, `Örnek Sahip ${"ABCDEFGHIJKLMNOPQRST"[i]}`, `0532 101 11 ${10 + i}`, `Lale Sokak ${i + 1}`])],
  "emlak, kişi sütunu YOK": [["İLAN TARİHİ", "EMLAK TİPİ", "FİYAT", "TELEFON", "ADRES", "SÖZLEŞME BİTİŞ"], ...dizi(i => [ek(-i), "DAİRE", `${1000 + i}.000 TL`, `0532 101 11 ${10 + i}`, `Lale Sokak ${i + 1}`, ek(i % 5)])],
  "alacak listesi, Ad Soyad": [["AD SOYAD", "TELEFON", "KALAN BORÇ", "VADE"], ...dizi(i => [`Deneme Kişi${"ABCDEFGHIJKLMNOPQRST"[i]}`, `0532 101 11 ${10 + i}`, `${100 + i},00`, ek(i % 5)])],
  "araç, Plaka": [["PLAKA", "ŞOFÖR", "MUAYENE BİTİŞ"], ...dizi(i => [`34 ABC ${100 + i}`, `Deneme Soför${"ABCDEFGHIJKLMNOPQRST"[i]}`, ek(i % 5)])],
};
for (const [ad, matrix] of Object.entries(T)) {
  const sv = await startTestServer();
  try {
    const a = await loginAdmin(sv); const S = "KAYITLAR"; await yukle(a, { [S]: matrix });
    const oku = async () => {
      const i = (await a.get("/api/workspace/insight")).data.data.analysis;
      const due = (await a.get("/api/workspace/dues")).data.data;
      const cat = await a.get(`/api/report-center/run?report=tablodaki-kisiler`);
      const son = (due.deadlines || due.items || []).slice(0, 3).map(x => `${x.person || "-"}|${x.caseNo || "-"}|${x.label}`);
      const scope = i.kpis.scopes ? Object.values(i.kpis.scopes)[0] : null;
      return { kisi: i.primary.person, kimlik: i.primary.id, sektor: i.sector?.suggestion, puan: i.quality.score, denetim: i.quality.checked, bulgu: i.quality.issues.map(x => x.title), arama: i.search, vade: son, vadeAdet: (due.deadlines || []).length, kart: scope?.cards?.map(c => c.id).join(","), rapor: cat.status };
    };
    const once = await oku();
    const g = await gorunum(a);
    const son = matrix[0].at(-1);
    const e = await a.post("/api/workspace/columns/add", { tab: S, after: son, name: "Kayıt Adı" });
    const adlar = ["Deniz Manzaralı Köşe", "Toplam Yapı Dükkanı", "Bahçeli Müstakil Ev"];
    for (let i = 0; i < 3; i += 1) await a.post("/api/workspace/overrides", { sourceName: g.sourceUrl, caseKey: g.rows[i].__hofKey, field: "Kayıt Adı", value: adlar[i] });
    const sonra = await oku();
    console.log(`\n== ${ad} (sütun eklendi ${e.status}; ${N} kaydın 3'üne ad yazıldı)`);
    for (const k of Object.keys(once)) { const x = JSON.stringify(once[k]), y = JSON.stringify(sonra[k]); console.log(`   ${x === y ? "AYNI   " : "DEĞİŞTİ"} ${k}: ${x}${x === y ? "" : `\n           → ${y}`}`); }
  } finally { await sv.close(); }
}
