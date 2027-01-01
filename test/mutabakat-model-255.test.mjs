// 2.5.5 — mutabakat motorunun iki model kuralı, programın gerçek yanıtına karşı (Uzun Doğrulama #7650 tohum 4 işlem 2304, tohum 5 işlem 4142: program karara uyuyordu, model eksikti / yanlıştı).
// 1) K6 EKİ (docs/2.3.0-SUPHELI-KABUL.md §1; plan §3.11b/3 — ürün sahibi 15.10.2026: "karşılık ≤ kalan; ayrılırken de, sonradan da"). Kayıt silinince tahsilatı öbür kayda kayar.
//    Elle: A 1.000 + B 2.000 (01.03), tahsilat 800 (05.03, A'dan), B'ye karşılık 1.900 (10.03); A silinir → 800 B'den düşer, kalan 1.200; karşılık 1.900'ün 700'ü 644'e, 129 = 1.200.
//    Tahsilatla kapanmış kayıt: tahsilat 2.000 olsa B kapanır (kalan 0), sonraki tarihli karşılık 1.900 aynı gün 644'e → 129 = 0, 654 = 644 = 1.900.
// 2) S-C5C-4 = A (KULLANICI 27.11.2026): birden çok Mevcut Borç kartında kartın ölçüsü tahsil edilmemiş kısmıdır; iade fazlayı EN YENİ karttan düşer.
//    Elle: satış 640 (kartsız), kart 1.360 (2 taksit), kart 240 (4 taksit, ilki daha erken vadeli), kart seçmeden tahsilat 911,70 → 640 kapanır, 60 yeni kartın ilk taksitine, 211,70 eski karta. İade 400 → bakiye 928,30. Kartların tahsil edilmemişi 1.328,30; fazla 400:
//    yeni kart 240 − 60 (tahsil edilmiş) = 180 kesilir → 60; eski kart 220 kesilir → 1.140.
// DERS 59 — hangi yanlış kod bu testi geçerdi? K6 ekini bilmeyen model 129 = 1.900 der (kırmızı) ve rastgele dizilerde ayrışır (20.000 dizide 79). Ölçüyü iadeden SONRA okuyan model kartları
// 928,30 / 0 bulur (kırmızı: 2. hücre programın sayısını sabitler). Kart kendi kalanıyla ölçülseydi (2.5.4) 1.328,30 yerine 1.600 → fazla 671,70 → 928,30 / 0 (aynı kırmızı).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allocateDoubtful } from "../server/lib/doubtful-gl.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { addDays, coverCuts, coverGapWithin, coverMoney, coverSettled, debtCutCeiling, debtCutSettled, doubtfulModelOf, motorNow, returnMovedMoney, rng } from "./mutabakat/motor.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const P = [{ id: "p" }];
const olay = (kind, date, cents, ek = {}) => ({ kind, party: "p", date, cents, ...ek });
const sirali = events => events.map((e, i) => ({ ...e, seq: i + 1 }));
// Aynı olay listesi programın ayırıcısına (server/lib/doubtful-gl.mjs) kendi girdi biçimiyle.
function program(events) {
  const cikis = id => events.find(e => e.kind === "release" && e.recordId === id);
  const { state } = allocateDoubtful({
    records: events.filter(e => e.kind === "take").map(e => ({ id: e.id, party: e.party, date: e.date, amountMinor: e.cents, seq: e.seq, status: cikis(e.id) ? "released" : "open", closedDate: cikis(e.id)?.date || "" })),
    provisions: events.filter(e => e.kind === "provision").map(e => ({ id: String(e.seq).padStart(5, "0"), recordId: e.recordId, date: e.date, amountMinor: e.cents })),
    credits: events.filter(e => e.kind === "credit").map(e => ({ key: `k${String(e.seq).padStart(5, "0")}`, party: e.party, date: e.date, minor: e.cents, target: e.target || "", at: "", seq: e.seq })),
  });
  const topla = alan => [...state.values()].reduce((sum, s) => sum + s[alan], 0);
  return { 128: topla("remaining"), 129: topla("provision"), 644: topla("provisionReleased"), 654: topla("provisionAdded") };
}
const model = events => {
  const m = doubtfulModelOf(events, P);
  return { 128: m.open, 129: m.provision, 644: m.groundless, 654: m.expense };
};

