// KABUL 1/4 — MI-1 sütun sırası ve EH-2 (API). Beklenenler kullanıcının ve baş mimarın kararlarından. Koş: kos.sh tablo kabul-api.mjs [--bugun]
import { bolum, hucre, bitir, createUser, iste, yukle, hazirla, kayit, duzelt, sil, sirala, satir, gorunum, ekranSira, formSira, formu, excelSira, raporSira, kisi, ozet, farklar, rapor, gun, sheets, sheetsBagla, esitle, j } from "./ortak.mjs";
const S = "SATILIK", B = ["TARİH", "TİP", "METRE", "ODA", "KAT"];
const R = [[gun(-3), "DAİRE", "157", "4+1", "1"], [gun(-4), "VİLLA", "300", "5+2", "0"]];
const G = [...B, "MÜLK SAHİBİ"], kisili = (ad, i) => [gun(-i), "DAİRE", `${100 + i}`, "3+1", "2", ad];
const dort = async (a, s = S) => ({ ekran: await ekranSira(a, s), form: await formSira(a, s), excel: await excelSira(a, s), rapor: await raporSira(a, s) });
const hep = l => ({ ekran: l, form: l, excel: l, rapor: l });
const sut = (c, yol, body) => iste(c.post(`/api/workspace/columns/${yol}`, body), `sütun ${yol}`);

