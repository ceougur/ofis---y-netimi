// 2.5.2 UD #4586 devam 4 (ud4586e) — Dönem Kilidi kaldırılınca kesilen taksitlerin KAYDI ve kartın kendi hesabı (K8) kilitli hâlde.
// (routes/invoices.mjs relockOwnCards — kesim kaydı ownCutItems, yeniden konmada / iptalde aynı taksitlere geri büyüme; ownCardHeld + routes/plans.mjs assertRoom / tek kartın ayrıntısı.)
// Kararlar (AYNEN, görev metni):
//   S-UD4586-4 = A (KULLANICI 11.12.2026 12:21 UTC, AYNEN: "düşük bulguyu, fren sorusunu hemen bir ajana düzelltirelim. ajan kapsamını özeleştirine göre yap. dar kontrol sonucu gelen bulgu varsa
//     ekleyelim düzeltmeye"): "kilit kaldırılınca kesilen taksitler programın iade iptalinde zaten kullandığı kayıtla saklanır, yeniden konmada (ve kilit kalkıkken iade iptalinde) aynı taksitlere
//     geri yazılır (yeni hesap kuralı yok)". S238 = A: "geri gelen tutar küçülmenin TERSİYLE, iadenin küçülttüğü AYNI taksite döner (iade hiç olmamış gibi)".
//   BM-SORU-38 (4) (BAŞ MİMAR KARARI): kilit kaldırılıp aynı kapsama yeniden konunca kart kilitteki hâline döner. KS35-1 = A: kilit kalkınca kural kalkar, küçülme kurulur.
//   BM-UD4586E-K8 (BAŞ MİMAR KARARI; S118 = B "sınır, soru ve formda önerilen tutar kartın KENDİ kalanından"; S129 = A gösterilen sayılar tek kuyruktan — DEĞİŞMEZ): kilitli hâlde kartın
//     KENDİ hesabı 2.5.1'deki gibi — kuralına giren iadenin kartta tutulan payı iadenin gününde en eski açık taksiti kapatmış sayılır. Beklenen sayılar v2.5.1'in gerçek kodundan (ana
//     oturumun hayalet5 / hayalet6 ölçümleri) ve görev metninin BEKLENEN SAYILAR tablosundan (programdan türetilmedi).
// Kurgu yardımcıları test/ud4586b-iade-kart-252.test.mjs'ten AYNEN kopyalandı (okOf, lockTo, sale, cariTahsilat, kur, iadeYaz, oku). FARK (dar kontrol sondalarının verisine uyarlama):
//   kur'a iki seçenek eklendi — faturaGunu (varsayılan "2026-12-01") ve ilkVade (varsayılan "2027-02-01"); E3 (a1kilitliVade) faturayı 01.10.2026, ilk vadeyi 01.11.2026 ile kurar
//   (dk-ud4586d sonda2.mjs a1kilitliVade: faturaGun / firstDue). Varsayılanlarla kur ud4586b'dekiyle birebir.
// Veri (dk-ud4586d sondaları K2n / b1iptal / c2ikinci / a1kilitliVade; ana oturumun hayalet5 / hayalet6'sı): D 01.11.2026 1.000 (eski borç) · F 01.12.2026 900 = 3 × 300 (01.02 / 01.03 /
// 01.04.2027) · kilit 31.12.2026 · 10.01.2027 F'ye işaretli iade. Bugün 15.03.2027 (E1, E2, E4, E5) / 15.01.2027 (E3) — sahte, sabit (ders 13 / 22). Sayılar veri tabanından (taksit satırları
// vade:tutar) ve yanıt gövdesinden (ders 3, 12). Lisans servisi yok (ders 30).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   E1 "kesilen taksiti kaydetmeyen / kaydı okumayan" (4a40408b3, m1, m2) → yeniden konmada 01.04:600, açık 01.04:600, gecikmiş 1.000 (kırmızı; doğrusu 01.02/01.03/01.04 × 300, gecikmiş 1.300);
//      "kaydı silmeyen" (m3) → E1k'de kayıt alanı yeniden konmadan sonra dolu (kırmızı — kayıt doğrudan okunur); "iptalde kaydı okumayan" (m4) → iptalden sonra 01.03:300 01.04:600, gecikmiş 1.300 (kırmızı;
//      doğrusu üç taksit, 1.600). Tahsilatsız, vadesi geçmiş taksitli 'bugün' (15.03) seçildi: son taksite yığan yol gecikmişi 300 eksik gösterir.
//   E2 "son taksite yığan" → 31.12'de 01.04:600 ve gecikmiş 300; ikinci kaldırmada (30.11) 01.04:600 (kırmızı). "başka faturanın kartına dokunan" → F2'nin taksitleri değişir (kırmızı).
//   E3 "son taksite yığan" → kilitli dönemdeki 01.12:600 (kırmızı; doğrusu 01.11:300 01.12:300).
//   E4 "sınırda tutulan payı saymayan" (4a40408b3, m5) → B3'te 700 kabul, B2'de 100 kabul (kırmızı); "ayrıntıda saymayan" (m7) → B3 sıradaki 01.02, kendi kalanı 900; B2 sıradaki 01.03 (kırmızı).
//      DEĞİŞMEZ satırları (gösterilen sayılar, ownPaid) eski kodda da YEŞİL — "gösterileni değiştiren" yol kırmızı olur.
//   E5 "pay kilit kalkınca da sayılır" (m6) → kilitsiz kartta 600 reddedilir (kırmızı; doğrusu kabul, 2.5.1 gibi). Eski kodda da YEŞİL.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const MART = { time: "2027-03-15T10:00:00+03:00", fixed: true };
const OCAK = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => {
  await bekle();
  await okOf(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
};
const sale = (api, C, date, amount, qty = 1, name = "Eski Hizmet") =>
  okOf(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name, qty, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "open" }, force: true, cashForce: true }));