describe("2.5.5 mutabakat modeli — karşılık ≤ kalan (K6 eki)", () => {
  const kur = tahsilat => sirali([olay("take", "2026-03-01", 100000, { id: "A" }), olay("take", "2026-03-01", 200000, { id: "B" }), olay("credit", "2026-03-05", tahsilat), olay("provision", "2026-03-10", 190000, { recordId: "B" })]);
  it("elle: kayıt silinince tahsilatı kayan kayıtta aşan karşılık 644'e (model = program = elle)", () => {
    const once = { 128: 220000, 129: 190000, 644: 0, 654: 190000 };
    assert.deepEqual(model(kur(80000)), once);
    assert.deepEqual(program(kur(80000)), once);
    const sonra = { 128: 120000, 129: 120000, 644: 70000, 654: 190000 };
    assert.deepEqual(model(kur(80000).filter(e => e.id !== "A")), sonra);
    assert.deepEqual(program(kur(80000).filter(e => e.id !== "A")), sonra);
  });
  it("elle: kayan tahsilat kaydı kapatırsa sonraki tarihli karşılığın tamamı aynı gün 644'e", () => {
    const sonra = { 128: 0, 129: 0, 644: 190000, 654: 190000 };
    assert.deepEqual(model(kur(200000).filter(e => e.id !== "A")), sonra);
    assert.deepEqual(program(kur(200000).filter(e => e.id !== "A")), sonra);
  });
  it("20.000 rastgele dizi (al, karşılık, tahsilat, değersiz, çıkar, kaydı sil): model = program, her adımda", () => {
    const R = rng(255);
    let olculen = 0, silinen = 0, asan = 0;
    for (let t = 0; t < 20000; t++) {
      let events = [], seq = 0, day = 0;
      const gun = () => addDays("2026-01-01", day);
      for (let i = 0, adim = R.int(4, 16); i < adim; i++) {
        if (R.chance(0.5)) day += R.int(0, 2);
        const durum = doubtfulModelOf(events, P).records;
        const kayitlar = events.filter(e => e.kind === "take");
        const acik = kayitlar.filter(e => !durum.get(e.id).closed);
        const z = R.int(1, 100);
        if (z <= 30) events.push(olay("take", gun(), R.int(100, 9000), { id: `r${++seq}`, seq }));
        else if (z <= 50 && acik.length) {
          const r = R.pick(acik), oda = durum.get(r.id).remaining - durum.get(r.id).provision;
          if (oda > 0) events.push(olay("provision", gun(), R.int(1, oda), { recordId: r.id, seq: ++seq }));
        } else if (z <= 78) events.push(olay("credit", gun(), R.int(1, 5000), { seq: ++seq }));
        else if (z <= 84 && acik.length) {
          const r = R.pick(acik);
          events.push(olay("credit", gun(), R.int(1, durum.get(r.id).remaining), { target: r.id, seq: ++seq }));
        } else if (z <= 90 && acik.length) events.push(olay("release", gun(), 0, { recordId: R.pick(acik).id, seq: ++seq }));
        else {
          // Sil: değersiz satırı olan kayıt silinmez; silme sonrası bir değersiz satırı kalana sığmazsa program reddeder (doubtful-delete-conflict).
          const aday = kayitlar.filter(r => !events.some(e => e.target === r.id));
          if (!aday.length) continue;
          const r = R.pick(aday), kalan = events.filter(e => e.id !== r.id && e.recordId !== r.id);
          if (doubtfulModelOf(kalan, P).writeOffOverflow > 0) continue;
          events = kalan;
          silinen++;
          if (events.some(e => e.kind === "provision") && doubtfulModelOf(events, P).groundless > 0) asan++;
        }
        assert.deepEqual(model(events), program(events), `dizi ${t}: ${JSON.stringify(events)}`);
        olculen++;
      }
    }
    // Ön koşul gerçekten oluştu (ders 20): silmeler ve 644'e çözülen karşılıklar var.
    assert.ok(olculen > 100000 && silinen > 3000 && asan > 300, `ölçülen ${olculen}, silinen ${silinen}, aşan ${asan}`);
  });
});