await bolum(["1", "2", "3", "4", "5", "6", "7", "8", "9"], async (a, sv) => {
  const p = await createUser(sv, a, { username: "personel1" });
  await yukle(a, { [S]: [B, ...R] });
  hucre("1", "DEĞİŞMEZ yükleme sonrası dört yer Excel sırasında", hep(B), await dort(a));
  const k = await kayit(a, S, { ODA: "2+1" });
  hucre("2", "yalnız ODA dolu yeni kayıt sırayı bozmaz (dört yer)", hep(B), await dort(a));
  await duzelt(a, k.caseKey, "TARİH", gun(-1));
  hucre("3", "boş alan sonradan yazılınca sıra aynı", B, await ekranSira(a, S));
  const D = ["KAT", "TARİH", "TİP", "METRE", "ODA"], once = await ekranSira(a, S);
  const y = await sirala(p, S, D, once);
  hucre("4", "personel sıralayamaz: 403, sıra aynı", [403, B], [y.status, await ekranSira(a, S)]);
  const r1 = await sirala(a, S, D, once);
  hucre("5", "yönetici KAT'ı başa alır: dört yer + personelin ekranı", [200, hep(D), D], [r1.status, await dort(a), await ekranSira(p, S)]);
  const r2 = await sirala(a, S, ["ODA", ...B.filter(x => x !== "ODA")], once);
  hucre("6", "ikinci yönetici eski listeyle kaydeder: 409, ilk sıra durur", [409, D], [r2.status, await ekranSira(a, S)]);
  const kotu = [(await sirala(a, S, D.slice(1))).status, (await sirala(a, S, ["KAT", "KAT", "TİP", "METRE", "ODA"])).status];
  hucre("7", "eksik ya da yinelenen liste reddedilir (400/409), sıra durur", [true, true, D], [...kotu.map(s => [400, 409].includes(s)), await ekranSira(a, S)]);
  await kayit(a, S, { TİP: "ARSA" });
  hucre("8", "dizilmiş sekmede boş alanlı yeni kayıt sırayı bozmaz", D, await ekranSira(a, S));
  const r3 = await sirala(a, S, null);
  hucre("9", "Excel'deki Sıraya Dön (order: null)", [200, B], [r3.status, await ekranSira(a, S)]);
});
await bolum(["10", "11", "12", "13"], async a => {
  await yukle(a, { [S]: [G, ...["Ayla Örnek", "Berk Örnek", "Can Örnek"].map(kisili)] });
  const D = ["KAT", "TARİH", "TİP", "METRE", "ODA", "MÜLK SAHİBİ"], r = await sirala(a, S, D, G);
  const yeni = ["Deniz Örnek", "Ece Örnek"].map((ad, i) => { const [t, tip, m, o, k, s] = kisili(ad, i + 7); return [o, s, t, "KUZEY", tip, m, k]; });
  await yukle(a, { [S]: [["ODA", "MÜLK SAHİBİ", "TARİH", "CEPHE", "TİP", "METRE", "KAT"], ...yeni] }, "merge");
  const D2 = ["KAT", "TARİH", "CEPHE", "TİP", "METRE", "ODA", "MÜLK SAHİBİ"];
  hucre("10", "'Devamı': hepsi yeni satır, başka sıra, CEPHE dosyada TARİH'in sağında → TARİH'in sağına", [200, 5, hep(D2)], [r.status, (await gorunum(a)).rows.length, await dort(a)]);
  await yukle(a, { [S]: [["METRE", "KAT", "MÜLK SAHİBİ", "ODA", "CEPHE", "TİP", "TARİH"], ["60", "4", "Fuat Örnek", "1+1", "GÜNEY", "DAİRE", gun(-2)]] });
  hucre("11", "'Yerine Koy' başka sırayla: yöneticinin sırası durur", D2, await ekranSira(a, S));
  await iste(a.del("/api/workspace/dataset?confirm=1"), "veriyi kaldır");
  await yukle(a, { [S]: [G, kisili("Gül Örnek", 1)] });
  hucre("12", "'Veriyi Kaldır' sonra aynı adlı Excel: yöneticinin sırası (CEPHE dosyada yok)", D2.filter(x => x !== "CEPHE"), await ekranSira(a, S));
  const cephe = [...G.slice(0, 1), "CEPHE", ...G.slice(1)];
  await yukle(a, { [S]: [cephe, [gun(-1), "BATI", ...kisili("Gül Örnek", 1).slice(1)]] });
  hucre("13", "bir yüklemede olmayan sütun geri gelince eski yerinde", D2, await ekranSira(a, S));
});
await bolum(["14"], async a => {
  await yukle(a, { [S]: [B, ...R] }); await yukle(a, { [S]: [["ODA", "TARİH", "KAT", "TİP", "METRE"], ["1+1", gun(-1), "4", "DAİRE", "60"]] });
  hucre("14", "hiç dizilmemiş sekmeye başka sıralı Excel: sıra değişmez", hep(B), await dort(a));
});
{ let csv = [B, ...R]; await bolum(["15"], async a => {
  await sheetsBagla(a); const r = await sirala(a, S, ["METRE", "TARİH", "TİP", "ODA", "KAT"]);
  csv = [["ODA", "TARİH", "CEPHE", "TİP", "METRE", "KAT"], ...R.map(([t, tip, m, o, k]) => [o, t, "KUZEY", tip, m, k])]; const e = await esitle(a);
  hucre("15", "Sheets eşitlemesi sırayı değiştirmez; yeni CEPHE Sheets'te TARİH'in sağında → TARİH'in sağına", [200, true, ["METRE", "TARİH", "CEPHE", "TİP", "ODA", "KAT"]], [r.status, e.ok === true, await ekranSira(a, S)]);
}, sheets(() => csv)); }
await bolum(["16", "17", "18", "19", "20"], async a => {
  await yukle(a, { [S]: [B, ...R], KİRALIK: [B, ...R] });
  await sut(a, "add", { tab: "KİRALIK", after: "ODA", name: "OTOPARK" });
  hucre("16", "DEĞİŞMEZ '+ Ekle' ODA'nın sağına (dizilmemiş sekme)", ["TARİH", "TİP", "METRE", "ODA", "OTOPARK", "KAT"], await ekranSira(a, "KİRALIK"));
  await sut(a, "hide", { tab: S, column: "TİP" });
  const r = await sirala(a, S, ["ODA", "KAT", "TARİH", "METRE"]); await sut(a, "unhide", { tab: S, column: "TİP" });
  const D = ["ODA", "KAT", "TARİH", "TİP", "METRE"];
  hucre("17", "TİP silikken dizildi, geri gelince TARİH'in sağında", [200, D], [r.status, await ekranSira(a, S)]);
  await sut(a, "hide", { tab: "KİRALIK", column: "OTOPARK" }); await sut(a, "unhide", { tab: "KİRALIK", column: "OTOPARK" });
  hucre("18", "öbür sekmede sütun işlemi bu sekmenin sırasını silmez; öbür sekme etkilenmez", [D, ["TARİH", "TİP", "METRE", "ODA", "OTOPARK", "KAT"]], [await ekranSira(a, S), await ekranSira(a, "KİRALIK")]);
  await sut(a, "add", { tab: S, after: "ODA", name: "DEPO" }); const D2 = ["ODA", "DEPO", ...D.slice(1)];
  await iste(a.post("/api/workspace/tabs/rename", { tab: S, name: "PORTFÖY" }), "sekme adı");
  hucre("19", "dizilmiş sekmede '+ Ekle' ODA'nın sağına; sekme adı değişince sıra durur", D2, await ekranSira(a, "PORTFÖY"));
  await kayit(a, "PORTFÖY", { ODA: "2+1" }); for (const x of (await gorunum(a)).rows.filter(x => x.__sheet === "PORTFÖY" && !x.__hofRecord)) await sil(a, x.__hofKey);
  hucre("20", "bütün Excel satırları silinir, yalnız ODA'lı kayıt kalır: bütün sütunlar durur", [1, D2, D2], [(await gorunum(a)).rows.filter(x => x.__sheet === "PORTFÖY").length, await ekranSira(a, "PORTFÖY"), await formSira(a, "PORTFÖY")]);
});
await bolum(["21"], async a => {
  const M = ["Ayla Örnek", "Berk Örnek", "Can Örnek"].map(kisili); await yukle(a, { [S]: [G, ...M] }); const r = await sirala(a, S, ["METRE", "TARİH", "TİP", "ODA", "KAT", "MÜLK SAHİBİ"]);
  const s = await hazirla(a, { [S]: [G.map(x => (x === "METRE" ? "METREKARE" : x)), ...M] }); await iste(a.post("/api/workspace/dataset/commit", { stageId: s.stageId, mode: "replace", confirm: true }), "yükleme");
  hucre("21", "başa alınan METRE yeni dosyada METREKARE: başta kalır", [200, true, ["METREKARE", "TARİH", "TİP", "ODA", "KAT", "MÜLK SAHİBİ"]], [r.status, (s.schema?.renamed || []).some(x => x.from === "METRE" && x.to === "METREKARE"), await ekranSira(a, S)]);
});
await bolum(["22", "23"], async a => {
  const D = ["DOSYA NO", ...B], sat = (m, ek) => m.map((r, i) => [`2026/${i + 1}`, ...r, ...ek]);
  await yukle(a, { [S]: [[...D, "NOTUM"], ...sat(R, [""])] }); await duzelt(a, "2026/1", "NOTUM", "Anahtar komşuda"); await yukle(a, { [S]: [D, ...sat(R, [])] });
  const d = await dort(a);
  hucre("22", "DEĞİŞMEZ değeri karttan yazılmış NOTUM yeni Excel'de yok: dört yerde görünür", [true, true, true, true, "Anahtar komşuda"], [...Object.values(d).map(l => l.includes("NOTUM")), (await satir(a, r => r.__hofKey === "2026/1")).NOTUM]);
  const k = await kayit(a, S, { ODA: "2+1" }); await duzelt(a, k.caseKey, "TARİH", gun(-1)); await iste(a.del("/api/workspace/dataset?confirm=1"), "veriyi kaldır");
  const l = await ekranSira(a, ""), f = await formSira(a, "");
  hucre("23", "DEĞİŞMEZ 'Veriyi Kaldır' sonrası kalan kayıtta sonradan yazılan TARİH görünür", [true, true, true, true], [l.includes("TARİH"), l.includes("ODA"), f.includes("TARİH"), f.includes("ODA")]);
});
await bolum(["24"], async a => { await sheetsBagla(a); const v = await gorunum(a), x = v.columns; hucre("24", "DEĞİŞMEZ sekme adı okunamayan Sheets: bütün sütunlar görünür", [2, B], [v.rows.length, x ? x[""]?.order ?? null : await ekranSira(a, "")]); }, sheets(() => [B, ...R], ""));