const cariTahsilat = (api, C, date, amount) =>
  okOf(`bağsız tahsilat ${date}`, api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));

// Veriyi kurar (ud4586b'den AYNEN; FARK: faturaGunu / ilkVade seçenekleri — yukarıdaki not). tahsil: kart tahsilatları (10.12); bagsiz: [[gün, tutar]] carinin bağsız tahsilatları (kilitli dönemde);
// diger: eski borç D (01.11) tutarı; sonra: [[gün, tutar]] kilitten SONRA açılan açık hesap faturaları; adet: iadenin adedi; taksit: kartın taksit sayısı (adet × 300); lockFirst: kilit iadeden ÖNCE.
async function kur(api, { tahsil = [300], bagsiz = [], diger = 0, sonra = [], adet = 3, taksit = 3, lockFirst = true, iade = true, odeme = {}, onceIade = null, faturaGunu = "2026-12-01", ilkVade = "2027-02-01" } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kart İade Kilit Aşan", type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: faturaGunu, lines: [{ name: "Hizmet", qty: taksit, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: taksit, firstDue: ilkVade } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  for (const amount of tahsil) await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2026-12-10", cashForce: true }));
  for (const [date, amount] of bagsiz) await cariTahsilat(api, ids.C, date, amount);
  if (lockFirst) await lockTo(api, "2026-12-31");
  ids.G = [];
  for (const [date, amount] of sonra) ids.G.push((await sale(api, ids.C, date, amount, 1, "Sonraki Hizmet")).id);
  if (onceIade) await onceIade(ids);
  if (!iade) return ids;
  ids.R = await iadeYaz(api, ids, adet, odeme);
  if (!lockFirst) await lockTo(api, "2026-12-31");
  return ids;
}
const iadeYaz = async (api, ids, adet, odeme = {}) =>
  (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: adet }], payment: odeme, force: true, cashForce: true }))).id;