describe("2.5.5 mutabakat modeli — birden çok Mevcut Borç kartında iade (S-C5C-4 = A)", () => {
  const TL = n => Math.round(Number(n) * 100);
  it("iade 400: kartlar 1.140 ve 60 (model = program = elle); ölçü iadeden sonra okunursa model fazla keser", async t => {
    const server = await startTestServer({ bankPickLegacy: true, now: motorNow() });
    t.after(() => server.close());
    const api = await loginAdmin(server);
    const ok = async (ad, istek) => {
      const r = await istek;
      assert.equal(r.status, 200, `${ad}: ${JSON.stringify(r.data).slice(0, 300)}`);
      return r.data.data ?? r.data;
    };
    const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
    const item = (await ok("ürün", api.post("/api/workspace/stock", { name: "Ürün", unit: "Adet", salePrice: "10", code: "U1" }))).id;
    await ok("stok", api.post(`/api/workspace/stock/${item}/moves`, { kind: "in", qty: "1000", unitPrice: "1", pay: "none", date: gun(90) }));
    const C = (await ok("cari", api.post("/api/workspace/accounts", { name: "Çok Kartlı Müşteri", type: "customer", registeredOn: gun(90) }))).id;
    const kartlar = async () => (await ok("cari kartı", api.get(`/api/workspace/accounts/${C}`)));
    const satis = (qty, k, taksit = null) => ok(`satış ${qty * 10}`, api.post(`/api/workspace/stock/${item}/moves`, { kind: "out", qty: String(qty), unitPrice: "10", pay: "account", accountId: C, date: gun(k), force: true, ...(taksit ? { installments: taksit } : {}) }));
    const sira = [];
    const yeniKart = async () => sira.push((await kartlar()).plans.find(p => !sira.includes(p.id)).id);
    await satis(64, 80);
    await satis(136, 78, { count: 2, firstDue: gun(60) });
    await yeniKart();
    await satis(24, 73, { count: 4, firstDue: gun(68) });
    await yeniKart();
    await ok("tahsilat", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: "911.70", method: "cash", date: gun(65) }));
    const oku = async () => {
      const d = await kartlar();
      return { bakiye: TL(d.totals.balance), kart: sira.map(id => d.plans.find(p => p.id === id)).map(p => ({ toplam: TL(p.totals.total), tahsil: TL(p.totals.paid) })) };
    };
    const once = await oku();
    assert.deepEqual(once, { bakiye: 132830, kart: [{ toplam: 136000, tahsil: 21170 }, { toplam: 24000, tahsil: 6000 }] });
    await ok("iade", api.post(`/api/workspace/stock/${item}/moves`, { kind: "in", reason: "return", qty: "40", unitPrice: "10", pay: "account", accountId: C, date: gun(61) }));
    const sonra = await oku();
    assert.equal(sonra.bakiye, 92830);
    assert.deepEqual(sonra.kart.map(k => k.toplam), [114000, 6000]);
    const kesim = kaynak => {
      const cards = sira.map((id, i) => [id, { total: once.kart[i].toplam, paid: 0, order: i }]);
      const cuts = coverCuts(cards, new Map(sira.map((id, i) => [id, kaynak.kart[i].tahsil])), sonra.bakiye);
      return cards.map(([, p]) => p.total - (cuts.get(p) || 0));
    };
    assert.deepEqual(kesim(once), [114000, 6000]);
    // Tohum 4'ün yanlışı: küçülmeden sonra okunan ölçü (2.5.7'ye kadar iade Tahsil Edilen'den de düştüğü için fark 928,30 / 0'a varıyordu; S-256-10 = A).
    assert.deepEqual(kesim(sonra), [114000, 5170]);
  });
  it("coverCuts: tek kartta da kapanmış kısım açık sayılmaz (S-256-10 = A); fazla yoksa kesmez; kendi tahsilatından aşağı inmez; iadenin tutarını aşmaz", () => {
    const k = (total, paid, order) => ({ total, paid, order });
    const [a, b] = [k(100000, 0, 1), k(100000, 30000, 1)];
    assert.deepEqual([...coverCuts([["a", a]], new Map([["a", 40000]]), 70000).values()], []);
    assert.deepEqual([...coverCuts([["a", a]], new Map([["a", 40000]]), 50000).values()], [10000]);
    assert.deepEqual([...coverCuts([["a", a]], new Map(), 50000, 20000).values()], [20000]);
    assert.deepEqual([...coverCuts([["b", b]], null, 0).values()], [70000]);
    assert.equal(coverCuts([["a", a]], null, 100000).size, 0);
  });
  it("coverSettled (iptal, birden çok kart): karardan çıkan şartların hepsini sağlayan sonuç benimsenir; carinin parası yoksa tek sonuç vardır", () => {
    // Satış 1.000 (A kartı), satış 500 (B kartı, yeni), fatura 1.000, Alacak Yaz 400, tahsilat 300; fatura iptal → borç 800. Elle: tahsilatın 100'ü A'da, 200'ü B'de sayılır → A 900, B 200.
    const kart = (a, b) => [{ order: 1, paid: 0, was: 100000, now: a }, { order: 2, paid: 0, was: 50000, now: b }];
    assert.equal(coverSettled(kart(90000, 20000), 80000, 30000), true);
    assert.equal(coverSettled(kart(100000, 50000), 80000, 30000), false); // hiç kesmedi
    assert.equal(coverSettled(kart(100000, 20000), 80000, 30000), false); // eksik kesti: kartlar borçtan 400 fazla, para 300
    assert.equal(coverSettled(kart(79999, 0), 80000, 30000), false); // borcun altına indi
    assert.equal(coverSettled(kart(60000, 50000), 80000, 30000), false); // yeni kart dururken eskisini kesti
    assert.equal(coverSettled(kart(100001, 9999), 80000, 30000), false); // kart büyüdü
    // Fazla kesen program: kartlar borca iner, oysa kartlarda hâlâ 200 tahsil edilmiş görünür.
    const gosterilen = (a, b, x, y) => kart(a, b).map((row, i) => ({ ...row, shown: [x, y][i] }));
    assert.equal(coverSettled(gosterilen(80000, 0, 20000, 0), 80000, 30000), false);
    assert.equal(coverSettled(gosterilen(90000, 20000, 10000, 10000), 80000, 30000), true);
    // Uzun Doğrulama 2.5.5, tohum 3 işlem 2908: carinin borcu yok (11.753,65 alacaklı); iptalden sonra, küçülmeden önce kartlarda 5.897,89 ve 8.852,95 tahsil edilmiş (kapanan 307,20'lik fatura
    // ikisini de 307,20 artırdı). Küçülmeden sonra gösterilen 5.757,78 / 5.737,40: para 3.255,66 kaydı, kesilen ise 3.115,55 — "en çok kesilen kadar kayar" varsayımı yanlıştı.
    const t3 = (a, b) => [{ order: 1, paid: 0, was: 824551, now: a, shown: 575778 }, { order: 2, paid: 0, was: 962088, now: b, shown: 573740 }];
    assert.equal(coverSettled(t3(589789, 885295), -1175365, 18610479), true);
    assert.equal(coverSettled(t3(824551, 962088), -1175365, 18610479), false); // hiç kesmedi (parası çok olan caride de)
    assert.equal(coverSettled(t3(589789, 962089), -1175365, 18610479), false); // kart büyüdü
    // Yeni kart 0'a inip kapandı, geriye tek kart kaldı: kartın tamamı tahsil edilmiş görünüyorsa kesilmemesi doğrudur.
    const tek = shown => [{ order: 1, paid: 0, was: 121000, now: 121000, shown }];
    assert.equal(coverSettled(tek(121000), -132000, 203000), true);
    assert.equal(coverSettled(tek(80000), -132000, 203000), false);
    assert.equal(coverSettled(tek(80000), -132000, 203000, 41000), true); // kapanan kartın borcu para çekti
    assert.equal(coverSettled(tek(80000), -132000, 203000, 40999), false);
    // Tahsilat yoksa (borç 1.100) kuruşu kuruşuna: B 100.
    assert.equal(coverSettled(kart(100000, 10000), 110000, 0), true);
    for (const b of [10001, 9999, 30000, 50000]) assert.equal(coverSettled(kart(100000, b), 110000, 0), false, String(b));
    // Kartın kendi tahsilatının altına inilmez (B'nin tahsilatı 200).
    const kendi = b => [{ order: 1, paid: 0, was: 100000, now: 100000 }, { order: 2, paid: 20000, was: 50000, now: b }];
    assert.equal(coverSettled(kendi(20000), 100000, 20000), true);
    assert.equal(coverSettled(kendi(19999), 100000, 20000), false);
    // Borç kalmadıysa kartlarda yalnız tahsilat kalır.
    assert.equal(coverSettled(kart(67000, 0), -55000, 74000), true);
    assert.equal(coverSettled(kart(75000, 0), -55000, 74000), false);
  });
});