// EH-2 ve çözümlemenin sıradan etkilenmemesi. Dört satırda ALICI ile SATICI eşit dolu; bugünkü kural soldakini (ALICI) seçer.
const T = ["TARİH", "ALICI", "SATICI", "VADE", "TUTAR"], C = [["Deniz Akça", "Umut Seren"], ["Irmak Doru", "Yağız Koru"], ["Toprak Ören", "Bahar Süer"], ["Güneş Alkan", "Çınar Uysal"]].map(([x, y], i) => [gun(-i - 1), x, y, gun(i + 1), `${4 + i}10.000,00`]);
// Raporda ilk geçen ad: kişi sütunundan gelir (öbür taraf yalnız ayrıntıda geçer).
const ilk = async a => { const m = j(await rapor(a, "cari-ekstre")).match(/Deniz Akça|Umut Seren/); return m?.[0] === "Deniz Akça" ? "alıcılar" : m ? "satıcılar" : "yok"; };
await bolum(["30", "31", "32", "33"], async a => {
  await yukle(a, { [S]: [T, ...C] }); hucre("30", "DEĞİŞMEZ kişi sütunu ALICI", ["ALICI", "alıcılar"], [await kisi(a), await ilk(a)]);
  const k = await kayit(a, S, { SATICI: "Kaya Tuna", TUTAR: "900.000,00" });
  hucre("31", "boş alanlı yeni kayıt kişi sütununu değiştirmez (ekran + Tablodaki Kişiler)", ["ALICI", "alıcılar"], [await kisi(a), await ilk(a)]);
  await duzelt(a, k.caseKey, "ALICI", "Ekin Baran"); await duzelt(a, k.caseKey, "TARİH", gun(-1));
  hucre("32", "alanlar sonradan dolunca da ALICI", ["ALICI", "alıcılar"], [await kisi(a), await ilk(a)]);
  await kayit(a, S, { TARİH: gun(-2), ALICI: "Ada Işık", SATICI: "Rüzgar Taş", VADE: gun(3), TUTAR: "100.000,00" });
  hucre("33", "ardından bütün alanları dolu kayıt: ALICI", ["ALICI", "alıcılar"], [await kisi(a), await ilk(a)]);
});
await bolum(["34", "35", "36"], async a => {
  await yukle(a, { [S]: [T, ...C] }); const once = await ozet(a), D = ["SATICI", "TARİH", "ALICI", "VADE", "TUTAR"], r = await sirala(a, S, D, T);
  hucre("34", "yönetici SATICI'yı başa alır: ekran değişir; kişi, Veri Sağlığı, Vade Takip, üç tablo raporu birebir aynı", [200, D, "ALICI", []], [r.status, await ekranSira(a, S), await kisi(a), farklar(once, await ozet(a))]);
  await kayit(a, S, { SATICI: "Rüzgar Taş", TARİH: gun(-2), ALICI: "Ada Işık", VADE: gun(3), TUTAR: "100.000,00" }); // form artık yöneticinin sırasıyla yollar
  hucre("35", "yöneticinin sırasıyla gönderilen dolu yeni kayıt kişiyi değiştirmez", ["ALICI", "alıcılar"], [await kisi(a), await ilk(a)]);
  hucre("36", "DEĞİŞMEZ hiçbir hücrenin değeri değişmez", C.map(x => x.join("/")), (await gorunum(a)).rows.filter(x => !x.__hofRecord).map(x => T.map(t => x[t]).join("/")));
});
await bolum(["37"], async a => {
  await yukle(a, { [S]: [T, ...C] }); await kayit(a, S, { SATICI: "Kaya Tuna", TUTAR: "900.000,00" });
  const x = await satir(a, r => r.ALICI === "Irmak Doru"); await duzelt(a, x.__hofKey, "SATICI", "Düzeltilen Satıcı"); const v = await gorunum(a);
  const cari = await iste(a.post("/api/workspace/accounts", { name: "Irmak Doru", phone: "0500 111 22 33", registeredOn: new Date().toISOString().slice(0, 10), caseKey: x.__hofKey, caseSource: v.sourceUrl, caseTitle: "Irmak Doru" }), "cari");
  await yukle(a, { [S]: [T, ...C.map(r => (r[1] === "Irmak Doru" ? [...r.slice(0, 4), "555.000,00"] : r))] });
  const y = await satir(a, r => r.ALICI === "Irmak Doru"), son = await iste(a.get(`/api/workspace/accounts/${cari.id}`), "cari");
  hucre("37", "DEĞİŞMEZ boş alanlı kayıt varken yapılan düzeltme ve cari bağı, tutarı değişen yeni yüklemede kopmaz", ["555.000,00", "Düzeltilen Satıcı", true], [y.TUTAR, y.SATICI, (son.caseKey ?? son.account?.caseKey) === y.__hofKey]);
});
const BUGUN_TUTMAZ = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "17", "18", "19", "20", "21", "31", "32", "34", "35"];
bitir(BUGUN_TUTMAZ);