// Okuma (ud4586b'den AYNEN): veri tabanı (kartın toplamı, taksitleri) + taksit kartı (API) + fatura kartları + cari kartı.
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const open = async id => {
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${id}`));
    return kurus("ownOpen" in inv ? inv.ownOpen : inv.open);
  };
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    db: [kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total), store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" ")],
    kart: [kurus(totals.total), kurus((totals.paid || 0) + (totals.returned || 0)), kurus(totals.remaining)], // G1 madde 4 (S-K4B3-1 = C): iadenin kapattığı kısım Tahsil Edilen'den İade ile Kapanan'a geçti — kapanan = Tahsil Edilen + İade ile Kapanan (sayılar AYNEN; ayrım test/g1-iade-kapanan-253)
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    bagsizPay: items.map(item => kurus(item.accountPaid)),
    f: await open(ids.F),
    d: ids.D ? await open(ids.D) : null,
    g: await Promise.all((ids.G || []).map(open)),
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
  };
}
// Bu dosyanın ekleri: iadenin kesim kaydı (ödeme alanı ownCutItems — kartın anahtarı), başka kartın taksitleri, Mutabakat Testi'nin 'Taksit kartları' denetimi.
const kayit = (store, ids) => {
  const raw = store.get("SELECT json_extract(payment_json, '$.ownCutItems') AS v FROM invoices WHERE id = ?", ids.R)?.v;
  const list = raw ? JSON.parse(raw)[ids.P] : null;
  return Array.isArray(list) && list.length ? list.map(row => `${row.dueDate}:${kurus(row.take)}`).join(" ") : null;
};
const taksitDb = (store, planId) => store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", planId).map(row => `${row.d}:${kurus(row.amount)}`).join(" ");
const kartDenetimi = async api => {
  const res = await api.get("/api/workspace/ledger/integrity");
  const check = (res.data?.checks || []).find(item => item.code === "plans:totals");
  return { status: res.status, ok: check ? check.ok : null, sample: check?.sample || null };
};
const isaret = (store, ids) => store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null;
const ozet = out => ({ taksit: out.db[1], toplam: out.db[0], acikTaksit: out.acikTaksit, f: out.f, d: out.d, bakiye: out.bakiye, gecikmis: out.gecikmis });
// DEĞİŞMEZ İDDİA: kartın Ödenen + Kalan = Toplam (iade ile kapanan ayrı gösterilir — S151 = B; kartın Toplam'ı veri tabanıyla aynı); F'nin açığı = kartın Kalan'ı.
function degismez(label, out) {
  assert.equal(out.db[0], out.kart[0], `${label}: veri tabanındaki toplam = kartın Toplam'ı ${JSON.stringify(out)}`);
  assert.equal(out.f, out.kart[2], `${label}: F'nin açığı = kartın Kalan'ı ${JSON.stringify(out)}`);
}
// Bir hücre: aynı veri klasörüyle açılıp kapanabilen sunucu (yeniden açılış — açılıştaki kilit onarımı). acik(fn) sunucuyu açar, fn(api, store, app) çalışır, kapatır.
const cell = (name, now, fn) => it(name, { timeout: 600_000 }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "ud4586e-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const acik = async run => {
    const a = await bootVersion(CURRENT, { ...dirs, now, integrityScan: false });
    try {
      return await run(await a.login(), a.app.store, a.app);
    } finally {
      await a.close();
    }
  };
  try {
    await fn(acik, t);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// Beklenen (görev metni BEKLENEN SAYILAR; kuruş). E1 = D 1.000, F 3 × 300, kart tahsilatı yok, iade 1 adet.
const E1 = { diger: 1000, tahsil: [], adet: 1 };
const E1_KILITLI = { taksit: "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000", toplam: 90000, acikTaksit: "2027-03-01:30000 2027-04-01:30000", f: 60000, d: 100000, bakiye: 160000, gecikmis: 130000 };
const E1_KILITSIZ = { ...E1_KILITLI, taksit: "2027-03-01:30000 2027-04-01:30000", toplam: 60000 };
const E1_IPTAL = { taksit: "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000", toplam: 90000, acikTaksit: "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000", f: 90000, d: 100000, bakiye: 190000, gecikmis: 160000 };

describe("UD #4586 devam 4 (S-UD4586-4 = A) — kilit kalkınca kesilen taksitler kaydedilir, kilit yeniden konunca ve iade iptalinde AYNI taksitlere geri yazılır", () => {
  cell("(E1) kilitli → kaldır → 31.12 → kaldır → 31.12: kart her yeniden konmada kilitli hâline (taksit dağılımı dahil) döner; her adımdan sonra kapat → aç aynı", MART, async (acik, t) => {
    const ids = await acik(async (api, store) => {
      const ids = await kur(api, E1);
      assert.equal(isaret(store, ids), 1, "iade işaretli (kilit varken yazıldı)");
      return ids;
    });
    const adimlar = [[null, E1_KILITLI], ["", E1_KILITSIZ], ["2026-12-31", E1_KILITLI], ["", E1_KILITSIZ], ["2026-12-31", E1_KILITLI]];
    for (const [gun, beklenen] of adimlar) {
      const etiket = gun === null ? "kilitli" : `kilit ${gun || "kaldır"}`;
      const simdi = await acik(async (api, store) => {
        if (gun !== null) await lockTo(api, gun);
        const out = await oku(api, store, ids);
        t.diagnostic(`${etiket}: ${JSON.stringify(ozet(out))}`);
        assert.deepEqual(ozet(out), beklenen, `${etiket} ${JSON.stringify(out)}`);
        degismez(etiket, out);
        return out;
      });
      await acik(async (api, store) => {
        const out = await oku(api, store, ids);
        assert.deepEqual(ozet(out), ozet(simdi), `${etiket} → kapat → aç: sayılar aynı ${JSON.stringify(out)}`);
      });
    }
  });
  // Kaydın kendisi (yeni davranış — eski kodda kayıt hiç yazılmaz, bu hücre eski kodda 'kayıt yok' nedeniyle KIRMIZI): kaldırmada kesilen taksit (01.02 / 300) iadenin ödeme alanına
  // kartın anahtarıyla yazılır; kapat → aç kaydı değiştirmez (açılış onarımı ikinci kez yazmaz); yeniden konmada silinir; ikinci kaldırmada yeniden yazılır.
  cell("(E1k) kesim kaydı: kaldırmada yazılır (01.02 / 300), kapat → aç aynı, 31.12'de silinir, yeniden kaldırmada yeniden yazılır", MART, async (acik, t) => {
    const ids = await acik(api => kur(api, E1));
    for (const [gun, beklenenKayit] of [["", "2027-02-01:30000"], ["2026-12-31", null], ["", "2027-02-01:30000"]]) {
      await acik(async (api, store) => {
        await lockTo(api, gun);
        t.diagnostic(`kilit ${gun || "kaldır"}: kayıt ${kayit(store, ids)}`);
        assert.equal(kayit(store, ids), beklenenKayit, `kilit ${gun || "kaldır"}: iadenin kesim kaydı`);
      });
      await acik(async (api, store) => assert.equal(kayit(store, ids), beklenenKayit, `kilit ${gun || "kaldır"} → kapat → aç: kayıt aynı`));
    }
  });
  cell("(E1b) kilitli → kaldır → iade iptal → 31.12: iptalde kart iadesiz takvimine (01.02 / 01.03 / 01.04 × 300) döner, gecikmiş 1.600; yeniden kilitte aynı", MART, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, E1);
      await lockTo(api, "");
      assert.deepEqual(ozet(await oku(api, store, ids)), E1_KILITSIZ, "kaldır");
      await okOf("iade iptal", api.post(`/api/workspace/invoices/${ids.R}/cancel`, { reason: "deneme" }));
      const iptal = await oku(api, store, ids);
      t.diagnostic(`iptal: ${JSON.stringify(ozet(iptal))}`);
      assert.deepEqual(ozet(iptal), E1_IPTAL, `kaldır → iade iptal ${JSON.stringify(iptal)}`);
      degismez("iade iptal", iptal);
      await lockTo(api, "2026-12-31");
      const yeniden = await oku(api, store, ids);
      t.diagnostic(`iptal → 31.12: ${JSON.stringify(ozet(yeniden))}`);
      assert.deepEqual(ozet(yeniden), E1_IPTAL, `kaldır → iade iptal → 31.12 ${JSON.stringify(yeniden)}`);
    });
  });
  // E2 (c2ikinci): başka borç yok; F2 05.01.2027 600 = 2 × 300 (01.03 / 01.04.2027) kilitten sonra; adımlar kaldır → 31.12 → 30.11 → kapat → aç. F2'nin kartı her adımda DEĞİŞMEZ.
  cell("(E2) başka borcu olmayan caride iki taksitli fatura: kaldır → 31.12 → 30.11 → kapat → aç — F'nin taksitleri ve gecikmiş 600 kilitli hâlle / 2.5.1 hâliyle aynı", MART, async (acik, t) => {
    const F2_TAKSIT = "2027-03-01:30000 2027-04-01:30000";
    const ids = await acik(async (api, store) => {
      const ids = await kur(api, {
        tahsil: [], adet: 1,
        onceIade: async ids => {
          const f2 = await okOf("ikinci taksitli fatura", api.post("/api/workspace/invoices", {
            kind: "sale", accountId: ids.C, issueDate: "2027-01-05", lines: [{ name: "İkinci Hizmet", qty: 2, unitPrice: 300, discountRate: 0, vatRate: 0 }],
            payment: { ...pay, rest: "installments", installments: { count: 2, firstDue: "2027-03-01" } }, force: true, cashForce: true,
          }));
          ids.P2 = f2.planId || f2.plan?.id;
          assert.ok(ids.P2, "F2'nin kartı açıldı");
        },
      });
      assert.equal(taksitDb(store, ids.P2), F2_TAKSIT, "F2'nin kartı");
      return ids;
    });
    const F_KILITLI = "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000";
    const F_KILITSIZ = "2027-03-01:30000 2027-04-01:30000";
    const F_ACIK = "2027-03-01:30000 2027-04-01:30000";
    const adimlar = [[null, F_KILITLI], ["", F_KILITSIZ], ["2026-12-31", F_KILITLI], ["2026-11-30", F_KILITSIZ]];
    let son = null;
    for (const [gun, beklenen] of adimlar) {
      const etiket = gun === null ? "kilitli" : `kilit ${gun || "kaldır"}`;
      son = await acik(async (api, store) => {
        if (gun !== null) await lockTo(api, gun);
        const out = await oku(api, store, ids);
        const satir = { taksit: out.db[1], acikTaksit: out.acikTaksit, gecikmis: out.gecikmis, f2: taksitDb(store, ids.P2) };
        t.diagnostic(`${etiket}: ${JSON.stringify(satir)}`);
        assert.deepEqual(satir, { taksit: beklenen, acikTaksit: F_ACIK, gecikmis: 60000, f2: F2_TAKSIT }, `${etiket} ${JSON.stringify(out)}`);
        degismez(etiket, out);
        return satir;
      });
    }
    await acik(async (api, store) => {
      const out = await oku(api, store, ids);
      const satir = { taksit: out.db[1], acikTaksit: out.acikTaksit, gecikmis: out.gecikmis, f2: taksitDb(store, ids.P2) };
      assert.deepEqual(satir, son, `30.11 → kapat → aç: aynı ${JSON.stringify(satir)}`);
    });
  });
  // E3 (a1kilitliVade): başka borç yok; F 01.10.2026 600 = 2 × 300 (01.11 / 01.12.2026 — kilitli dönemde); bugün 15.01.2027; adımlar kaldır → 31.12.
  cell("(E3) taksitleri kilitli dönemde olan kart: kaldır → 31.12 — büyüme kilitli dönemdeki AYNI taksite (01.11) döner, kilitli hâl", OCAK, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, { tahsil: [], adet: 1, taksit: 2, faturaGunu: "2026-10-01", ilkVade: "2026-11-01" });
      assert.equal(isaret(store, ids), 1, "iade işaretli");
      const KILITLI = { taksit: "2026-11-01:30000 2026-12-01:30000", toplam: 60000, acikTaksit: "2026-12-01:30000", f: 30000, d: null, bakiye: 30000, gecikmis: 30000 };
      const KILITSIZ = { ...KILITLI, taksit: "2026-12-01:30000", toplam: 30000 };
      for (const [gun, beklenen] of [[null, KILITLI], ["", KILITSIZ], ["2026-12-31", KILITLI]]) {
        const etiket = gun === null ? "kilitli" : `kilit ${gun || "kaldır"}`;
        if (gun !== null) await lockTo(api, gun);
        const out = await oku(api, store, ids);
        t.diagnostic(`${etiket}: ${JSON.stringify(ozet(out))}`);
        assert.deepEqual(ozet(out), beklenen, `${etiket} ${JSON.stringify(out)}`);
        degismez(etiket, out);
      }
    });
  });
});

