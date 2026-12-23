// 2.5.5 `tablo` — BİLANÇO kabul betiği (sunucudan: /report-center/bilanco). Beklenenler KARARDAN ELLE; senaryo kabul-ortak.mjs'te.
//
// ELLE — BİLANÇO 31.12.2026                                                                                    Önceki (31.12.2025)
//   100  15.000 − 2.500 maaş − 6.000 bankaya + 400 taksit + 250 avans = 7.150                                      0
//   101  ikinci çek 1.500 · 102  6.000 − 350 faiz + 4.000 çek − 2.900 havale = 6.750            Hazır Değerler 15.400
//   120  Deniz 3.600 + 8.640 − 1.080 − 4.000 − 1.500 = 5.660; Selin(1) 1.200 − 400 = 800 → 6.460 (Çınar 0; Selin(2) −250 burada DEĞİL)      3.600
//   128  1.800 · 129 −1.000                                                                      Ticari Alacaklar 7.260            3.600
//   153  65 × 90,50 = 5.882,50 · 190 1.550 · 255 5.000
//   AKTİF 15.400 + 7.260 + 5.882,50 + 1.550 + 5.000 = 35.092,50                                                     3.600
//   320  Toptan 10.260 − 2.900 = 7.360 + Emlak 2.400 + 6.000 = 8.400 → 15.760 · 340 Selin(2) 250 · 360 600 (2025-11 mahsubu)                  600
//   519  15.000 + 500 = 15.500 · geçmiş yıl (2025) kârı 3.000 (kapanmamış) · Dönem Net −17,50                      Dönem Net 3.000
//   PASİF 15.760 + 250 + 600 + 15.500 + 3.000 − 17,50 = 35.092,50                                                   3.600
//   HANGİ YANLIŞ KOD HANGİ SAYIYI VERİRDİ: stok defterden (9.050) alınırsa Aktif 38.260; aynı adlı iki Selin netleşirse 120 6.210 ve 340 yok (toplam 34.842,50); 2025 kârı unutulursa Pasif
//   32.092,50; 129 artı yazılırsa Aktif 37.092,50; portföydeki çek unutulursa 33.592,50; Önceki Dönem "geçen yılın aynı günü" ise 30.06'da 0 (doğrusu 3.600).
// 30.06.2026: 100 6.500 · 101 1.500 · 102 9.650 · 120 5.660 · 153 5.882,50 · 190 1.850 · 255 5.000 = 36.042,50 ; 320 18.660 · 360 600 · 519 15.500 · 3.000 · net 3.132,50 − 4.850 = −1.717,50 → 36.042,50.
// 31.01.2027 (devredilmemiş): bakiyeler 31.12 ile aynı → 35.092,50; geçmiş yıllar 3.000 − 17,50 = 2.982,50, Dönem Net 0. Önceki = 31.12.2026.
// 002: Kasa 500 (gelir) · 05.03.2026 hizmet 2.000 + 400 → Mart mahsubu (360 400) · SONRA 10.03.2026 hizmet 1.000 + 200 · 10.11.2025 hizmet 1.000 + 200 (mahsupsuz) · kayıt tahsilatı 300 (336.90).
//   Aktif 100 800 + 120 (2.400 + 1.200 + 1.200) 4.800 = 5.600; Pasif 336 300 + 360 400 + 391 400 + geçmiş yıl 1.000 + Dönem Net 3.500 = 5.600.
import { SAAT, W, apiOf, arsivDosyalari, boot, createUser, defter, devret, footOku, hesapOku, kalemOku, lockAndWait, must, ozet, rapor, satirlar, senaryo, tl, tutar } from "./kabul-ortak.mjs";
import { renameSync } from "node:fs";
import path from "node:path";
const BUGUN_TUTMAZ = Array.from({ length: 31 }, (_, i) => `K${String(i + 1).padStart(2, "0")}`);
const { hucre, bolum, bitir } = defter(BUGUN_TUTMAZ);
const B = "bilanco", FS = `${W}/financial-statements/balance-sheet`;
const gun = (d, ek = {}) => ({ from: d, to: d, ...ek });
const foot = (r, ad, sutun) => tutar((r.footers || []).find(f => f.includes(ad))?.[r.headers.indexOf(sutun)]);
const ikili = r => `${tl(foot(r, "Aktif Toplamı", "Cari Dönem"))} = ${tl(foot(r, "Pasif Toplamı", "Cari Dönem"))} ‖ ${tl(foot(r, "Aktif Toplamı", "Önceki Dönem"))} = ${tl(foot(r, "Pasif Toplamı", "Önceki Dönem"))}`;
const KALEM = "Dönen Varlıklar=30.092,50/3.600 · Hazır Değerler=15.400/0 · Ticari Alacaklar=7.260/3.600 · Stoklar=5.882,50/0 · Diğer Dönen Varlıklar=1.550/0 · Duran Varlıklar=5.000/0 · Maddi Duran Varlıklar=5.000/0 · Kısa Vadeli Yabancı Kaynaklar=16.610/600 · Ticari Borçlar=15.760/0 · Alınan Avanslar=250/0 · Ödenecek Vergi ve Diğer Yükümlülükler=600/600 · Özkaynaklar=18.482,50/3.000 · Dönem Net Kârı (Zararı)=-17,50/3.000 · Geçmiş Yıllar Kârları (Zararları) — Kapanmamış=3.000/0 · Eşleştirilecek Açılış Bakiyeleri (Geçici)=15.500/0";
const ADLAR = KALEM.split(" · ").map(x => x.slice(0, x.lastIndexOf("=")));
const HESAP = "100:7.150/0 101:1.500/0 102:6.750/0 120:6.460/3.600 128:1.800/0 129:-1.000/0 153:5.882,50/0 190:1.550/0 255:5.000/0 320:15.760/0 340:250/0 360:600/600 ·:3.000/0 519:15.500/0";
const neden = (r, baslik) => (r.notes || []).find(n => n.startsWith(`Kesin Değil — ${baslik}:`)) || "yok";

