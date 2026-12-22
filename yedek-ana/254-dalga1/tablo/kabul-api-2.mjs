// KABUL 2/4 — MI-3 kaydın adı (API). Koş: kos.sh tablo kabul-api-2.mjs [--bugun]
import { bolum, hucre, bitir, createUser, iste, yukle, hazirla, kayit, duz, duzelt, sil, sirala, satir, gorunum, ekranSira, formu, excel, raporSira, kisi, ozet, farklar, gun, sheets, sheetsBagla, esitle, j } from "./ortak.mjs";
const S = "SATILIK", AD = "Kayıt Adı", H = [..."ABCDEFGHIJKLMNOPQRST"], ADLAR = ["Deniz Manzaralı", "Toplam Yapı Dükkanı", "Bahçeli Ev"];
const E = ["TARİH", "TİP", "ADRES", "TELEFON", "BİTİŞ"];
const T = { emlak: [E, ...H.map((h, i) => [gun(-i), "DAİRE", `Lale Sokak ${i + 1}`, `0500 101 11 ${10 + i}`, gun(i % 5)])],
  sahipli: [["MÜLK SAHİBİ", "TELEFON", "VADE", "BORÇ"], ...H.map((h, i) => [`Kişi${h} Soy${h}`, `0500 101 11 ${10 + i}`, gun(i % 5), `${i + 1}00,00`])],
  arac: [["PLAKA", "ŞOFÖR", "MUAYENE BİTİŞ", "BORÇ"], ...H.map((h, i) => [`34 ABC ${100 + i}`, `Şoför${h} Bir`, gun(i % 5), `${i + 1}00,00`])],
  adsoyad: [["ADI", "SOYADI", "VADE", "BORÇ"], ...H.map((h, i) => [`Deneme${h}`, `Soyad${h}`, gun(i % 5), `${i + 1}00,00`])] };
const adVer = async (a, n = 3, c = a) => { const v = await gorunum(a); const d = []; for (let i = 0; i < n; i += 1) d.push((await duz(c, v.rows[i].__hofKey, AD, ADLAR[i])).status); return d; };
const adlar = async (a, n = 4) => (await gorunum(a)).rows.slice(0, n).map(r => r[AD] || null);
const benzer = l => l.filter(x => x.toLocaleLowerCase("tr-TR") === "kayıt adı");

