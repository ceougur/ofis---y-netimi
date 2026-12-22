// 2.5.3 P1 — göç 68: 2.5.2'nin kilit varken yazdığı satış iadelerinin kesim kaydı işlem geçmişinin yazım sırasından (lib/held-replay.mjs; okunamayanda açılışta B —
// routes/invoices.mjs settleLegacyHeld, cümle Mutabakat Günlüğü'ne).
// Kararlar (AYNEN, girdi §3): F-5 = A (BM-SORU-46) — "A (öneri): güncelleme kesimi olay sırasından (yazılış / iptal anları) yeniden kurar → 1.300 (2.5.1 ile aynı). Kayıt geçmişinden
// okunamayan dosyada B'ye düşülür ve kullanıcıya söylenir"; "B: güncelleme anındaki dağıtım donar (1.000 kalır)". S-FARK251-1 = B ve S-DKUD4586E-1 (öneri A) — kayıt yazıldığı andaki durumdan.
// Veri programın KENDİSİNİN ürettiği veridir: eski sürüm verisi v2.5.2 (ve v2.5.1) etiketinin GERÇEK kodu çalıştırılıp API'sinden girilir, sonra güncel kod aynı klasörü açar (gerçek
// güncelleme gibi). Beklenen sayılar koddan TÜRETİLMEDİ: hayalet7 (B 260; v2.5.1'in gerçek kodu 15.02'de gecikmiş 1.300; 2.5.2 1.000) ve KB-1 kâhininin elle sayıları (k41-02 SA, k41-03 KR).
// Veri: D (eski borç) 01.11.2026 1.000 · F 01.12.2026 900 = 3 × 300 (t1 01.02, t2 01.03, t3 01.04.2027) · Dönem Kilidi 31.12.2026 · iadeler F'ye bağlı, 1 adet (300). Sahte, sabit saat.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   G1 / G2: göç hiç kayıt yazmasa (2.5.2 davranışı sürer) → 15.02 gecikmiş 1.000, açık 01.03 + 01.04 (kırmızı). Kaydı BUGÜNKÜ durumdan (yalnız yürürlükteki iadelerle — iptal anını yok
//      sayan, mutant d) kuran göç → R2 t1 → 1.000 (kırmızı). G2 ayrıca kilit kaldırılmış 2.5.2 dosyasında kartın 2.5.2'nin kestiği yerden (t1) değil kayıttan (t2) küçüldüğünü ister.
//   G3: iptali hiç okumayan göç (iptal edilen iade her zaman yürürlükte) → R2 t2 (kırmızı; doğrusu t1 — R1 R2'den ÖNCE iptal edildi). G1 ile G3 birlikte yazım sırasını ayırır.
//   G4 (SA): silinmiş tahsilatı görmeyen göç → kayıt t1 (kırmızı; doğrusu t2). G5 (KR): kilit kaldırılmış + tahsilat silinmiş 2.5.2 dosyası; kayıttan kurmayan → açık t2 + t3.
//   G6: okunamayan dosyada (işlem geçmişi eksik — geri yüklenmiş yedek) uydurma kayıt kuran ya da kullanıcıya söylemeyen kod (Mutabakat Günlüğü satırı aranır; fatura no / cari / tarih).
//   G7: 2.5.1 dosyasına (işaret yok) dokunan göç (kayıt ya da heldLegacy yazılırsa kırmızı).
// 2.5.3 P1f (D BM-253-P1F-AYRIM / BM-253-SORU-P1F-DUZELT — KULLANICI 21.12.2026, AYNEN: "bulguyu düzelt eğer gerçekten hataysa"): göç olay sırasından ADAY kayıt yazar (heldReplay);
// açılışta kartın taksitlerine dışarıdan (bağlı olmayan) para değiyorsa F-5 = A'nın B yolu + cümle, değmiyorsa aday kayıt olur. Beklenen sayılar v2.5.2'nin GERÇEK kodunun gösterdiği (her
// hücrede ön koşul olarak okunur) ve kâhin k40-05 LK2 (kart kalanı 300, gecikmiş 1.000).
//   G8: adayı doğrudan kayıt yapan göç (bağsız parayı görmez) → R1 t1, kart kalanı 600, gecikmiş 700 (kırmızı); cümle yazmayan B (kırmızı).
//   G9 / G10 (seçicilik): her bağsız ödemede (karta değmese de) B'ye düşen göç → G9'da cümle (kırmızı); kartın KENDİ tahsilatını da dışarıdan sayan göç → G10'da 15.03 gecikmiş 1.000
//      (kırmızı; olay sırası 1.300 — F-5 = A).
//   G11: birden çok iadede Mutabakat Günlüğü'ne tek genel satır yazan ya da cümleyi kesen kod (ekranda hangi iade / ne yapmalı görünmez) → kırmızı; G8 tek iadede kesik cümleyi yakalar.
// 2.5.3 P1f (S-P1F-KARTSIZ = A — KULLANICI 21.12.2026, AYNEN: "önerini uygula"; D BM-253-P1F-KARTSIZ): 2.5.2 kilit altındaki iadeyi taksit kartı OLMAYAN faturada da işaretler.
//   G12: kartsız faturanın iadesini 'asıl fatura yok' nedenine düşüren göç (P1e ve 56b8dbc6f) → Mutabakat Günlüğü'nde "fatura bu dosyada yok … iptal edip yeniden yazın" cümlesi (kırmızı);
//      iadenin ödeme alanına herhangi bir anahtar (heldLegacy / heldReplay / heldCutItems) yazan göç (kırmızı). Sayılar iki yolda da aynı (bakiye 600) — ayırıcı cümle ve ödeme alanı.
//   G13: düzeltmeyi fazla genişletip faturası dosyada OLMAYAN (devirle arşive taşınmış) iadeyi de atlayan göç → cümle yok (kırmızı; doğrusu 'fatura bu dosyada yok' cümlesi AYNEN).
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const SUBAT15 = { time: "2027-02-15T10:00:00+03:00", fixed: true };
const SUBAT02 = { time: "2027-02-02T10:00:00+03:00", fixed: true };
const MART15 = { time: "2027-03-15T10:00:00+03:00", fixed: true };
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
const sale = (api, C, date, amount) =>
  okOf(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }));
