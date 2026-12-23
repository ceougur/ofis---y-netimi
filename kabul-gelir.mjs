// 2.5.5 `tablo` — GELİR TABLOSU kabul betiği (sunucudan: /report-center/gelir-tablosu). Beklenenler KARARDAN ELLE; senaryo kabul-ortak.mjs'te.
//
// ELLE — GELİR TABLOSU 01.01–31.12.2026 (kural kitabı §5, §7.1)                                                  Önceki (2025)
//   Brüt Satışlar           600 mal 7.200 (40 × 200, iskonto %10 düşülmüş net matrah) + hizmet 1.500 = 8.700 · 600.90 taksit kartı 1.200 → 9.900     3.000
//   Satış İndirimleri       610 iade 5 × 180 = 900                                                                      0
//   Net Satışlar            9.000                                                                                       3.000
//   Satışların Maliyeti     açılış 500 + alış 8.550 − kalan 65 × 90,50 (5.882,50) = 3.167,50   (= satılan 35 × 90,50)    0
//   Brüt Satış Kârı         5.832,50                                                                                    3.000
//   Faaliyet Giderleri      kira 2.000 (770) + maaş 2.500 (770.90) = 4.500                                              0
//   Faaliyet Kârı           1.332,50                                                                                    3.000
//   Diğer Olağan Gider      karşılık 1.000 (654)                                                                        0
//   Finansman Giderleri     faiz 350 (780 → 660)                                                                        0
//   Olağan Kâr = Dönem Kârı = Dönem Net   −17,50                                                                        3.000
//   HANGİ YANLIŞ KOD HANGİ SAYIYI VERİRDİ: satış iskontosu düşülmezse +800 (782,50); alış iskontosu maliyete girmezse birim 95 → −175,00; iade stoğa dönmezse maliyet 3.620 → −470;
//   demirbaş gider yazılırsa −5.017,50; avans ya da kayıtsız tahsilat gelir sayılırsa +250; taksit tahsilatı ikinci kez gelirse +400; şüphelinin tamamı giderse −817,50; açılış gelirse +15.500.
// ÇEYREKLER: Ç1 7.200 − 900 − 3.167,50 = 3.132,50 · Ç2 −2.000 − 2.500 − 350 = −4.850 · Ç3 1.500 + 1.200 = 2.700 · Ç4 −1.000 → toplam −17,50.
// DEVİR SONRASI (2027 dosyası): "Geçen Yıl" = 2026 → iki sütun da 2026 arşivinden (−17,50 / 3.000); Ç1 2027 → cari 0, önceki 2026 Ç1 3.132,50.
import { SAAT, W, apiOf, arsivDosyalari, boot, createUser, defter, devret, footOku, geriYukle, hesapOku, kalemOku, lockAndWait, mizanBakiye, must, ozet, rapor, satirlar, senaryo, tl, tutar } from "./kabul-ortak.mjs";
import { renameSync } from "node:fs";
import path from "node:path";
const BUGUN_TUTMAZ = ["G01", "G02", "G03", "G04", "G05", "G06", "G07", "G08", "G09", "G10", "G11", "G12", "G13", "G14", "G15", "G16", "G17", "G18", "G19", "G20", "G21", "G22", "G23", "G24", "G25", "G26", "G27", "G28", "G29", "G30", "G31", "G32", "G33", "G34", "G35", "G36", "G37"];
const { hucre, bolum, bitir } = defter(BUGUN_TUTMAZ);
const GT = "gelir-tablosu", Y26 = { from: "2026-01-01", to: "2026-12-31" };
const FS = `${W}/financial-statements/income-statement`;
const net = r => tutar((r.footers?.at(-1) || [])[r.headers.indexOf("Cari Dönem")]);
const netO = r => tutar((r.footers?.at(-1) || [])[r.headers.indexOf("Önceki Dönem")]);
const cift = async (api, o) => { const r = await rapor(api, GT, o); return `${tl(net(r))} ‖ ${tl(netO(r))}`; };
const KALEM = "Brüt Satışlar=9.900/3.000 · Satış İndirimleri (−)=900/0 · Net Satışlar=9.000/3.000 · Satışların Maliyeti (−)=3.167,50/0 · Brüt Satış Kârı (Zararı)=5.832,50/3.000 · Faaliyet Giderleri (−)=4.500/0 · Faaliyet Kârı (Zararı)=1.332,50/3.000 · Diğer Faaliyetlerden Olağan Gelir ve Kârlar=0/0 · Diğer Faaliyetlerden Olağan Gider ve Zararlar (−)=1.000/0 · Finansman Giderleri (−)=350/0 · Olağan Kâr (Zarar)=-17,50/3.000 · Olağandışı Gelir ve Kârlar=0/0 · Olağandışı Gider ve Zararlar (−)=0/0 · Dönem Kârı (Zararı)=-17,50/3.000 · Dönem Kârı Vergi ve Diğer Yasal Yükümlülük Karşılıkları (−)=0/0";
const ADLAR = KALEM.split(" · ").map(x => x.slice(0, x.lastIndexOf("=")));
const HESAP = "600:9.900/3.000 610:900/0 621:3.167,50/0 632:4.500/0 654:1.000/0 660:350/0";
const ALT = "600:8.700/3.000 600.90:1.200/0 770:2.000/0 770.90:2.500/0 780:350/0";

