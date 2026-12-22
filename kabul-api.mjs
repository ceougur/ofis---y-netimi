// KABUL (API + metin + PDF) — devir iletilerinde tek düğme adı, Yenile bağlamı, Devir Raporu adı ve PDF kutuları. Beklenen: karar metinleri (iş emrinin önce → sonra tablosu).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { KOK, al, hucre, esit, bitir, startTestServer, loginAdmin } from "./ortak.mjs";
const BUGUN_TUTMAZ = ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "M11", "M12", "M13", "M14", "P1", "P2", "P3", "R1", "R2"];
const { apiOf, must, pdfText, xlsxSheets } = await al("test/banka-210-ortak.mjs");
const { previewOf, NOW } = await al("test/fixtures/devir-d4b1-ortak.mjs");
const { basicScenario, takas, ROOT, K } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const I = await al("server/lib/devir/iletiler.mjs");
const P = await al("server/lib/devir/preflight.mjs");
const R = await al("server/lib/devir/report.mjs");
const DUGME = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın.";
const YENILE = "Düzeltme oturumunda Bitir'e yeniden basın";
const srv = await startTestServer({ now: NOW });
const api = apiOf(await loginAdmin(srv));
await basicScenario(api);
const adimlar = i => i?.neYapmali ?? null;