// 2.5.7 (B26 + E1): ölçülemeyen küçülmenin sınırları. DERS 59 — carinin BÜTÜN parasıyla sınırlı eski kural, parası çok olan caride en eski karttan kesen programı geçiriyordu; kapanan / fazla ödenmiş
// kartın parasını saymayan eski üst sınır ise doğru programa kırmızı diyordu.
describe("2.5.7 mutabakat modeli — ölçülemeyen küçülmenin sınırları", () => {
  const iki = (a, b, ek = {}) => [{ order: 1, paid: 0, was: 100000, now: a, shown: 0, ...ek }, { order: 2, paid: 0, was: 100000, now: b, shown: 0, ...ek }];
  it("coverSettled: carinin 1.000 parası varken en ESKİ karttan kesen program benimsenmez; kaymanın payı kartın taksit sayısıyla büyür", () => {
    // A 1.000 + B 1.000 (yeni), kart seçmeden 1.000 tahsilat, iptalden sonra borç 1.300: 700 yeni karttan düşmeliydi.
    assert.equal(coverSettled(iki(30000, 100000), 130000, 100000), false);
    assert.equal(coverSettled(iki(100000, 30000), 130000, 100000), true);
    // Yeni kart 200 taşıyor (kartta para görünmüyor), eskisi 200 kesilmiş: 200'lük borç en çok 200 kaydırır; 199,99 kesilseydi kaydıramazdı.
    const pay = kesilen => [{ order: 1, paid: 0, was: 100000, now: 100000 - kesilen, shown: 0 }, { order: 2, paid: 0, was: 20000, now: 20000, shown: 0 }];
    assert.equal(coverSettled(pay(20000), 100000, 100000), true);
    assert.equal(coverSettled(pay(19999), 100001, 100000), false);
    assert.equal(coverSettled(pay(19999).map(row => ({ ...row, items: 2 })), 100001, 100000), true);
  });
  it("debtCutSettled (2.5.7, S-256-7 = A): azalan Borç Yaz'da kart ancak öbür kartların borcu dışında kalan borca kadar küçülür", () => {
    // Uzun Doğrulama tohum 3, işlem 1071 (kuruş): 48.878 silindi, bakiye 31.085,92; öbür kartların Kalan'ı 30.515,84 → bu karta 570,08 kalır.
    const satir = now => [{ was: 874711, model: 874711, now, paid: 0, held: true }];
    const kos = (now, ek = {}) => debtCutSettled(satir(now), { decrease: 4887800, balance: 3108592, left: 3051584 + now, later: 0, ...ek });
    assert.equal(kos(57008), true);
    assert.equal(kos(57007), false, "bir kuruş fazla kesen");
    assert.equal(kos(0), false, "borcu kalan kartı bitiren");
    assert.equal(kos(0, { later: 57008 }), true, "kalan borç karttan sonra yazılmışsa kartın yerine geçmeyebilir");
    assert.equal(debtCutSettled([{ was: 50000, model: 50000, now: 40000, paid: 0, held: false }], { decrease: 60000, balance: 40000, left: 40000, later: 0 }), false, "borçtan önce açılmış kart");
    assert.equal(debtCutSettled([{ was: 90000, model: 60000, now: 90000, paid: 0, held: true }], { decrease: 30000, balance: 60000, left: 90000, later: 0 }), false, "hiç kesmeyen (2.5.6)");
    // Tohum 9 işlem 1229: kart 18.379,66 → 4.195,03 (açıldığı gündeki borç); model 4.124,68 der, aradaki 70,35 borç azalınca karta kayan paradır, Kalan 0.
    const kayan = (now, ek = {}) => debtCutSettled([{ was: 1837966, model: 412468, now, paid: 0, held: true }], { decrease: 5093254, balance: -874264, left: 0, later: 0, moved: 7035, ...ek });
    assert.equal(kayan(419503), true);
    assert.equal(kayan(419504), false, "kayan paradan bir kuruş az kesen");
    assert.equal(kayan(419503, { left: 7035, balance: 0 }), false, "Kalan'ı bakiyeye sığmayan");
    assert.equal(debtCutSettled([{ was: 90000, model: 60000, now: 50000, paid: 0, held: true }], { decrease: 30000, balance: 60000, left: 50000, later: 90000 }), false, "azalan borçtan çok kesen");
    assert.equal(debtCutSettled([{ was: 90000, model: 60000, now: 60000, paid: 70000, held: true }], { decrease: 30000, balance: 60000, left: 60000, later: 0 }), false, "kendi tahsilatının altına inen");
  });
  it("debtCutCeiling (S101 = A): kart açıldığı gündeki borcu ancak öbür borca kayan, önceden alınmış para kadar aşar; para yoksa hiç aşmaz", () => {
    const tavan = ek => debtCutCeiling({ paid: 0, open: 0, decrease: 100000, debts: 100000, money: 0, covered: 0, ...ek });
    // Borç 1.000 + 1.000, tahsilat 1.000, kart 1.000; ilk borç silindi: kart 1.000, tamamı ödenmiş kalır (programın gerçek sonucu). Kart kapanmış değilse ya da para yoksa aynı kart fazladır.
    assert.equal(tavan({ money: 100000, covered: 100000 }), 100000);
    assert.equal(tavan({ money: 100000, covered: 0 }), 0, "kartta ödenmiş görünmeyen para kaymamıştır");
    assert.equal(tavan({ money: 0, covered: 100000 }), 0, "karttan önce para alınmamışsa kayacak para yoktur");
    // Kısmen: para 400 → bakiye 600'e 400 eklenir; fazlası (1 kuruş bile) yakalanır. Kart, yazılı borçların toplamını aşamaz.
    assert.equal(tavan({ open: 60000, money: 40000, covered: 40000 }), 100000);
    assert.equal(tavan({ open: 60000, money: 40000, covered: 39999 }), 99999);
    assert.equal(tavan({ open: 60000, money: 90000, covered: 90000, debts: 80000 }), 80000);
    assert.equal(tavan({ open: 60000, decrease: 10000, money: 40000, covered: 40000 }), 70000, "azalan borçtan çok para kaymaz");
    // Para yokken eski ölçü aynen: açıldığı gündeki borç ya da kapanmış kısmı.
    assert.equal(tavan({ open: 419503 }), 419503);
    assert.equal(tavan({ open: -5000, paid: 22058 }), 22058);
  });

  it("coverGapWithin (E1): kart seçmeden alınmış para yoksa birebir; varsa her fark o paraya, toplam 0 ile o para arasına", () => {
    const f = (...farklar) => farklar.map(fark => ({ model: 50000, now: 50000 + fark }));
    assert.equal(coverGapWithin(f(0, 0), 0), true);
    for (const x of [f(1, 0), f(-1, 1), f(-1, 0)]) assert.equal(coverGapWithin(x, 0), false);
    assert.equal(coverGapWithin(f(10000, 0), 10000), true);
    assert.equal(coverGapWithin(f(10001, 0), 10000), false); // bir kartta paradan çok
    assert.equal(coverGapWithin(f(6000, 6000), 10000), false); // toplamda paradan çok
    assert.equal(coverGapWithin(f(-10000, 10000), 10000), true); // karttan karta
    assert.equal(coverGapWithin(f(-10001, 10001), 10000), false);
    assert.equal(coverGapWithin(f(-1, 0), 10000), false); // toplamda modelden çok kesti
  });
  it("coverMoney: kart seçmeden alınan para; borcu bitmiş (fazla ödenmiş ya da kapanmış) kartın tahsilatı da öbür karta sayılabilir, borcu süren kartınki sayılmaz", () => {
    const M = (plans, ek = {}) => ({ entries: [], cheques: new Map(), invoices: new Map(), plans: new Map(plans.map((p, i) => [`p${i}`, { accountId: "c", covers: true, invoiceId: "", status: "active", ...p }])), ...ek });
    assert.deepEqual(coverMoney(M([{ total: 100000, paid: 30000 }]), "c"), { loose: 0, cash: 30000 });
    assert.deepEqual(coverMoney(M([{ total: 40000, paid: 100000 }, { total: 20000, paid: 0 }]), "c"), { loose: 100000, cash: 140000 }); // fazlası 600; kart küçülürse tamamı kayar
    assert.deepEqual(coverMoney(M([{ total: 0, paid: 25000, status: "closed" }]), "c"), { loose: 25000, cash: 25000 }); // iptalle kapanan kartın parası
    assert.deepEqual(coverMoney(M([{ total: 50000, paid: 20000, status: "closed" }]), "c"), { loose: 0, cash: 0 });
    assert.deepEqual(coverMoney(M([{ total: 50000, paid: 20000, status: "closed" }]), "c", { closed: true }), { loose: 0, cash: 20000 });
    const cariler = { entries: [{ accountId: "c", kind: "in", amount: 100 }, { accountId: "c", kind: "out", amount: 7 }, { accountId: "d", kind: "in", amount: 9 }],
      cheques: new Map([[1, { accountId: "c", direction: "in", amount: 1000 }], [2, { accountId: "c", direction: "out", amount: 3 }]]),
      invoices: new Map([[1, { accountId: "c", status: "issued", cashRows: [{ kind: "in", amount: 10000 }, { kind: "out", amount: 5 }] }], [2, { accountId: "c", status: "cancelled", cashRows: [{ kind: "in", amount: 11 }] }]]) };
    assert.deepEqual(coverMoney(M([], cariler), "c"), { loose: 11100, cash: 11100 });
  });
  it("iade kartın borcunu kapatınca (kart 400 + kart 200, cariye ödeme 600, birinciye tahsilat 1.000, iade 700) para öbür karta kayar; program iadeden önceki ölçüyle keser: 400 / 0 (S-256-10 = A, S166 = B: iade kartı küçültür, ödemiş sayılmaz)", async t => {
    const server = await startTestServer({ bankPickLegacy: true, now: motorNow() });
    t.after(() => server.close());
    const api = await loginAdmin(server), W = "/api/workspace";
    const ok = async (ad, istek) => {
      const r = await istek;
      assert.equal(r.status, 200, `${ad}: ${JSON.stringify(r.data).slice(0, 300)}`);
      return r.data.data ?? r.data;
    };
    const kurus = n => Math.round(Number(n) * 100), gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
    const item = (await ok("ürün", api.post(`${W}/stock`, { name: "Ürün", unit: "Adet", salePrice: "10", code: "U2" }))).id;
    await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "1000", unitPrice: "1", pay: "none", date: gun(90) }));
    await ok("kasa", api.post(`${W}/cash`, { kind: "in", amount: "5000", method: "cash", description: "açılış", date: gun(90) }));
    const C = (await ok("cari", api.post(`${W}/accounts`, { name: "Ölçülemeyen Müşteri", type: "customer", registeredOn: gun(90) }))).id;
    const sira = [];
    const oku = async () => {
      const d = await ok("cari kartı", api.get(`${W}/accounts/${C}`));
      for (const p of d.plans) if (!sira.includes(p.id)) sira.push(p.id);
      return { bakiye: kurus(d.totals.balance), kart: sira.map(id => d.plans.find(p => p.id === id)).map(p => ({ total: kurus(p.totals.total), paid: kurus(p.totals.paid), items: p.itemCount })) };
    };
    for (const [qty, k, vade] of [[40, 80, 75], [20, 78, 40]]) {
      await ok("taksitli satış", api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(qty), unitPrice: "10", pay: "account", accountId: C, date: gun(k), force: true, installments: { count: 1, firstDue: gun(vade) } }));
      await oku();
    }
    await ok("ödeme", api.post(`${W}/accounts/${C}/entries`, { kind: "out", amount: "600", method: "cash", date: gun(70), cashForce: true }));
    await ok("tahsilat", api.post(`${W}/plans/${sira[0]}/entries`, { kind: "in", amount: "1000", method: "cash", date: gun(65), overpay: true }));
    const once = await oku();
    await ok("iade", api.post(`${W}/stock/${item}/moves`, { kind: "in", reason: "return", qty: "70", unitPrice: "10", pay: "account", accountId: C, date: gun(60) }));
    const sonra = await oku();
    // Elle: iadeden önce 1.000 tahsilat sırayla kart A 400 + ödeme 600'ü kapatır, B'de 0 görünür → B'nin 200'ü açıktır, iade onu küçültür. 2.5.6'ya kadar ölçü iadeden sonra okunuyor, B kesilmiyordu (400 / 200).
    assert.equal(sonra.bakiye, -50000);
    assert.deepEqual([once.kart.map(k => k.paid), sonra.kart.map(k => k.total)], [[100000, 0], [40000, 0]]);
    const kartlar = once.kart.map((k, i) => [sira[i], { total: k.total, paid: i ? 0 : 100000, order: i }]);
    const kes = kaynak => coverCuts(kartlar, new Map(sira.map((id, i) => [id, kaynak.kart[i].paid])), sonra.bakiye);
    const model = kesim => kartlar.map(([, p]) => p.total - (kesim.get(p) || 0));
    assert.deepEqual(model(kes(once)), sonra.kart.map(k => k.total));
  });
  it("returnMovedMoney: karttaki para iadenin kesmesiyle açıklanamayacak kadar azaldıysa iade kaydırmıştır; açıklanabiliyorsa birebir kalınır", () => {
    const kart = (once, sonra, items = 1) => [{ was: 100000, now: 80000, before: once, shown: sonra, items }];
    assert.equal(returnMovedMoney(kart(50000, 30000)), false);
    assert.equal(returnMovedMoney(kart(50000, 29999)), true);
    assert.equal(returnMovedMoney(kart(50000, 10000, 2)), false);
    assert.equal(returnMovedMoney(kart(30000, 50000)), false);
  });
});