const ctx = await boot({ now: SAAT });
let api = ctx.api, yeni = null;
await bolum("001", async () => {
  const id = await senaryo(api);
  await hucre("D01", "DEĞİŞMEZ: hesap ucu 2026 (net satış · maliyet dahil brüt kâr · faaliyet · net)", "9.000 · 5.832,50 · 1.332,50 · -17,50", async () => { const { subtotals: s } = await must("fs", api.get(`${FS}?from=2026-01-01&to=2026-12-31`)); return [s.netSatislar, s.brutSatisKari, s.faaliyetKari, s.donemNetKari].map(tl).join(" · "); });
  await hucre("D02", "DEĞİŞMEZ: Mizan bakiyeleri 2026", "100:7.150 101:1.500 102:6.750 120:6.210 128:1.800 129:-1.000 153:9.050 190:1.550 255:5.000 320:-15.760 360:-600 519:-15.500 600:-12.900 610:900 654:1.000 770:4.500 780:350", () => mizanBakiye(api, Y26.from, Y26.to));
  // Yevmiye elle: 20 olay + 5 mahsup = 25 madde; Σ borç 79.730 (kasa 15.000 · stok 500 · alış 10.260 · satış 8.640 · iade 1.080 · kira 2.400 · çek 4.000 + 1.500 · maaş 2.500 · virman 6.000 · faiz 350 · çek tahsili 4.000 ·
  //   demirbaş 6.000 · hizmet 1.800 · kart 1.200 · taksit 400 · şüpheli 1.800 · karşılık 1.000 · avans 250 · havale 2.900 · mahsup 1.710 + 1.890 + 850 + 1.850 + 1.850)
  await hucre("D03", "DEĞİŞMEZ: Yevmiye 2026 (madde · satır · borç · alacak)", "25 · 61 · 79.730 · 79.730", async () => { const r = await rapor(api, "yevmiye", Y26); return [ozet(r, "Madde"), r.total, tl(tutar(r.footers[0][4])), tl(tutar(r.footers[0][5]))].join(" · "); });
  // KDV Özeti elle: hesaplanan 1.440 + 300 − iade 180 = 1.560; indirilecek 1.710 + 400 + 1.000 = 3.110; devreden 1.550.
  await hucre("D04", "DEĞİŞMEZ: KDV Özeti 2026 (hesaplanan · indirilecek · devreden)", "1.560 · 3.110 · 1.550", async () => { const r = await rapor(api, "kdv-ozeti", Y26); return ["Hesaplanan KDV (391) (İadeler Düşülmüş)", "İndirilecek KDV (191) (İadeler Düşülmüş)", "Sonraki Döneme Devreden KDV"].map(ad => tl(tutar(ozet(r, ad)))).join(" · "); });
  await hucre("G01", "katalog: grup, hemen Ana Defter'den önce, ilk açılış, dönem takımı", "Mali Tablolar · önce Ana Defter · thisYear · fiscal · range · ağır", async () => {
    const { reports } = await must("katalog", api.get(`${W}/report-center`)); const r = reports.find(x => x.id === GT); if (!r) return "rapor yok";
    const g = [...new Set(reports.map(x => x.group))]; return `${r.group} · önce ${g[g.indexOf(r.group) + 1]} · ${r.preset} · ${r.presets} · ${r.params.join(",")} · ${r.agir ? "ağır" : "-"}`;
  });
  let r, rows;
  await hucre("G02", "Bu Yıl: 10 kalem + ara toplamlar, cari / önceki", KALEM, async () => { r = await rapor(api, GT, Y26); rows = satirlar(r); return kalemOku(rows, ADLAR); });
  await hucre("G03", "varsayılan açılış (tarihsiz istek) = Bu Yıl", "-17,50 ‖ 3.000", () => cift(api, {}));
  await hucre("G04", "hesap satırları (yalnız bir sütunda olan hesap öbüründe 0,00)", HESAP, () => hesapOku(rows));
  await hucre("G05", "alt hesap satırları", ALT, () => hesapOku(rows, "alt"));
  await hucre("G06", "alt satır: tek ve Dönem Net Kârı; gövdede yinelenmez", "Dönem Net Kârı (Zararı)=-17,50/3.000 · gövdede 0", () => `${footOku(r)} · gövdede ${rows.filter(x => x.kalem.startsWith("Dönem Net Kârı")).length}`);
  await hucre("G07", "satır sırası: kalem → hesap → alt; ara toplam yerinde", "kalem hesap alt alt kalem hesap ara kalem hesap ara kalem hesap alt alt ara kalem kalem hesap kalem hesap alt ara kalem kalem ara kalem", () => rows.map(x => x.tur).join(" "));
  await hucre("G08", "özet kutuları", "9.000 · -17,50 · Kesin Değil — 1 Neden", () => [tl(tutar(ozet(r, "Net Satışlar"))), tl(tutar(ozet(r, "Dönem Net Kârı (Zararı)"))), ozet(r, "Durum")].join(" · "));
  await hucre("G09", "neden cümlesi; Bilanço'nun nedenleri burada yok", "yalnız Kesin Değil — Satışların Maliyeti Tahminidir: …", () => JSON.stringify(r.notes || []), g => { const n = JSON.parse(g); return n.length === 1 && n[0].startsWith("Kesin Değil — Satışların Maliyeti Tahminidir: Dönem sonu stok değerlemesi yapılmadı"); });
  await hucre("G10", "dipnotlar: 770.90 tutarı 2.500, yeni cümle; sınıflandırılmamış 1.200 / 2.500; vergi karşılığı en sonda", "Sınıflandırılmamış giderler (2.500,00 TL: … · gelir 1.200,00 TL, gider 2.500,00 TL · … vergi öncesidir.", () => (r.dipnotlar || []).join(" ¦ "), g => /Sınıflandırılmamış giderler \(2\.500,00 TL: Kasa ve Banka 'Diğer Gider' çıkışları/.test(g) && g.includes("gelir 1.200,00 TL, gider 2.500,00 TL") && g.endsWith("Dönem Net Kârı vergi öncesidir."));
  await hucre("G11", "alt başlık; Bilanço Esası'nda 'Bilgi Amaçlı' yok", "Cari Dönem 01.01.2026 – 31.12.2026 · Önceki Dönem 01.01.2025 – 31.12.2025", () => r.subtitle);
  await hucre("G12", "tutar biçimi: eksi '-' (U+002D), 'TL'", "-17,50 TL", () => r.footers.at(-1)[r.headers.indexOf("Cari Dönem")]);
  await hucre("G13", "Büyük Defter bağları (632 → 770, 770.90 → kendisi, tahmini 621 ve kalem → yok)", "632>770 770.90>770.90 610>610 621>yok kalem>yok · 2026-01-01..2026-12-31", () => {
    const b = (h, t) => rows.find(x => x.hesap === h && x.tur === t)?.link; const y = l => (l ? l.hesap : "yok");
    const l = b("632", "hesap"); return `632>${y(l)} 770.90>${y(b("770.90", "alt"))} 610>${y(b("610", "hesap"))} 621>${y(b("621", "hesap"))} kalem>${y(rows.find(x => x.tur === "kalem" && x.link)?.link)} · ${l?.tur === "buyuk-defter" ? `${l.from}..${l.to}` : "tür yanlış"}`;
  });
  const Q = [["2026-01-01", "2026-03-31"], ["2026-04-01", "2026-06-30"], ["2026-07-01", "2026-09-30"], ["2026-10-01", "2026-12-31"]];
  await hucre("G14", "dört çeyrek ve toplamı", "3.132,50 · -4.850 · 2.700 · -1.000 = -17,50", async () => { const n = []; for (const [from, to] of Q) n.push(net(await rapor(api, GT, { from, to }))); return `${n.map(tl).join(" · ")} = ${tl(n.reduce((a, b) => a + b, 0))}`; });
  // Önceki Dönem = aynı gün ve ay: 01.01–31.10 → 2025'te 10.11 satışı YOK (0); 01.01–30.11 → 3.000. Önceki sütunu bütün yıl alan kod ilkinde 3.000 verir.
  // Cari 01.01–31.10: −17,50 (karşılık 01.10'da; avans / havale sonuç hesabı değil).
  await hucre("G15", "Önceki Dönem aynı aralık: 31.10'a kadar ↔ 30.11'e kadar", "-17,50 ‖ 0 · -17,50 ‖ 3.000", async () => `${await cift(api, { from: "2026-01-01", to: "2026-10-31" })} · ${await cift(api, { from: "2026-01-01", to: "2026-11-30" })}`);
  await hucre("G16", "iki yıla taşan aralık reddedilir (S208 = B)", "400 gelir-tablosu-tek-yil", async () => { const x = await api.get(`${W}/report-center/${GT}?from=2025-12-01&to=2026-01-31`); return `${x.status} ${x.code || ""}`; });
  await hucre("G17", "kayıtsız yıl 2024: satır da alt satır da yok", "0 satır · 0 alt", async () => { const x = await rapor(api, GT, { from: "2024-01-01", to: "2024-12-31" }); return `${x.rows.length} satır · ${x.footers.length} alt`; });
  await hucre("G18", "gelecek yıl 2027 (devredilmemiş): cari 0, önceki 2026", "0 ‖ -17,50", () => cift(api, { from: "2027-01-01", to: "2027-12-31" }));
  // 29 Şubat: 2028 kayıtsız, 2027 kayıtsız → satır yok ama ret de yok; alt başlıkta önceki aralık.
  await hucre("G19", "ay sonu / 29 Şubat aralığı (alt başlık)", "01.02.2028 – 29.02.2028 · 28.02.2027 – 31.03.2027", async () => { const a = await rapor(api, GT, { from: "2029-02-01", to: "2029-02-28" }), b = await rapor(api, GT, { from: "2028-02-29", to: "2028-03-31" }); return [a, b].map(x => x.subtitle.split("Önceki Dönem ")[1]).join(" · "); });
  for (const [no, gun] of [["G20", "2025-12-31"], ["G21", "2026-03-31"], ["G22", "2026-11-30"]]) await hucre(no, `Dönem Kilidi ${gun}: bütün satırlar kilitsizle aynı`, "aynı (satır, alt satır) · -17,50", async () => {
    await lockAndWait(api.client, gun, { body: { force: true } }); const x = await rapor(api, GT, Y26);
    return `${JSON.stringify([x.rows, x.footers]) === JSON.stringify([r.rows, r.footers]) ? "aynı" : "FARKLI"} (satır, alt satır) · ${tl(net(x))}`;
  });
  await hucre("D05", "DEĞİŞMEZ: kilit 30.11.2026'da hesap ucu", "-17,50", async () => tl((await must("fs", api.get(`${FS}?from=2026-01-01&to=2026-12-31`))).subtotals.donemNetKari));
  await lockAndWait(api.client, "", { body: { force: true } });
  // Yetki
  const muh = apiOf(await createUser(ctx.server, api.client, { username: "muh1", role: "muhasebe" }));
  const per = apiOf(await createUser(ctx.server, api.client, { username: "per1", role: "personel" }));
  const avk = apiOf(await createUser(ctx.server, api.client, { username: "avk1", role: "avukat" }));
  await hucre("G23", "yetki: Muhasebe / Personel / Avukat", "200 / 403 / 403", async () => (await Promise.all([muh, per, avk].map(u => u.get(`${W}/report-center/${GT}`)))).map(x => x.status).join(" / "));
  await hucre("G24", "Finans Raporları izni verilen Personel görür; soru sorulmaz", "200 · sor false", async () => {
    const liste = await must("kullanıcılar", api.get("/api/admin/users")); const u = (liste.users || liste).find(x => x.username === "per1");
    const p = await api.client.patch(`/api/admin/users/${u.id}`, { grants: { add: ["overview.view"], remove: [] } }); if (p.status !== 200) throw new Error(`izin ${p.status}`);
    const x = await per.get(`${W}/report-center/${GT}`); return `${x.status} · sor ${x.data?.defterTuru?.sor}`;
  });
  // Silinen gider: maaş silinince +2.500, geri gelince ilk hâli.
  await hucre("G25", "maaş silinir → 2.482,50; geri yüklenir → -17,50", "2.482,50 · -17,50", async () => {
    await must("sil", api.del(`${W}/cash/${id.maas}`)); let a = "okunamadı", hata = null;
    try { a = tl(net(await rapor(api, GT, Y26))); } catch (e) { hata = e; }
    await geriYukle(api, id.maas); if (hata) throw hata;
    return `${a} · ${tl(net(await rapor(api, GT, Y26)))}`;
  });
});
// ---------- 002: boş şirket, tek kayıt, Defter Türü Seçilmedi ----------
await bolum("002", async () => {
  const c = await must("002", api.post("/api/companies", { name: "İkinci Şirket" })); const sirket = { ...Y26, hofCompany: c.company.id };
  await hucre("G26", "boş şirket: satır yok", "0 satır · 0 alt", async () => { const x = await rapor(api, GT, sirket); return `${x.rows.length} satır · ${x.footers.length} alt`; });
  await must("002 kasa", api.post(`${W}/cash?hofCompany=${c.company.id}`, { kind: "in", amount: "500", description: "Danışmanlık", date: "2026-09-05" }));
  // Tek kayıt: 100 / 649.90 500 → Diğer Olağan Gelir 500 = Dönem Net 500; 001 karışırsa −17,50 ya da 482,50.
  await hucre("G27", "tek kayıt: yalnız 649 satırı; 001 karışmaz", "649:500/0 · 649.90:500/0 · 500 ‖ 0", async () => { const x = await rapor(api, GT, sirket), s = satirlar(x); return `${hesapOku(s)} · ${hesapOku(s, "alt")} · ${tl(net(x))} ‖ ${tl(netO(x))}`; });
  await hucre("G28", "Defter Türü Seçilmedi: başlık, soru, neden sayısı", "Defter Türü: Seçilmedi — Bilgi Amaçlı · … · unset sor true · Kesin Değil — 1 Neden", async () => { const x = await rapor(api, GT, sirket); return `${x.subtitle} · ${x.defterTuru?.kod} sor ${x.defterTuru?.sor} · ${ozet(x, "Durum")}`; }, g => g.startsWith("Defter Türü: Seçilmedi — Bilgi Amaçlı · Cari Dönem 01.01.2026") && g.endsWith("unset sor true · Kesin Değil — 1 Neden"));
});
// ---------- Devredilmiş yıl ----------
await bolum("devir", async () => {
  let gizli = "", dosya = "";
  const taraf = await devret(ctx); yeni = taraf; api = yeni.api;
  const kok = yeni.server.dataDir; dosya = path.join(kok, (await arsivDosyalari(kok))[0]); gizli = `${dosya}.saklandi`;
  // Arşiv, rapor HİÇ istenmeden önce yerinden alınır (açılmış örnek bellekte kalırdı).
  await bolum("arşivsiz", async () => {
    renameSync(dosya, gizli);
    await hucre("G29", "arşiv yok, Ç1 2027 (kasadan 40 gider 04.01.2027): rapor düşmez, Önceki BOŞ + not", "200 · -40 ‖ boş · Önceki Dönem gösterilemedi: 2026 arşivi açılamadı (…). Cari Dönem etkilenmez.", async () => {
      await must("ocak gideri", api.post(`${W}/cash`, { kind: "out", amount: "40", description: "Kargo", date: "2027-01-04" }));
      const x = await api.get(`${W}/report-center/${GT}?from=2027-01-01&to=2027-03-31`); return `${x.status} · ${x.status === 200 ? `${tl(net(x.data))} ‖ ${tl(netO(x.data))} · ${(x.data.notes || []).join(" ")}` : x.code}`;
    }, g => g.startsWith("200 · -40 ‖ boş · ") && /Önceki Dönem gösterilemedi: 2026 arşivi açılamadı \(.+\)\. Cari Dönem etkilenmez\./.test(g));
    await hucre("G30", "arşiv yok, Geçen Yıl", "503 mali-tablo-arsiv Gelir Tablosu gösterilemedi: 2026 arşivi açılamadı (…).", async () => { const x = await api.get(`${W}/report-center/${GT}?from=2026-01-01&to=2026-12-31`); return `${x.status} ${x.code || ""} ${x.error || ""}`; }, g => /^503 mali-tablo-arsiv Gelir Tablosu gösterilemedi: 2026 arşivi açılamadı \(.+\)\.$/.test(g));
  });
  renameSync(gizli, dosya);
  let y;
  await hucre("G31", "devredilmiş yılda 'Geçen Yıl': iki sütun da 2026 arşivinden, bütün kalemler", KALEM, async () => { y = await rapor(api, GT, Y26); return kalemOku(satirlar(y), ADLAR); });
  await hucre("G32", "alt başlıkta iki sütunun da (2026 Arşivi) işareti; satırda düğme yok", "2 işaret · 0 düğme", () => `${y.subtitle.split("(2026 Arşivi)").length - 1} işaret · ${(y.rowLinks || []).filter(Boolean).length} düğme`);
  await hucre("G33", "2027 Ç1: cari kendi dosyasından, önceki 2026 Ç1 arşivden", "-40 ‖ 3.132,50", () => cift(api, { from: "2027-01-01", to: "2027-03-31" }));
  await hucre("G34", "varsayılan açılış (tarihsiz) artık 2027", "-40 ‖ -17,50", () => cift(api, {}));
  // 2025 devredilmedi ama 2026 arşivindedir (2025 arşivi YOK): 2025 → cari 3.000, önceki 2024 = 0,00.
  await hucre("G35", "2025 yılı: kayıtlar 2026 arşivinde bulunur", "3.000 ‖ 0", () => cift(api, { from: "2025-01-01", to: "2025-12-31" }));
  // Arşiv görünümü (?hofArchive=2026): arşiv kendi dosyasından okur, kendini yeniden arşiv diye açmaya kalkmaz.
  await hucre("G36", "arşiv görünümünde 2026", "-17,50 ‖ 3.000", () => cift(api, { ...Y26, hofArchive: "2026" }));
  await hucre("G37", "arşiv görünümünde varsayılan açılış ve Bilanço 31.12.2026", "200 · 35.092,50", async () => { const a = await api.get(`${W}/report-center/${GT}?hofArchive=2026`), b = await rapor(api, "bilanco", { from: "2026-12-31", to: "2026-12-31", hofArchive: "2026" }); return `${a.status} · ${tl(tutar(b.footers[0][b.headers.indexOf("Cari Dönem")]))}`; });
  await hucre("D06", "DEĞİŞMEZ: devirden sonra 2027 Mizanı", "100:7.110 101:1.500 102:6.750 120:6.210 128:1.800 129:-1.000 153:5.882,50 190:1.550 255:5.000 320:-15.760 360:-600 519:-15.500 570:-3.000 591:17,50 770:40", () => mizanBakiye(api, "2027-01-01", "2027-12-31"));
});
await (yeni || ctx).server.close().catch(() => {});
process.exit(bitir());