// ---- ön denetim iletileri (gerçek ön izleme)
await must("fatura", api.post("/api/workspace/accounts", { name: "Faturalı Cari", type: "customer" })).then(async c => {
  const kes = (tarih, tutar) => must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: c.id, issueDate: tarih, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-31" }, force: true }));
  await kes("2026-12-12", 1000);
  await must("mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  await kes("2026-12-20", 500);
});
const p1 = await previewOf(api);
const kdv = p1.result?.onDenetim?.durdurur?.find(x => x.kod === "kdv-mahsup-sonrasi-degisti");
await hucre("M1", "KDV iletisi (mahsuptan sonra değişen ay): son adım ekrandaki düğmeyi söyler", async () => esit(DUGME, adimlar(kdv)?.at(-1)));
await hucre("D1", "DEĞİŞMEZ: aynı KDV iletisinin öbür adımları ve sayıları aynen", async () => esit([3, true, true], [adimlar(kdv)?.length, /Aralık 2026 satırında Geri Al'ı seçin/.test(adimlar(kdv)?.[0]), /200,00 TL iken 300,00 TL oldu/.test(kdv?.neOldu)]));
// ---- devri başlatma redleri
await hucre("M2", "ön izlemesiz başlatma reddi: 1. adım aynı düğme", async () => { const r = await api.post("/api/admin/devir/uygula", { company: ROOT, cutoff: K, option: "borc-alacak", previewId: "" }); return esit([409, DUGME], [r.status, adimlar(r.data?.ileti)?.[0] ?? null]); });
await hucre("M3", "ön izlemeden sonra kayıt girilince red: 1. adım aynı düğme, sonraki iki adım aynen", async () => {
  const ileti = I.onIzlemeBayatIletisi({ onIzlemeAni: "2027-01-05T07:00:00Z" });
  return esit([DUGME, "Yeni ön izlemenin sayılarını ve Devir Raporu'nu inceleyin.", "Sayılar doğruysa devri yeniden onaylayın."], adimlar(ileti));
});
await hucre("M4", "'Ön Denetim Devri Durdurdu' özeti: aynı düğme", async () => esit(["Aşağıdaki her nedenin yapılacaklarını sırayla uygulayın.", DUGME, "Durduran neden kalmayınca devri yeniden onaylayın."], adimlar(I.devirUygulamaIletisi("on-denetim", { adet: 2 }))));
// ---- dondurma ve ters kayıt adımları (ön denetimin kendi çağrısı)
const kural = P.devirPreflight({ K, kuralFarki: { satir: 0, altDefter: 1, altDefterSatirlari: [{ hesap: "120", alt: "", cari: "c1", cariAd: "Cari 1", minor: -1000 }], tutarMinor: 0, dondurmaSuruyor: false, kilit: K, kapsam: K, fisTarihi: "2027-01-01", kaynakSayisi: 1, kOncesiFark: false, eskiYil: null, fisSatirlari: [], etkinFisler: [] } }, null, { isRoot: true, today: "2027-01-10" }).durdurur.find(x => x.kod === "kural-farki-alt-defter");
await hucre("M5", "dondurma iletisi: 'Dondurma bitince' aynı düğme", async () => esit("Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın.", adimlar(kural)?.at(-1)));
await hucre("D2", "DEĞİŞMEZ: dondurma iletisinin kilit adımları aynen", async () => esit(["Yönetim › Sistem › Dönem Kilidi'nde Kilidi Kaldır'ı seçin.", "Sonra Son Kapalı Gün (Dahil) alanına 31.12.2026 yazıp Kilitle'yi seçin; kilitli dönem güncel kuralla yeniden donar."], adimlar(kural)?.slice(0, 2)));
// ---- Devri Yenile bağlamı: aynı söz oturumun diline döner
const Y = P.yenileAdimi;
await hucre("M6", "Yenile'de ana adım → 'Bitir'e yeniden basın'", async () => esit(YENILE, Y("Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın.")));
await hucre("M7", "Yenile'de dondurma / düzeltme adımı → oturumun dili", async () => esit(["Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın", "Düzeltmeden sonra düzeltme oturumunda Bitir'e yeniden basın"], [Y("Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın"), Y("Düzeltmeden sonra Ön Denetim adımında Yeniden Denetle'ye basın.")]));
await hucre("M8", "Yenile'de banka / POS iletisinin son adımı → oturumun dili", async () => esit([YENILE, "Sonra düzeltme oturumunda Bitir'e yeniden basın"], [Y("Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın"), Y("Sonra Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın")]));
await hucre("D3", "DEĞİŞMEZ: Yenile'de öbür çeviriler (mahsup adımı, saklı eski söz, yabancı adım)", async () => esit(["Düzeltme oturumunda Aralık 2026'yı mahsup edin, sonra Bitir'e yeniden basın", "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın", YENILE, "Faturalar'da belgeyi açın"], [Y("Devirden önce Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın"), Y("Dondurma bitince Ön İzleme'yi yeniden başlatın"), Y("Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın."), Y("Faturalar'da belgeyi açın")]));
// ---- banka / POS iletileri
await hucre("M9", "Hesabı Atanmamış Banka Bakiyesi: son adım", async () => esit("Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın.", adimlar(I.devirTakasIletisi("atanmamis-banka", { kalemler: [{ hesap: "102", ad: "Eski Hesap", minor: 5000 }], kesim: K, onIzleme: true }))?.at(-1)));
await hucre("M10", "Bankaya Geçmemiş POS: son adım", async () => esit("Sonra Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın.", adimlar(I.devirTakasIletisi("pos-bekleyen-kismi", { kalemler: [], kesim: K }))?.at(-1)));
// ---- tek ad: kullanıcıya giden hiçbir devir iletisinde 'Ön İzleme'yi yeniden başlat…' kalmaz
await hucre("M11", "bütün devir iletilerinde 'Ön İzleme'yi yeniden başlat' sözü 0", async () => {
  const kodlar = [...I.DEVIR_UYGULAMA_KODLARI.map(k => [k, I.devirUygulamaIletisi(k)]), ...(I.DEVIR_TAKAS_KODLARI || []).map(k => [k, I.devirTakasIletisi(k)]), ...["DEVIR_K_31_ARALIK", "DEVIR_K_GELECEK", "DEVIR_SECENEK"].map(k => [k, I.onIzlemeReddiIletisi(k)]), ["beklenmeyen-hata", I.beklenmeyenHataIletisi()], ["bayat", I.onIzlemeBayatIletisi({})]];
  const kalan = kodlar.filter(([, i]) => /Ön İzleme'yi (yeniden )?başlat/.test((i.neYapmali || []).join(" "))).map(([k]) => k);
  return { beklenen: [], gorulen: kalan, tuttu: kalan.length === 0 && kodlar.length > 15 };
});
await hucre("M12", "bellekten düşen ön izleme (404): aynı düğme", async () => { const r = await api.get("/api/admin/devir/preview/onizleme-yok"); return esit([404, DUGME], [r.status, adimlar(r.data?.ileti)?.[0] ?? null]); });
await hucre("M13", "001 devri açılışta uygulanamadı iletisi: aynı düğme", async () => esit([DUGME, "Devri yeniden onaylayın."], adimlar(I.devirTakasIletisi("hazirlik-uygulanmadi", { yil: "2026" }))));
// M11 yalnız parametresiz iletileri dolaşır; ön denetimin öbür dalları (439, 452, 627), 316 / 319 ve uç reddi (436) kaynakta sayılır. Tanınan eski kalıp (yenileAdimi) ve yorum sayılmaz.
await hucre("M14", "kaynakta kullanıcıya yazılan adımlarda 'Ön İzleme'yi (yeniden) başlat' 0", async () => {
  const { readFileSync } = await import("node:fs");
  const kalan = [];
  for (const f of ["server/lib/devir/preflight.mjs", "server/lib/devir/iletiler.mjs", "server/routes/devir.mjs"])
    readFileSync(`${process.env.KOK}/${f}`, "utf8").split(/\r?\n/).forEach((l, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(l) || /^\s*const (?!RESTART\b)[A-Z_0-9]+ = /.test(l)) return; // yorum; saklı eski sözün sabiti
      if (/["`][^"`]*Ön İzleme'yi (yeniden )?başlat/.test(l.replace(/\s\/\/ .*$/, "").replace(/=== "[^"]*"/g, ""))) kalan.push(`${f.split("/").pop()}:${i + 1}`);
    });
  return esit([], kalan);
});
await hucre("D4", "DEĞİŞMEZ: iletiler dört alanlı ve temiz (iç kod, İngilizce, boş alan yok)", async () => {
  const kirli = [kdv, kural, I.onIzlemeBayatIletisi({}), I.devirUygulamaIletisi("on-denetim", { adet: 1 }), ...I.DEVIR_GERI_AL_KODLARI.map(k => I.devirGeriAlIletisi(k, { yil: "2026" }))].flatMap(i => I.iletiDenetimi(i));
  return esit([], kirli.map(k => k.neden));
});

// ---- Devir Raporu: ad, sayı, PDF. Yeni sunucu: satış 10.000, gider 4.000 (KDV'siz borç kaydı ve kasa gideri)
const s2 = await startTestServer({ now: NOW });
const a2 = apiOf(await loginAdmin(s2));
await must("açılış", a2.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
const c2 = await must("cari", a2.post("/api/workspace/accounts", { name: "Satış Carisi", type: "customer" }));
await must("satış", a2.post(`/api/workspace/accounts/${c2.id}/entries`, { kind: "debt", amount: "10000", date: "2026-12-05", note: "Aralık satışı" }));
await must("tahsilat", a2.post(`/api/workspace/accounts/${c2.id}/entries`, { kind: "in", amount: "10000", date: "2026-12-20", note: "tahsilat", method: "cash", cashForce: true }));
await must("gider", a2.post("/api/workspace/cash", { kind: "out", amount: "4000", date: "2026-12-21", description: "gider" }));
const p2 = await previewOf(a2);
const kap = p2.result.rapor.rows.filter(r => r[0] === "Kapanış");
const satir = kod => kap.find(r => String(r[1]).startsWith(kod));
const AD = " — Kapanış Öncesi / Kapanış Sonrası / Kapanış Tutarı";
await hucre("R1", "Kapanış satırının adı üç sütunu söyler (602 ve 590)", async () => esit([true, true], [satir("602")?.[2].endsWith(AD), satir("590")?.[2].endsWith(AD)]));
await hucre("D5", "DEĞİŞMEZ: Kapanış sayıları (602 → 10.000, gider 770 → 4.000, 590 → 6.000; Dönem Net Kârı farkı 0) ve sütun başlıkları", async () => esit([["-10.000,00 TL", "0,00 TL", "-10.000,00 TL"], ["4.000,00 TL", "0,00 TL", "4.000,00 TL"], ["0,00 TL", "-6.000,00 TL", "6.000,00 TL"], ["6.000,00 TL", "6.000,00 TL", "0,00 TL"], ["Bölüm", "Kod", "Ad", "Arşiv (Kesim Günü)", "Yeni Yıl (Açılış Günü)", "Fark"]], [satir("602")?.slice(3, 6), satir("770")?.slice(3, 6), satir("590")?.slice(3, 6), kap.find(r => r[1] === "TOPLAM")?.slice(3, 6), p2.result.rapor.headers]));
await hucre("R2", "2.5.2'nin saklı raporu okunurken Kapanış adı yeni adla, sayılar ve satır sayısı aynen, girdi değişmez", async () => {
  const sakli = JSON.parse(readFileSync(path.join(KOK, "test/fixtures/devir-dz1-252-sakli-rapor.json"), "utf8")).rapor;
  const once = JSON.stringify(sakli);
  const y = R.readableStoredReport(sakli);
  const k = r => r.rows.filter(x => x[0] === "Kapanış" && x[1] !== "TOPLAM" && !String(x[1]).startsWith("Önceki"));
  return esit([true, true, true, true], [k(y).every(r => r[2].endsWith(AD)), JSON.stringify(k(y).map(r => r.slice(3))) === JSON.stringify(k(sakli).map(r => r.slice(3))), y.rows.length === sakli.rows.length, JSON.stringify(sakli) === once]);
});
const pdf = async (cl, url) => pdfText((await cl.client.raw("GET", url)).buffer);
/** Üst bilgi kutularının metni: tablo başlığından ('Bölüm') öncesi. */
const kutular = t => t.split(/\nBölüm\n/)[0];
const kutu = (t, etiket, sonra) => { const m = new RegExp(`${etiket}\\n([\\s\\S]*?)\\n${sonra}`).exec(kutular(t)); return m ? m[1].replace(/\s+/g, " ").trim() : null; };
const tek = v => String(v ?? "").replace(/\s+/g, "");
const kutuDenetimi = (t, rapor) => {
  const veri = Object.fromEntries(rapor.summary);
  return [/…/.test(kutular(t)), kutu(t, "Cari Bakiye Tipi", "Defter Türü"), tek(kutu(t, "Veri Sürümü", "Devri Durduran")).replace(/-/g, "") === tek(veri["Veri Sürümü"]).replace(/-/g, "")];
};
const t2 = await pdf(a2, `/api/admin/devir/preview/${p2.id}/report.pdf`);
await hucre("P1", "ön izleme PDF'i (dikey): üst kutularda '…' yok, Cari Bakiye Tipi ve Veri Sürümü tam", async () => esit([false, "Borç ve Alacakları Aktar", true], kutuDenetimi(t2, p2.result.rapor)));
await hucre("P2", "'Not' kutusu kısa ve tam: 'Kâr / zarar vergi öncesidir.' (rapor verisi ve PDF)", async () => esit(["Kâr / zarar vergi öncesidir.", true], [Object.fromEntries(p2.result.rapor.summary).Not, /\nNot\nKâr \/ zarar vergi\s+öncesidir\.$/.test(kutular(t2))]));
await hucre("D6", "DEĞİŞMEZ: 590 / 591 açıklaması raporun 'Bilgi' satırında tam durur", async () => esit("590 Dönem Net Kârı / 591 Dönem Net Zararı vergi öncesi dönem sonucudur; vergi karşılığı ve kâr dağıtımı mali müşavirin işidir.", p2.result.rapor.rows.find(r => r[0] === "Listeler" && r[1] === "Bilgi")?.[2]));
const is = await takas(a2, {});
await hucre("P3", "uygulanmış Devir Raporu PDF'i (yatay): üst kutularda '…' yok", async () => {
  if (is.job.state !== "done") throw new Error(`devir ${JSON.stringify(is.job.nedenler).slice(0, 200)}`);
  // 001'in arşivi yeniden başlatmadan sonra okunur
  await s2.app.close();
  const s3 = await startTestServer({ now: NOW, dataDir: s2.dataDir, backupDir: s2.backupDir });
  const a3 = apiOf(await loginAdmin(s3));
  const rapor = (await must("rapor", a3.get(`/api/admin/devir/rapor?company=${ROOT}&year=2026`))).rapor;
  const t = await pdf(a3, `/api/admin/devir/rapor.pdf?company=${ROOT}&year=2026`);
  await s3.app.close();
  return esit([false, "Borç ve Alacakları Aktar", true], kutuDenetimi(t, rapor));
});
// ---- ortak PDF çizimi: kesilen değer yoksa yerleşim bayt bayt aynı (özet 2.5.3'te ölçüldü)
const { reportPdf } = await al("server/lib/report-files.mjs");
const ozetSha = summary => createHash("sha256").update(reportPdf({ title: "Deneme", subtitle: "Alt", headers: ["Ad", "Tutar"], types: ["", "money"], rows: [["Bir", "10,00"], ["İki", "20,00"]], footers: null, summary }, { now: new Date("2027-01-05T07:00:00Z"), companyLabel: "001 · Deneme", userName: "Yönetici" })).digest("hex").slice(0, 16);
const UC = [["Toplam", "30,00 TL"], ["Uzunca Özet Başlığı Burada", "1"], ["Durum", "Tamam"]];
const ON_IKI = Array.from({ length: 12 }, (_, i) => [`Kutu ${i + 1}`, i % 2 ? "33.114,25 TL" : "Tamam"]);
await hucre("D7", "DEĞİŞMEZ: değeri sığan raporun PDF'i bayt bayt aynı (3 kutu, 12 kutu)", async () => esit(["568989f4b3db1348", "ebace369da3f9c1a"], [ozetSha(UC), ozetSha(ON_IKI)]));
bitir(BUGUN_TUTMAZ);
await srv.close();
process.exit();