const ctx = await boot({ now: SAAT });
let api = ctx.api, yeni = null;
await bolum("001", async () => {
  await senaryo(api);
  const D = "2026-12-31";
  await hucre("D01", "DEĞİŞMEZ: hesap ucu 31.12.2026 ve 30.06.2026 (aktif = pasif)", "35.092,50 = 35.092,50 · 36.042,50 = 36.042,50", async () => { const o = []; for (const d of [D, "2026-06-30"]) { const { toplamlar: t } = await must("fs", api.get(`${FS}?date=${d}`)); o.push(`${tl(t.aktifMinor)} = ${tl(t.pasifMinor)}`); } return o.join(" · "); });
  await hucre("K01", "katalog: grup, ilk açılış Bugün, tek tarih, ağır", "Mali Tablolar · today · asOf · range · ağır", async () => { const { reports } = await must("katalog", api.get(`${W}/report-center`)); const r = reports.find(x => x.id === B); return r ? `${r.group} · ${r.preset} · ${r.presets} · ${r.params.join(",")} · ${r.agir ? "ağır" : "-"}` : "rapor yok"; });
  let r, rows;
  await hucre("K02", "31.12.2026: grup ve kalemler, cari / önceki", KALEM, async () => { r = await rapor(api, B, gun(D)); rows = satirlar(r); return kalemOku(rows, ADLAR); });
  await hucre("K03", "hesap satırları (129 eksi; hesaplanmış satırda Hesap boş; Dönem Net yinelenmez)", HESAP, () => hesapOku(rows));
  await hucre("K04", "alt satırlar: 101.01, 102.01, 340'ın altında kaynağı 120", "101.01:1.500/0 102.01:6.750/0 120:250/0", () => hesapOku(rows, "alt"));
  await hucre("K05", "ters bakiye satırının adı: Alıcılar … 1 cari alacak bakiyeli", "Alıcılar … Cari Alacak Bakiyeli", () => rows.find(x => x.tur === "alt" && x.hesap === "120")?.kalem || "yok", g => /^Alıcılar.*Cari Alacak Bakiyeli$/.test(g));
  await hucre("K06", "alt satırlar: Aktif, Pasif; fark satırı YOK", "Aktif Toplamı=35.092,50/3.600 · Pasif Toplamı=35.092,50/3.600", () => footOku(r));
  await hucre("K07", "Aktif (Varlıklar) ve Pasif (Kaynaklar) başlıkları tutarsız, sırayla; 0 olan kalem yazılmaz", "Aktif (Varlıklar):boş → Pasif (Kaynaklar):boş · 0'lı satır 0", () => `${rows.filter(x => /^(Aktif|Pasif) \(/.test(x.kalem)).map(x => `${x.kalem}:${tl(x.cari)}`).join(" → ")} · 0'lı satır ${rows.filter(x => x.cari === 0 && x.onceki === 0).length}`);
  await hucre("K08", "özet ve uyarı yok", "35.092,50 · 35.092,50 · Kesin Değil — 3 Neden · uyarı yok", () => [tl(tutar(ozet(r, "Aktif Toplamı"))), tl(tutar(ozet(r, "Pasif Toplamı"))), ozet(r, "Durum"), r.uyari ? "uyarı VAR" : "uyarı yok"].join(" · "));
  await hucre("K09", "nedenler sırasıyla; Önceki Dönem'in nedeni yok", "Tamamlanmamış Açılış · Satışların Maliyeti Tahminidir · Kapanmamış Önceki Yıl", () => (r.notes || []).map(n => (n.startsWith("Kesin Değil — ") ? n.slice(14).split(":")[0] : n)).join(" · "));
  await hucre("K10", "alt başlık", "31.12.2026 Tarihli · Önceki Dönem 31.12.2025", () => r.subtitle);
  await hucre("K11", "Büyük Defter bağları (yılın 1 Ocak'ından güne; 120 kaynağı 120; tahmini 153 ve hesaplanmış satır yok)", "102>102 102.01>102.01 120k>120 153>yok ·>yok · 2026-01-01..2026-12-31", () => {
    const b = (h, t) => rows.find(x => x.hesap === h && x.tur === t)?.link, y = l => (l ? l.hesap : "yok"), l = b("102", "hesap");
    return `102>${y(l)} 102.01>${y(b("102.01", "alt"))} 120k>${y(b("120", "alt"))} 153>${y(b("153", "hesap"))} ·>${y(b("", "hesap"))} · ${l ? `${l.from}..${l.to}` : "bağ yok"}`;
  });
  await hucre("K12", "tarihsiz istek = bugün (31.12.2026)", "35.092,50 = 35.092,50 ‖ 3.600 = 3.600", async () => ikili(await rapor(api, B)));
  await hucre("K13", "30.06.2026: Önceki Dönem geçen yılın 31 Aralık'ı", "36.042,50 = 36.042,50 ‖ 3.600 = 3.600", async () => ikili(await rapor(api, B, gun("2026-06-30"))));
  await hucre("K14", "gelecek gün 31.01.2027: önceki = 31.12.2026; geçmiş yıllar 2.982,50, Dönem Net 0", "35.092,50 = 35.092,50 ‖ 35.092,50 = 35.092,50 · 2.982,50", async () => { const x = await rapor(api, B, gun("2027-01-31")); return `${ikili(x)} · ${tl(satirlar(x).find(s => s.tur === "kalem" && s.kalem.startsWith("Geçmiş Yıllar Kârları (Zararları)"))?.cari)}`; });
  await hucre("K15", "kayıtlardan önceki gün 31.12.2024: satır yok", "0 satır · 0 alt", async () => { const x = await rapor(api, B, gun("2024-12-31")); return `${x.rows.length} satır · ${x.footers.length} alt`; });
  for (const [no, k] of [["K16", "2025-12-31"], ["K17", "2026-03-31"], ["K18", "2026-11-30"]]) await hucre(no, `Dönem Kilidi ${k}: satırlar ve toplam kilitsizle aynı`, "aynı · 35.092,50 = 35.092,50 ‖ 3.600 = 3.600", async () => { await lockAndWait(api.client, k, { body: { force: true } }); const x = await rapor(api, B, gun(D)); return `${JSON.stringify([x.rows, x.footers]) === JSON.stringify([r?.rows, r?.footers]) ? "aynı" : "FARKLI"} · ${ikili(x)}`; });
  await lockAndWait(api.client, "", { body: { force: true } });
  // Biten ay mahsupsuz: Temmuz geri alınır → 191 / 391 açılır: 190 1.850 + 391 300 → Aktif = Pasif 35.392,50; BİLGİ, neden sayısı 3 kalır.
  await hucre("K19", "Temmuz mahsubu geri alınır: bilgi satırı, Durum artmaz; yeniden yapılınca ilk hâl", "Bilgi — Biten Ay Mahsupsuz … Temmuz 2026 · Kesin Değil — 3 Neden · 35.392,50 → 35.092,50", async () => {
    const v = await must("mahsuplar", api.get(`${W}/tax/vat-offset`)); const t = v.offsets.find(o => o.month === "2026-07" && o.status !== "reversed");
    await must("geri al", api.post(`${W}/tax/vat-offset/${t.id}/reverse`, {})); let x = null, hata = null;
    try { x = await rapor(api, B, gun(D)); } catch (e) { hata = e; }
    await must("yeniden", api.post(`${W}/tax/vat-offset`, { month: "2026-07" })); if (hata) throw hata;
    return `${(x.notes || []).at(-1)} · ${ozet(x, "Durum")} · ${tl(foot(x, "Aktif Toplamı", "Cari Dönem"))} → ${tl(foot(await rapor(api, B, gun(D)), "Aktif Toplamı", "Cari Dönem"))}`;
  }, g => g.startsWith("Bilgi — Biten Ay Mahsupsuz: KDV mahsubu yapılmamış ay: Temmuz 2026.") && g.endsWith("Kesin Değil — 3 Neden · 35.392,50 → 35.092,50"));
  const muh = apiOf(await createUser(ctx.server, api.client, { username: "muh1", role: "muhasebe" })), per = apiOf(await createUser(ctx.server, api.client, { username: "per1", role: "personel" })), avk = apiOf(await createUser(ctx.server, api.client, { username: "avk1", role: "avukat" }));
  await hucre("K20", "yetki: Muhasebe / Personel / Avukat", "200 / 403 / 403", async () => (await Promise.all([muh, per, avk].map(u => u.get(`${W}/report-center/${B}`)))).map(x => x.status).join(" / "));
});
await bolum("002", async () => {
  const c = (await must("002", api.post("/api/companies", { name: "İkinci Şirket" }))).company.id, q = `hofCompany=${c}`, ek = { hofCompany: c };
  const post = (ad, url, b) => must(ad, api.post(`${W}/${url}?${q}`, b));
  await hucre("K21", "boş şirket: satır yok", "0 satır · 0 alt", async () => { const x = await rapor(api, B, gun("2026-12-31", ek)); return `${x.rows.length} satır · ${x.footers.length} alt`; });
  await post("kasa", "cash", { kind: "in", amount: "500", description: "Danışmanlık", date: "2026-09-05" });
  await hucre("K22", "tek kayıt: 500 = 500; 001 karışmaz", "500 = 500 ‖ 0 = 0 · Defter Türü: Seçilmedi — Bilgi Amaçlı", async () => { const x = await rapor(api, B, gun("2026-12-31", ek)); return `${ikili(x)} · ${x.subtitle.split(" · ")[0]}`; });
  const m = (await post("cari", "accounts", { name: "Tek Müşteri", type: "customer", phone: "0500 111 22 33" })).id;
  const hizmet = (gunu, fiyat) => post(`hizmet ${gunu}`, "invoices", { kind: "sale", accountId: m, issueDate: gunu, lines: [{ name: "Hizmet", qty: 1, unitPrice: fiyat, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: gunu }, force: true, cashForce: true });
  await hizmet("2026-03-05", 2000); await post("Mart mahsubu", "tax/vat-offset", { month: "2026-03" }); await hizmet("2026-03-10", 1000); await hizmet("2025-11-10", 1000);
  await post("kayıt tahsilatı", "cases/DOSYA-1/payments", { amount: "300", date: "2026-11-20", method: "cash", caseTitle: "Dosya 1" });
  let x;
  await hucre("K23", "002: Aktif = Pasif 5.600; önceki 1.200", "5.600 = 5.600 ‖ 1.200 = 1.200", async () => { x = await rapor(api, B, gun("2026-12-31", ek)); return ikili(x); });
  await hucre("K24", "neden: KDV Mahsubu Güncel Değil", "… Mart 2026: Hesaplanan KDV 400,00 TL iken 600,00 TL", () => neden(x, "KDV Mahsubu Güncel Değil"), g => g.includes("Mart 2026: Hesaplanan KDV 400,00 TL iken 600,00 TL"));
  await hucre("K25", "neden: önceki yılın mahsupsuz ayı", "… Kasım 2025", () => neden(x, "Önceki Yıl KDV Mahsubu Yapılmamış"), g => g.includes("Kasım 2025"));
  await hucre("K26", "neden: Sınıflandırılmamış Tahsilat", "… 336.90: 300,00 TL", () => neden(x, "Sınıflandırılmamış Tahsilat"), g => g.includes("336.90: 300,00 TL"));
  await hucre("K27", "aynı dosyada Gelir Tablosu: bu üç nedenin hiçbiri yok, Dönem Net 3.500", "3.500 · Kesin Değil nedeni yalnız Bilgi Amaçlı", async () => { const g = await rapor(api, "gelir-tablosu", { from: "2026-01-01", to: "2026-12-31", ...ek }); return `${tl(tutar(g.footers.at(-1)[g.headers.indexOf("Cari Dönem")]))} · Kesin Değil nedeni yalnız ${(g.notes || []).filter(n => n.startsWith("Kesin Değil — ")).map(n => n.slice(14).split(":")[0]).join(", ")}${/KDV Mahsubu|Sınıflandırılmamış Tahsilat/.test((g.notes || []).join(" ")) ? " + BİLANÇO NEDENİ" : ""}`; });
});
await bolum("devir", async () => {
  yeni = await devret(ctx); api = yeni.api;
  const dosya = path.join(yeni.server.dataDir, (await arsivDosyalari(yeni.server.dataDir))[0]);
  renameSync(dosya, `${dosya}.saklandi`);
  await hucre("K28", "arşiv yok (hiç açılmadan alındı): 31.01.2027 Önceki BOŞ; 31.12.2026 → 503", "35.092,50 = 35.092,50 ‖ boş = boş · 503 mali-tablo-arsiv", async () => { const a = await rapor(api, B, gun("2027-01-31")), b = await api.get(`${W}/report-center/${B}?from=2026-12-31&to=2026-12-31`); return `${ikili(a)} · ${b.status} ${b.code || ""}`; });
  renameSync(`${dosya}.saklandi`, dosya);
  await hucre("K29", "devredilmiş yılda 'Geçen Yıl Sonu': iki sütun da arşivden", "35.092,50 = 35.092,50 ‖ 3.600 = 3.600 · 31.12.2026 (2026 Arşivi) Tarihli ya da benzeri", async () => { const a = await rapor(api, B, gun("2026-12-31")); return `${ikili(a)} · ${a.subtitle}`; }, g => g.startsWith("35.092,50 = 35.092,50 ‖ 3.600 = 3.600 · ") && g.split("(2026 Arşivi)").length === 3);
  await hucre("K30", "2027 dosyası 31.01.2027: önceki 31.12.2026 arşivden, Aktif = Pasif", "35.092,50 = 35.092,50 ‖ 35.092,50 = 35.092,50", async () => ikili(await rapor(api, B, gun("2027-01-31"))));
  await hucre("D02", "DEĞİŞMEZ: hesap ucu 2027 dosyasında 31.01.2027", "35.092,50 = 35.092,50", async () => { const { toplamlar: t } = await must("fs", api.get(`${FS}?date=2027-01-31`)); return `${tl(t.aktifMinor)} = ${tl(t.pasifMinor)}`; });
  // EK DENETİM (veri tabanına elle yazılmış tek yanlı fiş — programın üretemeyeceği veri): 255 borç 3.000 + 2.500, karşılığı yok → fark 5.500; Pasif DEĞİŞMEZ.
  await hucre("K31", "Aktif ≠ Pasif: üçüncü alt satır + kırmızı cümle, denkleştirme yok", "Aktif 40.592,50 · Pasif 35.092,50 · fark 5.500 · Aktif ile Pasif eşit değil: …", async () => {
    const db = yeni.app.db, now = "2027-01-04T09:00:00.000Z";
    db.prepare("INSERT INTO ledger_vouchers (id, year, no, date, type, journal_class, description, source, request_key, line_count, total_minor, created_by, created_at) VALUES ('ek-1', 2027, 900, '2027-01-04', 'manual', 'ordinary', 'ek denetim', '', 'ek-1', 2, 550000, 'test', ?)").run(now);
    for (const [seq, m] of [[1, 300000], [2, 250000]]) db.prepare("INSERT INTO ledger_voucher_lines (voucher_id, seq, account, debit_minor) VALUES ('ek-1', ?, '255', ?)").run(seq, m);
    const a = await rapor(api, B, gun("2027-01-31"));
    return `Aktif ${tl(foot(a, "Aktif Toplamı", "Cari Dönem"))} · Pasif ${tl(foot(a, "Pasif Toplamı", "Cari Dönem"))} · fark ${tl(foot(a, "Aktif ile Pasif Arasındaki Fark", "Cari Dönem"))} · ${a.uyari || "uyarı yok"}`;
  }, g => g.startsWith("Aktif 40.592,50 · Pasif 35.092,50 · fark 5.500 · Aktif ile Pasif eşit değil: Aktif Toplamı 40.592,50 TL, Pasif Toplamı 35.092,50 TL, fark 5.500,00 TL."));
});
await (yeni || ctx).server.close().catch(() => {});
process.exit(bitir());