// E4 / E5 — K8 ve kartın KENDİ hesabı (BM-UD4586E-K8). Tahsilatlar 12.01.2027, yönetici, kart tahsilatı ucundan. B3 = E1 verisi; B2 = E1 verisi + 10.12.2026 kart tahsilatı 300 ve iade 3 adet.
const B3 = E1;
const B2 = { diger: 1000, tahsil: [300], adet: 3 };
const tahsilat = (api, ids, amount, extra = {}) => api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2027-01-12", cashForce: true, similarOk: true, ...extra });
const kodu = res => res.data?.code || res.data?.error?.code || null;
// Kartın kendi hesabı (formun okuduğu): sıradaki taksit, satırların kendi kalanı, kendi kalan, fazla tahsilat; gösterilenler (S129 = A — DEĞİŞMEZ): Toplam / Tahsil Edilen / Kalan, satırların Ödenen / Kalan'ı, ownPaid.
async function kendi(api, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const items = plan.items || [];
  return {
    ownNext: plan.ownNext ? `${plan.ownNext.dueDate}:${kurus(plan.ownNext.remaining)}` : null,
    satirKendi: items.map(item => `${item.dueDate}:${kurus(item.ownRemaining)}`).join(" "),
    kendiKalan: kurus(plan.totals?.ownRemaining),
    fazla: kurus(plan.totals?.extra),
    gosterilen: { kart: [kurus(plan.totals?.total), kurus((plan.totals?.paid || 0) + (plan.totals?.returned || 0)), kurus(plan.totals?.remaining)], satir: items.map(item => `${item.dueDate}:${kurus((item.paid || 0) + (item.returned || 0))}/${kurus(item.remaining)}`).join(" "), ownPaid: kurus(plan.totals?.ownPaid) },
  };
}
const para = out => ({ f: out.f, d: out.d, bakiye: out.bakiye, gecikmis: out.gecikmis });
// DEĞİŞMEZ (gösterilen sayılar — yeni ve eski kodda AYNI; değerler 4a40408b3'ün GERÇEK çıktısından, eski kopyada da bu test YEŞİL — fark testi kâhini).
// (4a40408b3, eski kopya, 11.12.2026 UTC koşusu: B3 önce Toplam 900 · Tahsil Edilen 300 · Kalan 600, 01.02 Ödenen 300; 600'den sonra 900 / 900 / 0; B2 900 / 900 / 0.)
const B3_GOSTERILEN = { kart: [90000, 30000, 60000], satir: "2027-02-01:30000/0 2027-03-01:0/30000 2027-04-01:0/30000", ownPaid: 0 };
const B3_GOSTERILEN_600 = { kart: [90000, 90000, 0], satir: "2027-02-01:30000/0 2027-03-01:30000/0 2027-04-01:30000/0", ownPaid: 60000 };
const B2_GOSTERILEN = { kart: [90000, 90000, 0], satir: "2027-02-01:30000/0 2027-03-01:30000/0 2027-04-01:30000/0", ownPaid: 30000 };

