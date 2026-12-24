// KABUL — İKİNCİ YIL DEVRİ (S-KD3-3 = a: iki kez devredilmiş dosya hiç devredilmemiş gibi). İkiz: 05.01.2027'de 31.12.2026, 05.01.2028'de 31.12.2027 kilitlenir. Devirli: aynı günlerde programın kendi devri.
// Bekleyen POS hücreleri ayrı şirketlerde: devir durursa yalnız o hücre düşer. Beklenen ELLE; döküm her hücrenin üstünde.
import { boot, saat, dosyaAc, yurut, cariOku, mutabakat, guvenli, bitis, dene, kart, fat, nakit, iade, borc, karttan, dagit, supheli, supheliCikar, kapat, kimlik, liveOf, read } from "./ortak-kabul.mjs";
const [K1, K2, OCAK, SUBAT] = ["2026-12-31", "2027-12-31", "2028-01-20", "2028-02-20"], KILIT = { "2027-01-05": K1, "2028-01-05": K2 };
const iadeIptal = (g, sira) => [g, (p, o) => p.iptal(o.iade[sira])];
const pos = (g, t, taksit, fatura = "") => [g, async (p, o) => { await p.kayit(o.C, "in", t, g, { method: "card", posId: o.pos, posInstallments: taksit, ...(fatura ? { invoiceId: kimlik(o, fatura) } : {}) }); }];
const aktar = g => [g, (p, o) => p.ok("bankaya geçir", p.api.post(p.w("bank/settle"), {}))];
const H = {
  // Y1: 4 adet × 50 = 200. 10.03.2027 iade 3 (150), 10.03.2028 iade 1 (50) → 0. Beşinci adet RET.
  Y1: { ad: "iade sınırı: 4 adet, 2027'de 3, 2028'de 1, sonra 1 daha", adim: [fat("f", "2026-12-01", 200, "2027-02-10"), iade("2027-03-10", "f", 150), iade("2028-01-10", "f", 50), dene("fazla", iade("2028-01-11", "f", 50))], b: "0 / 0 ·  · 0 · 0" },
  // Y2: 2027'deki iade iptal edilmiş → 2028'de 4 adedin hepsi iade edilebilir → 0.
  Y2: { ad: "iptal edilmiş 2027 iadesi sayılmaz", adim: [fat("f", "2026-12-01", 200, "2027-02-10"), iade("2027-03-10", "f", 150), iadeIptal("2027-03-12", 0), iade("2028-01-10", "f", 200)], b: "0 / 0 ·  · 0 · 0" },
  // Y3: 6 adet; 20.12.2026'da 1, 10.03.2027'de 2 iade → açık 150, kalan iade edilebilir 3 (yalnız 2026 arşivine bakan 5).
  Y3: { ad: "iki ayrı yılda iade", adim: [fat("f", "2026-12-01", 300, "2027-02-10"), iade("2026-12-20", "f", 50), iade("2027-03-10", "f", 100)], b: "150 / 150 ·  · 150 · 0" },
  // Y4: 800 − 500 = 300, vade 10.02.2028.
  Y4: { ad: "kısmen ödenmiş fatura", adim: [fat("f", "2026-12-01", 800, "2028-02-10"), nakit("2026-12-10", 500, "f")], b: "0 / 300 ·  · 300 · 0" },
  // Y5: 300'ün 100'ü şüpheli → 20.02.2028'de şüphesiz 200 gecikir.
  Y5: { ad: "bir kısmı şüpheli fatura", adim: [fat("f", "2026-12-01", 300, "2028-02-10"), supheli("2026-12-10", 100)], b: "0 / 200 ·  · 300 · 100" },
  // Y6: 3×250 (15.01.2028'den); 2026'da 3. taksite 250, 2028'de 1.'ye 250 → açık yalnız 15.02.
  Y6: { ad: "taksite yazılmış tahsilat iki devirden geçer", adim: [kart("a", "2026-12-02", 750, 3, "2028-01-15"), karttan("2026-12-12", "a", 3, 250), karttan("2028-01-10", "a", 1, 250)], b: "0 / 250 · 250@15.02 · 250 · 0" },
  // Y7: 20.12.2026 bağsız 350: ortada a (bugünkü vadesi 01.03.2028) 400 ve f (15.01.2028) 250 → f 250, a 100. 01.06.2027 bağsız 100 → a. a = 200, Gecikmiş 0. Parayı kartta bırakan: f 200 + kart 0.
  Y7: { ad: "iki yılın bağsız parası + 2028'de ileri alınan kart", adim: [kart("a", "2026-11-01", 400, 1, "2028-01-10"), fat("f", "2026-11-05", 250, "2028-01-15"), nakit("2026-12-20", 350), nakit("2027-06-01", 100), dagit("2028-01-06", "a", 1, "2028-03-01")], b: "0 / 0 · 200@01.03 · 200 · 0" },
  // Y8: yalnız 2027'de olan işlem: 01.03.2027 kart 3×200 (15.01.2028'den), 10.06.2027'de 3. taksite 200. İlk devrin geçmişini bırakıp ikinciyi yazmayan kod: 0 / 200.
  Y8: { ad: "2027'de açılmış kart, taksite yazılmış", adim: [kart("a", "2027-03-01", 600, 3, "2028-01-15"), karttan("2027-06-10", "a", 3, 200)], b: "200 / 400 · 200@15.01 200@15.02 · 400 · 0" },
  // Y9: kart 450; 150 şüpheliye alınır, 10.02.2027'de çıkarılır → kartın tamamı 450 açık.
  Y9: { ad: "şüpheliden çıkarılmış kart payı", adim: [kart("a", "2026-12-01", 450, 1, "2028-02-01"), supheli("2026-12-10", 150), supheliCikar("2027-02-10")], b: "0 / 450 · 450@01.02 · 450 · 0" },
  // Y10 (H18): fatura 400'ün tamamı ilk kayıtla (02.12) şüpheli; 10.12'deki 150 kartın 300'ünden. Kart 15.12'de Borçta Kalsın → kalan 150 ertesi günden gecikmiş (S205 = A). Fatura vadesi 10.06.2028, okumalardan sonra. Payın kartını ikinci devirde düşüren kod: 0.
  Y10: { ad: "kapatılmış kartın şüpheli payı iki devirden geçer", adim: [fat("f", "2026-12-01", 400, "2028-06-10"), supheli("2026-12-02", 400), kart("a", "2026-12-05", 300, 1, "2027-01-10"), supheli("2026-12-10", 150), kapat("2026-12-15", "a")], b: "150 / 150 ·  · 700 · 550" },
};
const HP = {
  // P1: 700 − POS 450 = 250 (vade 10.02.2027 geçmiş). 30.12.2027 satışı, valör 2 iş günü → 03.01.2028: 31.12'de bankaya geçmemiş. 07.01'de geçer: 102 = 450, açık yine 250. İki kez düşen −200, düşmeyen 700.
  P1: { ad: "faturaya bağlı bekleyen POS", adim: [fat("f", "2026-12-01", 700, "2027-02-10"), pos("2027-12-30", 450, 1, "f"), aktar("2028-01-07")], b: "250 / 250 ·  · 250 · 0", banka: 450 },
  // P2: 900 − 600 = 300; üç taksitin ilk ikisi 2027'de, sonuncusu 2028'de bankaya geçer (toplam 600).
  P2: { ad: "taksitli POS, bir kısmı bankaya geçmiş", adim: [fat("f", "2026-12-01", 900, "2027-02-10"), pos("2027-10-15", 600, 3, "f"), aktar("2027-12-24"), aktar("2028-02-01")], b: "300 / 300 ·  · 300 · 0", banka: 600 },
  // P3 (bugün doğru, bekçi): faturasız borç 500, bağsız POS 320 → 180.
  P3: { ad: "faturasız borç + bağsız bekleyen POS", adim: [borc("2026-12-01", 500), pos("2027-12-30", 320, 1), aktar("2028-01-07")], b: "180 / 180 ·  · 180 · 0", banka: 320 },
};
// Bugün (4dc6c5185), nedeni okunarak: P1, P2'de ikinci devir DURUR (Mutabakat "Fatura kapama bağı ve mahsup fişleri"); Y1'de 5. adet kabul; Y3'te 5; Y4, Y5'te ad 'Borç Yaz'; Y6 409; Y7, Y8 en eskiye yazılır; tablo yok.
const BUGUN_TUTMAZ = ["Y1-devirli", "Y1-fazla-devirli", "Y3-arama-devirli", "Y4-acik-devirli", "Y5-acik-devirli", "Y6-devirli", "Y7-devirli", "Y8-devirli", "Y10-devirli", "Y10-kimlik", "P1-devirli", "P1-banka-devirli", "P2-devirli", "P2-banka-devirli", "Y-geçmiş"];
const s = saat("2026-10-01"), side = await boot({ now: s.now }), api = side.api, HEPSI = { ...H, ...HP }, D = {};
D.ikiz = await dosyaAc(api, "İkiz", H, { kilit: KILIT }); D.devirli = await dosyaAc(api, "Devirli", H, { devir: KILIT });
for (const no in HP) for (const [ad, ek] of [["ikiz", { kilit: KILIT }], ["devirli", { devir: KILIT }]]) {
  const d = D[`${no}-${ad}`] = await dosyaAc(api, `${no} ${ad}`, { [no]: HP[no] }, ek), p = d.p; await api.post(p.w("bank/setup/dismiss"), {});
  const hesap = (await p.ok("banka hesabı", api.post(p.w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  await p.ok("POS", api.post(p.w("bank/pos"), { name: "Ofis POS", bankAccountId: hesap, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "0" }, { installments: 3, rate: "0" }] }));
  d.O[no].pos = read(liveOf(side, d.co), "SELECT id FROM pos_terminals")[0].id;
}
const gor = {}, ek = {};
const oku = gun => async ds => { for (const [ad, d] of Object.entries(ds)) for (const no in d.O) try { ((gor[ad] ||= {})[no] ||= {})[gun] = await cariOku(d.p, d.O[no]); } catch (e) { d.O[no].ret.push(`okuma ${gun}: ${String(e.message).slice(0, 200)}`); } };
const kalanIade = async ds => { for (const ad of ["ikiz", "devirli"]) { const { p, O } = ds[ad]; const r = await api.get(p.w(`invoices/returnable?side=sale&account=${O.Y3.C}`)); ek[ad] = String(r.data?.invoices?.[0]?.lines?.[0]?.left ?? "listede yok"); } };
await yurut({ s, api, H: HEPSI, dosyalar: D, gunde: { "2028-01-15": kalanIade, [OCAK]: oku(OCAK), [SUBAT]: oku(SUBAT) } });
const hata = (d, no) => { if (d.durdu) throw new Error(d.durdu); if (d.O[no].ret.length) throw new Error(d.O[no].ret.join(" // ")); };
for (const no in HEPSI) for (const dosya of ["ikiz", "devirli"]) { const ad = HP[no] ? `${no}-${dosya}` : dosya, d = D[ad]; await guvenli(`${no}-${dosya}`, HEPSI[no].ad, HEPSI[no].b, () => { hata(d, no); const [a, b] = [gor[ad][no][OCAK], gor[ad][no][SUBAT]]; return `${a.gec} / ${b.gec} · ${b.kart} · ${b.bakiye} · ${b.supheli}`; }); }
for (const ad of ["ikiz", "devirli"]) {
  const d = D[ad], { p, O } = d;
  await guvenli(`Y1-fazla-${ad}`, "beşinci adet reddedilir, sayıyla", "RET, en çok 0 Adet, faturada 4, önce iade edilen 4", () => { hata(d, "Y1"); const m = O.Y1.yanit.fazla; return m.startsWith("RET") && m.includes("en çok 0 Adet iade edilebilir (faturada 4, önce iade edilen 4)") ? "RET, en çok 0 Adet, faturada 4, önce iade edilen 4" : m; });
  await guvenli(`Y3-arama-${ad}`, "Satıştan İade penceresinde iade edilebilir", "3", () => { hata(d, "Y3"); return ek[ad]; });
  for (const [no, tutar, kalan] of [["Y4", 800, 300], ["Y5", 300, 300]]) await guvenli(`${no}-acik-${ad}`, "Açık Faturalar: tek satır, kendi numarası · günü · Fatura Tutarı · Kalan", `1 satır · no doğru · 01.12.2026 · ${tutar} · ${kalan}`, async () => { hata(d, no); const { satirlar: r } = await p.acikFaturalar(O[no].C); return `${r.length} satır · no ${r[0]?.no === O[no].fat.f.no ? "doğru" : r[0]?.no} · ${r[0]?.gun} · ${r[0]?.tutar / 100} · ${r[0]?.kalan / 100}`; });
  await guvenli(`DEĞİŞMEZ-mutabakat-${ad}`, "Mutabakat Testi", "yeşil", () => mutabakat(p));
}
for (const no in HP) for (const dosya of ["ikiz", "devirli"]) { const d = D[`${no}-${dosya}`]; await guvenli(`${no}-banka-${dosya}`, "102 Bankalar (hepsi geçince) · bekleyen POS · Mutabakat", `${HP[no].banka} · 0 · yeşil`, async () => { hata(d, no); return `${(await d.p.hesap("102")) / 100} · ${read(liveOf(side, d.co), "SELECT COALESCE(SUM(gross_minor), 0) AS t FROM pos_items WHERE status = 'pending'")[0].t / 100} · ${await mutabakat(d.p)}`; }); }
await guvenli("Y10-kimlik", "ikinci devrin (2027) pay satırlarından biri kartın kimliğini taşır", "1 satır · 150", () => { const d = D.devirli; hata(d, "Y10"); const r = read(liveOf(side, d.co), "SELECT source_id AS k, amount AS t FROM account_entries WHERE id LIKE 'devir-2027-supheli-%' AND source_id = '" + kimlik(d.O.Y10, "a") + "'"); return `${r.length} satır · ${r.reduce((t, x) => t + Number(x.t), 0)}`; });
await guvenli("Y-geçmiş", "ikinci devirden sonra geçmiş: cari başına en çok 1 satır, yıl 2027, Y6 var", "1 · 2027 · Y6 1", () => { const r = read(liveOf(side, D.devirli.co), "SELECT account_id AS c, year AS y FROM devir_history"), n = c => r.filter(x => x.c === c).length; return `${Math.max(0, ...r.map(x => n(x.c)))} · ${[...new Set(r.map(x => x.y))].join(",")} · Y6 ${n(D.devirli.O.Y6.C)}`; });
await side.server.close(); bitis(BUGUN_TUTMAZ);