await bolum(["40", "41", "42", "43", "44", "45"], async (a, sv) => {
  const p = await createUser(sv, a, { username: "personel1" }); await yukle(a, { [S]: T.emlak });
  const f = await formu(p, S);
  hucre("40", "hiç ad yokken form yanıtı kutunun alanını verir (name), sütun listesinde yok; tabloda sütun görünmez", [AD, E, E], [f.name, f.columns, await ekranSira(a, S)]);
  const k = await kayit(p, S, { [AD]: "Köşe Portföy", TİP: "VİLLA" });
  const x = await satir(a, r => r.__hofKey === k.caseKey), f2 = await formu(p, S);
  hucre("41", "personel ilk adı formdan yazar: sütun tabloda en sonda, formda ikinci kez çıkmaz", ["Köşe Portföy", [...E, AD], AD, E], [x[AD], await ekranSira(a, S), f2.name, f2.columns]);
  const y = await satir(a, r => r.ADRES === "Lale Sokak 2"), d = await duz(p, y.__hofKey, AD, "Bahçeli Ev"), e = await p.post("/api/workspace/columns/add", { tab: S, after: "TİP", name: "DENEME" });
  hucre("42", "DEĞİŞMEZ personel karttan ad yazar (200), '+ Ekle' ona 403", [200, "Bahçeli Ev", 403], [d.status, (await satir(a, r => r.__hofKey === y.__hofKey))[AD], e.status]);
  const X = await excel(a, S), n = X[0].indexOf(AD);
  hucre("43", "Excel'e Aktar ve 'Tablo Verisi': sütun en sonda, değerler kendi satırında", [[...E, AD], ["Köşe Portföy", "", "Bahçeli Ev"], [...E, AD]], [X[0], [1, 2, 3].map(i => X[i][n] ?? ""), await raporSira(a, S)]);
  const uz = [(await duz(a, y.__hofKey, AD, "U".repeat(80))).status, (await duz(a, y.__hofKey, AD, "U".repeat(81))).status, (await a.post("/api/workspace/records", { sheet: S, values: { [AD]: "U".repeat(81), TİP: "ARSA" } })).status];
  hucre("44", "80 karakter olur, 81 karakter reddedilir (karttan ve formdan)", [200, 400, 400, 80], [...uz, (await satir(a, r => r.__hofKey === y.__hofKey))[AD].length]);
  await duzelt(a, y.__hofKey, AD, "");
  hucre("45", "DEĞİŞMEZ ad silinince hücre boş, öbür kaydın adı durur", ["", "Köşe Portföy"], [(await satir(a, r => r.__hofKey === y.__hofKey))[AD] || "", (await satir(a, r => r.__hofKey === k.caseKey))[AD]]);
});
let n = 46; for (const t of ["emlak", "sahipli", "arac", "adsoyad"]) { const no = String(n++); await bolum([no], async a => {
  await yukle(a, { [S]: T[t] }); const once = await ozet(a); await adVer(a);
  hucre(no, `${t}: 20 kaydın 3'üne ad (biri 'Toplam Yapı Dükkanı'): adlar görünür; kişi, puan, takvim, üç rapor ve öbür hücreler birebir`, [[...ADLAR, null], [], T[t].slice(1, 4)], [await adlar(a), farklar(once, await ozet(a)), (await gorunum(a)).rows.slice(0, 3).map(r => T[t][0].map(c => r[c]))]);
}); }
await bolum(["50", "51"], async a => {
  const B = ["KAYIT ADI", "TARİH", "ADRES"]; await yukle(a, { [S]: [B, ["Portföy 1", gun(-1), "Lale 1"], ["Portföy 2", gun(-2), "Lale 2"]] });
  const f = await formu(a, S); await duzelt(a, (await gorunum(a)).rows[0].__hofKey, AD, "YENİ"); const x = (await gorunum(a)).rows[0];
  hucre("50", "Excel'in kendi KAYIT ADI sütunu: ikinci sütun açılmaz, kutu ve kart onu yazar", ["KAYIT ADI", ["TARİH", "ADRES"], B, "YENİ"], [f.name, f.columns, await ekranSira(a, S), x["KAYIT ADI"]]);
  const k = await kayit(a, S, { [AD]: "Formdan", ADRES: "Lale 3" }); await duzelt(a, k.caseKey, AD, "Karttan");
  hucre("51", "aynı tabloda elle eklenen kayda formdan ve karttan ad: yine tek sütun", [B, "Karttan"], [await ekranSira(a, S), (await satir(a, r => r.__hofKey === k.caseKey))["KAYIT ADI"]]);
});
await bolum(["52"], async a => {
  const B = ["KAYIT ADI", "ADI", "SOYADI", "TARİH"]; await yukle(a, { [S]: [B, ["Portföy 1", "Ali", "Örnek", gun(-1)], ["Portföy 2", "Oya", "Deneme", gun(-2)]] });
  await duzelt(a, (await gorunum(a)).rows[0].__hofKey, AD, "YENİ"); const x = (await gorunum(a)).rows[0];
  hucre("52", "KAYIT ADI + ADI birlikte: ad KAYIT ADI'na yazılır, ADI değişmez, tek sütun", [B, "YENİ", "Ali"], [await ekranSira(a, S), x["KAYIT ADI"], x.ADI]);
});
await bolum(["53"], async a => {
  await yukle(a, { [S]: [["DOSYA NO", ...E], ...T.emlak.slice(1, 5).map((r, i) => [`2026/${i + 1}`, ...r])] }); await duzelt(a, "2026/1", AD, "Köşe Portföy"); const k = await kayit(a, S, { [AD]: "Elle Eklenen", TİP: "ARSA" });
  await yukle(a, { [S]: [["DOSYA NO", ...E, "KAYIT ADI"], ...T.emlak.slice(1, 5).map((r, i) => [`2026/${i + 1}`, ...r, `Portföy ${i + 1}`])] }); const v = await gorunum(a), al = q => v.rows.find(r => r.__hofKey === q)?.["KAYIT ADI"];
  hucre("53", "ad önce yazılmış, sonra Excel'e KAYIT ADI gelmiş: tek sütun, yazılan adlar durur", [["KAYIT ADI"], "Köşe Portföy", "Portföy 2", "Elle Eklenen"], [benzer(await ekranSira(a, S)), al("2026/1"), al("2026/2"), al(k.caseKey)]);
});
await bolum(["54", "55"], async a => {
  await yukle(a, { [S]: T.arac }); const once = await ozet(a); await adVer(a); const bas = (await excel(a, S))[0], X = [bas, ...(await gorunum(a)).rows.map(r => bas.map(c => r[c] ?? ""))]; // başlık dosyadan, değerler ekrandaki metinle (tarayıcı da biçimli metni okur)
  await yukle(a, { [S]: X }); hucre("54", "Excel'e Aktar → aynı sayfaya 'Yerine Koy': adlar durur; kişi, puan, takvim, raporlar aynı", [[...ADLAR, null], []], [await adlar(a), farklar(once, await ozet(a))]);
  const s = await hazirla(a, { [S]: X }); await iste(a.post("/api/workspace/dataset/commit", { stageId: s.stageId, mode: "session", name: "YENİ SAYFA" }), "yeni sayfa"); const o = await ozet(a);
  hucre("55", "Excel'e Aktar → yeni sayfada aç: adlar durur; kişi ve Veri Sağlığı aynı", [[...ADLAR, null], once.kisi, once.puan], [await adlar(a), o.kisi, o.puan]);
});
await bolum(["56"], async a => {
  const m = p => [["DOSYA NO", "TARİH", "TİP"], ...[1, 2, 3].map(i => [`${p}/${i}`, gun(-i), "DAİRE"])], ters = x => [x[0], ...x.slice(1).reverse()];
  await yukle(a, { [S]: m("2026"), KİRALIK: m("2025") }); await duzelt(a, "2026/1", AD, "Aynı Ad"); await duzelt(a, "2026/3", AD, "Aynı Ad"); await duzelt(a, "2025/2", AD, "Kira Evi");
  const oku = async () => { const v = await gorunum(a); return ["2026/1", "2026/2", "2026/3", "2025/2"].map(k => v.rows.find(r => r.__hofKey === k)?.[AD] || ""); }, bek = ["Aynı Ad", "", "Aynı Ad", "Kira Evi"];
  await yukle(a, { [S]: ters(m("2026")), KİRALIK: ters(m("2025")) }, "merge"); const x = await oku(); await yukle(a, { [S]: ters(m("2026")), KİRALIK: ters(m("2025")) });
  hucre("56", "DEĞİŞMEZ iki sekme, aynı adlı iki kayıt, satırlar ters: iki yolla yeniden yüklemede her ad kendi kaydında", [bek, bek], [x, await oku()]);
});
await bolum(["57", "58", "59"], async a => {
  await yukle(a, { [S]: T.emlak }); await adVer(a); const t = await a.put("/api/workspace/columns", { columns: { [AD]: "Portföy Adı" } }); await a.put("/api/workspace/columns", { columns: { [AD]: "" } });
  hucre("57", "DEĞİŞMEZ 'Kayıt Adı' sütununa kalemle görünen ad verilebilir", 200, t.status);
  const h = await iste(a.post("/api/workspace/columns/hide", { tab: S, column: AD }), "sil"), f = await formu(a, S), l = await ekranSira(a, S), r = (await gorunum(a)).rows[0][AD] || "";
  hucre("58", "'× Sil': 3 dolu hücre söylenir, sütun ve ad kalkar, formda kutu çıkmaz (name boş)", [3, E, "", "", E], [h.filled, l, r, f.name, f.columns]);
  await iste(a.post("/api/workspace/columns/unhide", { tab: S, column: AD }), "geri getir");
  hucre("59", "DEĞİŞMEZ Silinenler'den geri gelince adlar ve sütun yerinde", [[...ADLAR, null], [...E, AD]], [await adlar(a), await ekranSira(a, S)]);
});
await bolum(["60"], async a => {
  await yukle(a, { [S]: T.emlak }); await iste(a.put("/api/workspace/columns", { columns: { TİP: AD } }), "görünen ad"); await adVer(a, 1); const l = await ekranSira(a, S), x = (await gorunum(a)).rows[0];
  hucre("60", "TİP sütununun GÖRÜNEN adı 'Kayıt Adı' ise ad ona yazılır, ikinci 'Kayıt Adı' başlığı çıkmaz", [E, ADLAR[0]], [l, x.TİP]);
});
await bolum(["61"], async a => {
  await yukle(a, { [S]: T.emlak }); const v = await gorunum(a); await duzelt(a, v.rows[0].__hofKey, AD, "Köşe Portföy"); await sil(a, v.rows[0].__hofKey); await sil(a, v.rows[1].__hofKey);
  const l = await iste(a.get("/api/admin/trash"), "silinenler"), b = j(l);
  hucre("61", "Silinenler: adı olan kayıt adıyla, adsız kayıt bugünkü gibi", [true, true], [b.includes('"title":"Köşe Portföy'), b.includes(`"title":"${gun(-1)} · DAİRE"`)]);
});
await bolum(["62"], async a => {
  await yukle(a, { [S]: T.emlak }); await adVer(a, 1); const D = [AD, "TİP", "TARİH", "ADRES", "TELEFON", "BİTİŞ"], r = await sirala(a, S, D), f = await formu(a, S);
  hucre("62", "yönetici 'Kayıt Adı'nı başa alabilir; formda yine yalnız kutuda", [200, D, D.slice(1), AD], [r.status, await ekranSira(a, S), f.columns, f.name]);
});
{ let csv = T.emlak.slice(0, 6); await bolum(["63"], async a => {
  await sheetsBagla(a); await adVer(a, 1); csv = csv.map((r, i) => (i === 1 ? [r[0], "VİLLA", ...r.slice(2)] : r)); const e = await esitle(a);
  hucre("63", "DEĞİŞMEZ (bilinen sınır) Dosya No'suz, kişisiz Sheets tablosunda ADI YAZILMIŞ satır değişince eşitleme yönetici onayı bekler", [true, "bonds"], [e.held === true, e.hold?.reason ?? e.reason]);
}, sheets(() => csv)); }
{ const csv = T.emlak.slice(0, 6); await bolum(["64"], async a => {
  await sheetsBagla(a); await adVer(a, 1); const e = await esitle(a);
  hucre("64", "Sheets eşitlemesinden sonra ad ve sütun yerinde, kişi sütunu yok kalır", [true, "Deniz Manzaralı", [...E, AD], null], [e.ok === true, (await adlar(a, 1))[0], await ekranSira(a, S), await kisi(a)]);
}, sheets(() => csv)); }
const BUGUN_TUTMAZ = ["40", "41", "43", "44", "46", "47", "48", "49", "50", "51", "52", "53", "54", "55", "58", "60", "61", "62", "64"];
bitir(BUGUN_TUTMAZ);