describe("UD #4586 devam 4 (BM-UD4586E-K8) — K8 ve kartın kendi hesabı kilitli hâlde 2.5.1'deki gibi (kuralına giren iadenin kartta tutulan payı)", () => {
  cell("(E4-B3) ayrıntı: sıradaki 01.03 / 300, satırların kendi kalanı 0 / 300 / 300, kendi kalan 600; sırayla 700 → 409 plan-overpay (kalan 600), 600 → kabul, 100 → 409 plan-paid", MART, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, B3);
      const once = await kendi(api, ids);
      t.diagnostic(`B3 önce: ${JSON.stringify(once)}`);
      assert.deepEqual(once.gosterilen, B3_GOSTERILEN, "B3 gösterilen sayılar DEĞİŞMEZ");
      assert.deepEqual({ ownNext: once.ownNext, satirKendi: once.satirKendi, kendiKalan: once.kendiKalan }, { ownNext: "2027-03-01:30000", satirKendi: "2027-02-01:0 2027-03-01:30000 2027-04-01:30000", kendiKalan: 60000 }, "B3 ayrıntı (kartın kendi hesabı)");
      assert.equal((await kartDenetimi(api)).ok, true, "Mutabakat Testi 'Taksit kartları' (önce)");
      const r700 = await tahsilat(api, ids, 700);
      t.diagnostic(`700: ${r700.status} ${kodu(r700)} ${JSON.stringify(r700.data).slice(0, 300)}`);
      assert.equal(r700.status, 409, "700 reddedilir");
      assert.equal(kodu(r700), "plan-overpay", "700 → plan-overpay");
      assert.equal(kurus(r700.data?.remaining ?? r700.data?.error?.remaining), 60000, "gövdedeki kalan 600");
      const r600 = await tahsilat(api, ids, 600);
      assert.ok(r600.status >= 200 && r600.status < 300, `600 kabul: ${r600.status} ${JSON.stringify(r600.data).slice(0, 300)}`);
      const sonra = await oku(api, store, ids);
      t.diagnostic(`B3 600'den sonra: ${JSON.stringify(para(sonra))}`);
      assert.deepEqual(para(sonra), { f: 0, d: 100000, bakiye: 100000, gecikmis: 100000 }, `600'den sonra ${JSON.stringify(sonra)}`);
      assert.deepEqual((await kendi(api, ids)).gosterilen, B3_GOSTERILEN_600, "B3 600'den sonra gösterilen sayılar DEĞİŞMEZ");
      assert.equal((await kartDenetimi(api)).ok, true, "Mutabakat Testi 'Taksit kartları' (600'den sonra)");
      const r100 = await tahsilat(api, ids, 100);
      t.diagnostic(`100: ${r100.status} ${kodu(r100)}`);
      assert.equal(r100.status, 409, "100 reddedilir");
      assert.equal(kodu(r100), "plan-paid", "100 → plan-paid");
    });
  });
  // Fark testi (DEĞİŞMEZ): 600 doğrudan — eski kodda da kabul; gösterilen sayılar, ownPaid ve Mutabakat Testi iki kodda AYNI (eski kopyada da YEŞİL).
  cell("(E4-B3d) DEĞİŞMEZ: 600 doğrudan → kabul; gösterilen Toplam / Tahsil Edilen / Kalan, satırların Ödenen / Kalan'ı ve ownPaid değişmez; Mutabakat Testi 'Taksit kartları' tamam", MART, async (acik, t) => {
    await acik(async api => {
      const ids = await kur(api, B3);
      const r600 = await tahsilat(api, ids, 600);
      assert.ok(r600.status >= 200 && r600.status < 300, `600 kabul: ${r600.status} ${JSON.stringify(r600.data).slice(0, 300)}`);
      const own = await kendi(api, ids);
      t.diagnostic(`B3 600 doğrudan: ${JSON.stringify(own)}`);
      assert.deepEqual(own.gosterilen, B3_GOSTERILEN_600, "B3 600'den sonra gösterilen sayılar DEĞİŞMEZ");
      assert.equal((await kartDenetimi(api)).ok, true, "Mutabakat Testi 'Taksit kartları'");
    });
  });
  cell("(E4-B3a) 'Fazlasını Avans Yaz' 700 → kabul; F 0 · D 900 · bakiye 900 · gecikmiş 900; fazla 100, kendi kalan 0", MART, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, B3);
      const r = await tahsilat(api, ids, 700, { overpay: true });
      assert.ok(r.status >= 200 && r.status < 300, `avans 700 kabul: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
      const out = await oku(api, store, ids);
      const own = await kendi(api, ids);
      t.diagnostic(`B3 avans: ${JSON.stringify(para(out))} ${JSON.stringify(own)}`);
      assert.deepEqual(para(out), { f: 0, d: 90000, bakiye: 90000, gecikmis: 90000 }, `avans 700'den sonra ${JSON.stringify(out)}`);
      assert.deepEqual({ fazla: own.fazla, kendiKalan: own.kendiKalan }, { fazla: 10000, kendiKalan: 0 }, "B3 avans: fazla 100, kendi kalan 0");
      assert.equal((await kartDenetimi(api)).ok, true, "Mutabakat Testi 'Taksit kartları'");
    });
  });
  cell("(E4-B2) ayrıntı: sıradaki taksit YOK, satırların kendi kalanı 0; 100 → 409 plan-paid", MART, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, B2);
      const once = await kendi(api, ids);
      t.diagnostic(`B2 önce: ${JSON.stringify(once)}`);
      assert.deepEqual(once.gosterilen, B2_GOSTERILEN, "B2 gösterilen sayılar DEĞİŞMEZ");
      assert.deepEqual({ ownNext: once.ownNext, satirKendi: once.satirKendi, kendiKalan: once.kendiKalan }, { ownNext: null, satirKendi: "2027-02-01:0 2027-03-01:0 2027-04-01:0", kendiKalan: 0 }, "B2 ayrıntı (kartın kendi hesabı)");
      assert.equal((await kartDenetimi(api)).ok, true, "Mutabakat Testi 'Taksit kartları'");
      const r100 = await tahsilat(api, ids, 100);
      t.diagnostic(`100: ${r100.status} ${kodu(r100)}`);
      assert.equal(r100.status, 409, "100 reddedilir");
      assert.equal(kodu(r100), "plan-paid", "100 → plan-paid");
      void store;
    });
  });
  cell("(E4-B2a) 'Fazlasını Avans Yaz' 100 → kabul; D 600 · bakiye 600 · gecikmiş 600; fazla 100", MART, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, B2);
      const r = await tahsilat(api, ids, 100, { overpay: true });
      assert.ok(r.status >= 200 && r.status < 300, `avans 100 kabul: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
      const out = await oku(api, store, ids);
      const own = await kendi(api, ids);
      t.diagnostic(`B2 avans: ${JSON.stringify(para(out))} ${JSON.stringify(own)}`);
      assert.deepEqual({ d: out.d, bakiye: out.bakiye, gecikmis: out.gecikmis }, { d: 60000, bakiye: 60000, gecikmis: 60000 }, `avans 100'den sonra ${JSON.stringify(out)}`);
      assert.equal(own.fazla, 10000, "B2 avans: fazla 100");
      assert.equal((await kartDenetimi(api)).ok, true, "Mutabakat Testi 'Taksit kartları'");
    });
  });
  cell("(E5) kilit kalkınca çift sayım yok: kart 01.03 / 01.04 × 300, sıradaki 01.03 / 300; 600 → kabul, F 0 · D 1.000 (2.5.1 gibi)", MART, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, B3);
      await lockTo(api, "");
      const once = await oku(api, store, ids);
      const own = await kendi(api, ids);
      t.diagnostic(`E5 önce: ${JSON.stringify(ozet(once))} ${JSON.stringify(own)}`);
      assert.equal(once.db[1], "2027-03-01:30000 2027-04-01:30000", "kilitsiz kart (2.5.1)");
      assert.equal(own.ownNext, "2027-03-01:30000", "sıradaki 01.03 / 300");
      const r = await tahsilat(api, ids, 600);
      assert.ok(r.status >= 200 && r.status < 300, `600 kabul: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
      const sonra = await oku(api, store, ids);
      t.diagnostic(`E5 600'den sonra: ${JSON.stringify(para(sonra))}`);
      assert.deepEqual({ f: sonra.f, d: sonra.d }, { f: 0, d: 100000 }, `600'den sonra ${JSON.stringify(sonra)}`);
    });
  });
});