async function kur(api, { ad, diger = 0 }) {
  const ids = { R: [] };
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  return ids;
}
const iade = async (api, ids, date) => {
  const id = (await okOf(`iade ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
  ids.R.push(id);
  return id;
};
const iptal = (api, id) => okOf("iade iptal", api.post(`/api/workspace/invoices/${id}/cancel`, { reason: "deneme" }));
const kartTahsilat = (api, ids, date, amount) => okOf(`kart tahsilatı ${date}`, api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true }));
const tahsilatSil = (api, ids, entryId) => okOf("kart tahsilatı sil", api.del(`/api/workspace/plans/${ids.P}/entries/${entryId}`));
const bagsiz = (api, ids, date, amount) => okOf(`bağsız tahsilat ${date}`, api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true }));
const sonTahsilat = (store, ids) => store.get("SELECT id FROM plan_entries WHERE plan_id = ? ORDER BY rowid DESC LIMIT 1", ids.P)?.id;
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const items = plan.items || plan.plan?.items || [];
  const totals = plan.totals || plan.plan?.totals || {};
  const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`));
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    toplam: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    taksit: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" "),
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    kalan: kurus(totals.remaining),
    f: kurus("ownOpen" in inv ? inv.ownOpen : inv.open),
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
  };
}
const odeme = (store, id) => JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", id)?.j || "{}");
const kayit = (store, ids, returnId) => {
  const list = odeme(store, returnId).heldCutItems?.[ids.P];
  return Array.isArray(list) ? list.map(row => `${row.dueDate}:${kurus(row.take)}`).join(" ") : null;
};
const onarimlar = store => store.all("SELECT summary, detail_json AS d FROM integrity_log WHERE action = 'repair' AND tables = 'invoices' ORDER BY rowid");

// v2.5.2 (ya da verilen sürüm) gerçek koduyla kurulum → güncel kod aynı klasörü açar.
const cell = (name, { surum = "v2.5.2", now = SUBAT15 }, eski, yeni, tekrar = null) => it(name, { timeout: 600_000, skip: tagsAvailable([surum]) ? false : `${surum} etiketi yok (git fetch --tags)` }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p1-goc68-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const ac = async (version, run) => {
    const a = await bootVersion(version, { ...dirs, now, integrityScan: false });
    try {
      return await run(await a.login(), a.app.store, a.app);
    } finally {
      await a.close();
    }
  };
  try {
    const ids = await ac(surum, (api, store) => eski(api, store, t));
    await ac(CURRENT, (api, store, app) => yeni(api, store, ids, t, app));
    if (tekrar) await ac(CURRENT, (api, store) => tekrar(api, store, ids, t));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

const H_KILITLI = { toplam: 90000, taksit: "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000", acikTaksit: "2027-02-01:30000 2027-04-01:30000", kalan: 60000, f: 60000, bakiye: 160000, gecikmis: 130000 };
const H_KILITSIZ = { ...H_KILITLI, toplam: 60000, taksit: "2027-02-01:30000 2027-04-01:30000" };
const hayalet7 = async (api, store, ad) => {
  const ids = await kur(api, { ad, diger: 1000 });
  await lockTo(api, "2026-12-31");
  await iade(api, ids, "2027-01-10");
  await iade(api, ids, "2027-01-20");
  await iptal(api, ids.R[0]);
  return ids;
};

describe("2.5.3 P1 — göç 68: 2.5.2'nin işaretli iadelerinin kesim kaydı olay sırasından (F-5 = A; okunamayanda B + cümle)", () => {
  cell("(G1) hayalet7 v2.5.2'de (kilit dururken R1 iptal; 2.5.2 15.02 gecikmiş 1.000) → güncelleme: R2'nin kaydı t2, açık 01.02 + 01.04, gecikmiş 1.300", {}, async (api, store, t) => {
    const ids = await hayalet7(api, store, "P1 Goc Hayalet7");
    const once = await oku(api, store, ids);
    t.diagnostic(`v2.5.2: ${JSON.stringify(once)}`);
    assert.deepEqual([once.acikTaksit, once.gecikmis], ["2027-03-01:30000 2027-04-01:30000", 100000], "ön koşul: 2.5.2'nin gösterimi (1.000)");
    assert.equal(odeme(store, ids.R[1]).lockAwareReturn, true, "ön koşul: 2.5.2 iadeyi işaretledi");
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[1]), "2027-03-01:30000", "R2 yazıldığı anda t2'yi kesmişti (t1 R1'in)");
    assert.equal(kayit(store, ids, ids.R[0]), "2027-02-01:30000", "R1 (iptal) yazıldığı anda t1");
    assert.deepEqual([odeme(store, ids.R[1]).heldLegacy, odeme(store, ids.R[1]).heldReplay, odeme(store, ids.R[0]).heldReplay], [undefined, undefined, undefined], "okunabilir dosyada B yok; aday kayda çevrildi");
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual(sonra, H_KILITLI, `güncelleme ${JSON.stringify(sonra)}`);
    assert.deepEqual(onarimlar(store), [], "okunabilir dosyada kullanıcıya cümle yok");
    await lockTo(api, "");
    assert.deepEqual(await oku(api, store, ids), H_KILITSIZ, "kaldır: kart kayıttan (t2) küçülür");
  });
  cell("(G2) hayalet7 v2.5.2'de kilit kaldırılmış (2.5.2 kartı en eski açıktan kesti) → güncelleme: kart kayıttan (t1 + t3 kalır), gecikmiş 1.300; 31.12 → 900", {}, async (api, store, t) => {
    const ids = await hayalet7(api, store, "P1 Goc Kaldir");
    await lockTo(api, "");
    const once = await oku(api, store, ids);
    t.diagnostic(`v2.5.2 kaldır: ${JSON.stringify(once)}`);
    assert.equal(once.taksit, "2027-03-01:30000 2027-04-01:30000", "ön koşul: 2.5.2 kartı t1'den kesti");
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[1]), "2027-03-01:30000", "R2'nin kaydı t2");
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual(sonra, H_KILITSIZ, `güncelleme (kilitsiz) ${JSON.stringify(sonra)}`);
    await lockTo(api, "2026-12-31");
    const geri = await oku(api, store, ids);
    assert.deepEqual(geri, H_KILITLI, `31.12 ${JSON.stringify(geri)}`);
    assert.equal(kayit(store, ids, ids.R[1]), "2027-03-01:30000", "kilit değişimi kaydı değiştirmez");
  });
  cell("(G3) v2.5.2'de R1 yazılıp iptal edildi, SONRA R2 → güncelleme: R2'nin kaydı t1 (R1 o anda yürürlükte değildi), açık 01.03 + 01.04, gecikmiş 1.000", {}, async (api, store) => {
    const ids = await kur(api, { ad: "P1 Goc Iptal Once", diger: 1000 });
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    await iptal(api, ids.R[0]);
    await iade(api, ids, "2027-01-20");
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[1]), "2027-02-01:30000", "R2 yazıldığında R1 iptaldi → t1");
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual([sonra.acikTaksit, sonra.gecikmis, sonra.bakiye], ["2027-03-01:30000 2027-04-01:30000", 100000, 160000], `güncelleme ${JSON.stringify(sonra)}`);
  });
  cell("(G4) k41-02 SA v2.5.2'de: kart tahsilatı 05.01, iade 10.01, tahsilat silindi → güncelleme: kayıt t2, açık t1 + t3, 02.02 gecikmiş 300", { now: SUBAT02 }, async (api, store) => {
    const ids = await kur(api, { ad: "P1 Goc SA" });
    await lockTo(api, "2026-12-31");
    await kartTahsilat(api, ids, "2027-01-05", 300);
    const entry = sonTahsilat(store, ids);
    await iade(api, ids, "2027-01-10");
    await tahsilatSil(api, ids, entry);
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[0]), "2027-03-01:30000", "SA: iade yazıldığında t1 tahsilatla kapalıydı (silinen tahsilat işlem geçmişinden) → t2");
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual([sonra.acikTaksit, sonra.bakiye, sonra.gecikmis, sonra.f, sonra.toplam], ["2027-02-01:30000 2027-04-01:30000", 60000, 30000, 60000, 90000], `SA ${JSON.stringify(sonra)}`);
  });
  cell("(G5) k41-03 KR v2.5.2'de: tahsilat t1, iade, kilit kaldır, tahsilat sil → güncelleme (kilitsiz): açık t1 + t3, gecikmiş 300; 31.12 → kart 900, açık t1 + t3", { now: SUBAT02 }, async (api, store) => {
    const ids = await kur(api, { ad: "P1 Goc KR" });
    await lockTo(api, "2026-12-31");
    await kartTahsilat(api, ids, "2027-01-05", 300);
    const entry = sonTahsilat(store, ids);
    await iade(api, ids, "2027-01-10");
    await lockTo(api, "");
    await tahsilatSil(api, ids, entry);
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[0]), "2027-03-01:30000", "KR: kayıt t2");
    const k2 = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(k2)}`);
    assert.deepEqual([k2.toplam, k2.acikTaksit, k2.kalan, k2.bakiye, k2.gecikmis], [60000, "2027-02-01:30000 2027-04-01:30000", 60000, 60000, 30000], `KR k2 ${JSON.stringify(k2)}`);
    await lockTo(api, "2026-12-31");
    const k3 = await oku(api, store, ids);
    assert.deepEqual([k3.toplam, k3.acikTaksit, k3.kalan, k3.bakiye, k3.gecikmis], [90000, "2027-02-01:30000 2027-04-01:30000", 60000, 60000, 30000], `KR k3 ${JSON.stringify(k3)}`);
  });
  cell("(G6) okunamayan dosya (iadenin yazılış kaydı işlem geçmişinde yok — geri yüklenmiş yedek): B — kayıt güncelleme anındaki dağıtımdan (t1), gecikmiş 1.000; Mutabakat Günlüğü'nde açık Türkçe cümle; bir kez", {}, async (api, store) => {
    const ids = await hayalet7(api, store, "P1 Goc Okunamayan");
    // (d) adayı: geri yüklenmiş yedekte eksik işlem geçmişi — R1'in yazılış olayı yok.
    store.run("DELETE FROM audit_events WHERE entity_id = ? AND type IN ('invoice.issued', 'invoice.created')", ids.R[0]);
    ids.no = store.get("SELECT number FROM invoices WHERE id = ?", ids.R[1]).number;
    ids.fno = store.get("SELECT number FROM invoices WHERE id = ?", ids.F).number;
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[1]), "2027-02-01:30000", "B: güncelleme anındaki dağıtım (2.5.2'nin gösterdiği t1) kayıt olarak dondu");
    assert.equal(odeme(store, ids.R[1]).heldLegacy, undefined, "B tamamlandı (işaret kalktı)");
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual([sonra.acikTaksit, sonra.gecikmis], ["2027-03-01:30000 2027-04-01:30000", 100000], `B ${JSON.stringify(sonra)}`);
    const log = onarimlar(store);
    t.diagnostic(`cümle: ${log.map(row => row.summary).join(" | ")}`);
    assert.equal(log.length, 1, "bir Açılış Onarımı satırı");
    const text = log[0].summary;
    for (const part of ["P1 Goc Okunamayan", ids.fno, ids.no, "20.01.2027", "yeniden kurulamadı", "işlem geçmişinde yok", "01.02.2027", "Taksit kartını açıp"]) assert.ok(text.includes(part), `cümlede "${part}" yok: ${text}`);
    assert.ok(!/[A-Za-z]+Error|undefined|null|heldLegacy|gecmis-yok/.test(text), `cümlede iç kod / İngilizce ileti var: ${text}`);
    await lockTo(api, "");
    await lockTo(api, "2026-12-31");
    assert.equal(kayit(store, ids, ids.R[1]), "2027-02-01:30000", "B kaydı da kilit değişimiyle değişmez");
  }, async (api, store, ids) => {
    assert.equal(onarimlar(store).length, 1, "ikinci açılışta yeni cümle yok (bir kez)");
    assert.equal(kayit(store, ids, ids.R[1]), "2027-02-01:30000", "ikinci açılış kaydı değiştirmez");
  });
  cell("(G7) v2.5.1 dosyası (işaretsiz iadeler): göç hiçbir şey yazmaz; sayılar 2.5.1'deki gibi (15.02 gecikmiş 1.300)", { surum: "v2.5.1" }, async (api, store) => {
    const ids = await hayalet7(api, store, "P1 Goc 251");
    return ids;
  }, async (api, store, ids, t) => {
    for (const id of ids.R) {
      const p = odeme(store, id);
      assert.deepEqual([p.heldCutItems, p.heldLegacy, p.heldReplay, p.lockAwareReturn], [undefined, undefined, undefined, undefined], `2.5.1 iadesine yazılmadı: ${JSON.stringify(p)}`);
    }
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual([sonra.acikTaksit, sonra.gecikmis], ["2027-02-01:30000 2027-04-01:30000", 130000], `2.5.1 ${JSON.stringify(sonra)}`);
    assert.deepEqual(onarimlar(store), []);
  });
  cell("(G8) karta dışarıdan para değen 2.5.2 dosyası (bağsız tahsilat 10.12 kartın t1'ini kapattı, D 11.12, kilit 31.12, iade 10.01 — kâhin k40-05 LK2) → güncelleme: B (2.5.2'nin gösterdiği t2), kart kalanı 300, gecikmiş 1.000 DEĞİŞMEZ; açık Türkçe cümle; bir kez", {}, async (api, store, t) => {
    const ids = await kur(api, { ad: "P1f Goc Bagsiz" });
    await bagsiz(api, ids, "2026-12-10", 300);
    ids.D = (await sale(api, ids.C, "2026-12-11", 1000)).id;
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    const once = await oku(api, store, ids);
    t.diagnostic(`v2.5.2: ${JSON.stringify(once)}`);
    assert.deepEqual([once.acikTaksit, once.kalan, once.f, once.bakiye, once.gecikmis], ["2027-04-01:30000", 30000, 30000, 130000, 100000], `ön koşul: 2.5.2'nin gösterimi (kart kalanı 300, gecikmiş 1.000) ${JSON.stringify(once)}`);
    ids.no = store.get("SELECT number FROM invoices WHERE id = ?", ids.R[0]).number;
    ids.fno = store.get("SELECT number FROM invoices WHERE id = ?", ids.F).number;
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[0]), "2027-03-01:30000", "B: güncelleme anındaki dağıtım (t2) — olay sırası bağsız parayı görmediği için t1 yazardı");
    assert.deepEqual([odeme(store, ids.R[0]).heldReplay, odeme(store, ids.R[0]).heldLegacy], [undefined, undefined], "aday ve B işareti kalktı");
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual([sonra.acikTaksit, sonra.kalan, sonra.f, sonra.bakiye, sonra.gecikmis], ["2027-04-01:30000", 30000, 30000, 130000, 100000], `güncelleme sayıları değiştirmez ${JSON.stringify(sonra)}`);
    const log = onarimlar(store);
    t.diagnostic(`cümle: ${log.map(row => row.summary).join(" | ")}`);
    assert.equal(log.length, 1, "bir Açılış Onarımı satırı");
    const text = log[0].summary;
    for (const part of ["P1f Goc Bagsiz", ids.fno, ids.no, "10.01.2027", "yeniden kurulamadı", "bağlı olmayan bir ödemesi", "01.03.2027", "Taksit kartını açıp"]) assert.ok(text.includes(part), `cümlede "${part}" yok: ${text}`);
    assert.ok(!/[A-Za-z]+Error|undefined|null|heldReplay|heldLegacy|bagsiz-para/.test(text), `cümlede iç kod / İngilizce ileti var: ${text}`);
  }, async (api, store, ids) => {
    assert.equal(onarimlar(store).length, 1, "ikinci açılışta yeni cümle yok (bir kez)");
    assert.equal(kayit(store, ids, ids.R[0]), "2027-03-01:30000", "ikinci açılış kaydı değiştirmez");
  });
  cell("(G9) bağsız para karta DEĞMİYOR (vadesi önce gelen eski borç D 01.11'i kapattı) → güncelleme: olay sırası (aday kayıt olur), kayıt t1, gecikmiş 700; cümle YOK", {}, async (api, store, t) => {
    const ids = await kur(api, { ad: "P1f Goc Bagsiz Eski", diger: 1000 });
    await bagsiz(api, ids, "2026-12-10", 300);
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    const once = await oku(api, store, ids);
    t.diagnostic(`v2.5.2: ${JSON.stringify(once)}`);
    assert.deepEqual([once.acikTaksit, once.bakiye, once.gecikmis], ["2027-03-01:30000 2027-04-01:30000", 130000, 70000], `ön koşul: bağsız para eski borca gitti ${JSON.stringify(once)}`);
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[0]), "2027-02-01:30000", "olay sırası: t1");
    assert.equal(odeme(store, ids.R[0]).heldReplay, undefined, "aday kayda çevrildi");
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual([sonra.acikTaksit, sonra.bakiye, sonra.gecikmis], ["2027-03-01:30000 2027-04-01:30000", 130000, 70000], `güncelleme ${JSON.stringify(sonra)}`);
    assert.deepEqual(onarimlar(store), [], "karta dışarıdan para değmeyen dosyada kullanıcıya cümle yok");
  });
  cell("(G10) kartın KENDİ tahsilatı (dışarıdan para değil) 10.12 + D 11.12 + R1 R2, R1 iptal → güncelleme: olay sırası (F-5 = A) R1 t2, R2 t3; 15.03 açık t2, gecikmiş 1.300 (2.5.2 1.000); cümle YOK", { now: MART15 }, async (api, store, t) => {
    const ids = await kur(api, { ad: "P1f Goc Kart Iptal" });
    await kartTahsilat(api, ids, "2026-12-10", 300);
    ids.D = (await sale(api, ids.C, "2026-12-11", 1000)).id;
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    await iade(api, ids, "2027-01-20");
    await iptal(api, ids.R[0]);
    const once = await oku(api, store, ids);
    t.diagnostic(`v2.5.2: ${JSON.stringify(once)}`);
    assert.deepEqual([once.acikTaksit, once.gecikmis], ["2027-04-01:30000", 100000], `ön koşul: 2.5.2'nin gösterimi (1.000) ${JSON.stringify(once)}`);
    return ids;
  }, async (api, store, ids, t) => {
    assert.equal(kayit(store, ids, ids.R[1]), "2027-04-01:30000", "R2 yazıldığı anda t3'ü kesmişti (t1 kartın tahsilatıyla kapalı, t2 R1'in)");
    assert.equal(kayit(store, ids, ids.R[0]), "2027-03-01:30000", "R1 (iptal) yazıldığı anda t2");
    const sonra = await oku(api, store, ids);
    t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
    assert.deepEqual([sonra.acikTaksit, sonra.bakiye, sonra.gecikmis], ["2027-03-01:30000", 130000, 130000], `güncelleme ${JSON.stringify(sonra)}`);
    assert.deepEqual(onarimlar(store), [], "kartın kendi tahsilatı dışarıdan para sayılmaz — cümle yok");
  });
  cell("(G11) iki carinin iadesi B'ye düşer (ikisinde de bağsız para karta değiyor) → Mutabakat Günlüğü'nde HER İADE AYRI SATIR, cümle kesilmeden (kendi fatura / iade numarası, tarih ve 'ne yapmalı' kısmıyla); sayılar değişmez; bir kez", {}, async (api, store, t) => {
    const a = await kur(api, { ad: "P1f Goc Iki A" });
    const b = await kur(api, { ad: "P1f Goc Iki B" });
    for (const ids of [a, b]) await bagsiz(api, ids, "2026-12-10", 300);
    for (const ids of [a, b]) ids.D = (await sale(api, ids.C, "2026-12-11", 1000)).id;
    await lockTo(api, "2026-12-31");
    await iade(api, a, "2027-01-10");
    await iade(api, b, "2027-01-12");
    for (const ids of [a, b]) {
      const once = await oku(api, store, ids);
      t.diagnostic(`v2.5.2: ${JSON.stringify(once)}`);
      assert.deepEqual([once.acikTaksit, once.kalan, once.gecikmis], ["2027-04-01:30000", 30000, 100000], `ön koşul: 2.5.2'nin gösterimi ${JSON.stringify(once)}`);
      ids.no = store.get("SELECT number FROM invoices WHERE id = ?", ids.R[0]).number;
      ids.fno = store.get("SELECT number FROM invoices WHERE id = ?", ids.F).number;
    }
    return { a, b };
  }, async (api, store, { a, b }, t) => {
    for (const ids of [a, b]) {
      assert.equal(kayit(store, ids, ids.R[0]), "2027-03-01:30000", "B: güncelleme anındaki dağıtım (t2)");
      const sonra = await oku(api, store, ids);
      t.diagnostic(`güncel: ${JSON.stringify(sonra)}`);
      assert.deepEqual([sonra.acikTaksit, sonra.kalan, sonra.gecikmis], ["2027-04-01:30000", 30000, 100000], `güncelleme sayıları değiştirmez ${JSON.stringify(sonra)}`);
    }
    const log = onarimlar(store);
    t.diagnostic(`cümleler: ${log.map(row => row.summary).join(" | ")}`);
    assert.equal(log.length, 2, "her iade ayrı Açılış Onarımı satırı (Mutabakat Günlüğü yalnız satırın cümlesini gösterir)");
    for (const [ids, other, day] of [[a, b, "10.01.2027"], [b, a, "12.01.2027"]]) {
      const row = log.find(item => item.summary.includes(ids.no));
      assert.ok(row, `${ids.no} iadesinin satırı yok: ${log.map(item => item.summary).join(" | ")}`);
      for (const part of [ids.fno, day, "bağlı olmayan bir ödemesi", "01.03.2027", "Taksit kartını açıp", "iptal edip yeniden yazın."]) assert.ok(row.summary.includes(part), `satırda "${part}" yok (cümle kesik ya da genel): ${row.summary}`);
      assert.ok(!row.summary.includes(other.no), `satır öbür iadeyi anmaz: ${row.summary}`);
      assert.deepEqual(JSON.parse(row.d), [{ notice: true, text: row.summary }], "ayrıntı satırın kendi cümlesi");
    }
  }, async (api, store) => {
    assert.equal(onarimlar(store).length, 2, "ikinci açılışta yeni satır yok (bir kez)");
  });
  cell("(G12) taksit kartı OLMAYAN faturaya kilit altında yazılmış 2.5.2 iadesi (2.5.2 onu da işaretler) → güncelleme: göç ve açılış iadenin ödeme alanına hiçbir şey yazmaz, bakiye 600 DEĞİŞMEZ; Mutabakat Günlüğü'nde cümle YOK (S-P1F-KARTSIZ = A)", {}, async (api, store) => {
    const ids = { R: [] };
    ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "P1f Goc Kartsiz", type: "customer", registeredOn: "2026-09-01" }))).id;
    const f = await okOf("kartsız fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }));
    ids.F = f.id;
    assert.ok(!store.get("SELECT plan_id AS p FROM invoices WHERE id = ?", ids.F)?.p, "ön koşul: faturanın taksit kartı yok");
    ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    ids.once = odeme(store, ids.R[0]);
    assert.equal(ids.once.lockAwareReturn, true, "ön koşul: 2.5.2 kartsız faturanın kilit altındaki iadesini de işaretledi");
    assert.equal(kurus((await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals.balance), 60000, "ön koşul: 2.5.2 bakiye 600");
    return ids;
  }, async (api, store, ids, t) => {
    const p = odeme(store, ids.R[0]);
    t.diagnostic(`güncel ödeme: ${JSON.stringify(p)}`);
    assert.deepEqual(p, ids.once, "kartsız faturanın iadesine göç / açılış hiçbir anahtar yazmaz (canlı kesim kaydı da kartsız faturada tutulmaz)");
    assert.equal(kurus((await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals.balance), 60000, "bakiye 600 değişmez");
    const log = onarimlar(store);
    t.diagnostic(`cümle: ${log.map(row => row.summary).join(" | ")}`);
    assert.deepEqual(log, [], "fatura dosyada ama kartı yok: Mutabakat Günlüğü'nde 'fatura bu dosyada yok' cümlesi YOK");
  }, async (api, store, ids) => {
    assert.deepEqual(onarimlar(store), [], "ikinci açılışta da cümle yok");
    assert.deepEqual(odeme(store, ids.R[0]), ids.once, "ikinci açılış ödeme alanını değiştirmez");
  });
  cell("(G13) faturası dosyada OLMAYAN işaretli 2.5.2 iadesi (devirle arşive taşınmışın benzetimi: iadenin fatura bağı dosyada olmayan bir faturayı gösterir) → güncelleme: 'fatura bu dosyada yok' cümlesi AYNEN, bir kez", {}, async (api, store) => {
    const ids = await kur(api, { ad: "P1f Goc Arsiv" });
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    assert.equal(odeme(store, ids.R[0]).lockAwareReturn, true, "ön koşul: 2.5.2 iadeyi işaretledi");
    store.run("UPDATE invoices SET original_id = ? WHERE id = ?", "arsive-tasinmis-fatura", ids.R[0]);
    ids.no = store.get("SELECT number FROM invoices WHERE id = ?", ids.R[0]).number;
    return ids;
  }, async (api, store, ids, t) => {
    const log = onarimlar(store);
    t.diagnostic(`cümle: ${log.map(row => row.summary).join(" | ")}`);
    assert.equal(log.length, 1, "bir Açılış Onarımı satırı");
    for (const part of [ids.no, "10.01.2027", "yeniden kurulamadı", "bu dosyada yok", "Taksit kartını açıp"]) assert.ok(log[0].summary.includes(part), `cümlede "${part}" yok: ${log[0].summary}`);
    assert.equal(odeme(store, ids.R[0]).heldLegacy, undefined, "B tamamlandı (işaret kalktı)");
  }, async (api, store) => {
    assert.equal(onarimlar(store).length, 1, "ikinci açılışta yeni cümle yok (bir kez)");
  });
});
