// 2.5.2 UD #4586 devam 3 (ud4586d) — Dönem Kilidi DEĞİŞİNCE kilit altında yazılmış (işaretli) iadenin faturasının KENDİ taksit kartı güncel kilide göre yeniden kurulur
// (routes/invoices.mjs relockOwnCards; çağrılar: routes/ledger.mjs kilidi yazan işlem, app.mjs açılış).
// Kararlar (AYNEN, görev metni):
//   S-UD4586-3 = A (KULLANICI 11.12.2026 11:16–11:23 UTC, AYNEN: "hemen şimdi bir ajana düzelttir, tam teste girsin düzeltilmiş hali" ve "tam teste yetişir bence bu düzeltme"): kilit kaldırılınca /
//     geri alınınca etkilenen kartlar hemen yeniden hesaplanır, açılış onarımı da aynı kuralla; sayılar 2.5.1 ile aynı (B2 kart 300/300/0, gecikmiş 700; K2 kart 600/300/300, gecikmiş 1.000).
//   KS35-1 = A: "kilit kalkınca kural kalkar, küçülme kurulur". S-KS35-2 = A: kilitliyken kart küçülmez (B2 900/900/0, K2 900/600/300).
//   BM-SORU-38 (4) (BAŞ MİMAR KARARI): kilit kaldırılıp aynı kapsama yeniden konunca kart kilitteki hâline döner.
// Veri (ud4586b yardımcıları AYNEN): D 01.11.2026 1.000 · F 01.12.2026 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01.2027 F'ye iade (B2 3 adet; K2 1 adet).
// Bugün 15.01.2027 (sahte, sabit — ders 13 / 22). Sayılar API yanıtından ve veri tabanından (ders 3, 12). Lisans servisi yok (ders 30).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   (a)/(b) "kilit değişince kartı yeniden kurmayan" (e8f58a955) → B2 F 600 / D 100 / gecikmiş 100, K2 F 600 / D 700 (kırmızı); "kartı küçültüp iadeyi en eski borca bırakan" → F 0 ama D 100 (kırmızı).
//   (c) "yalnız kilit KALDIRILINCA kuran" (n2) → 30.11'e geri almada hayalet (kırmızı).
//   (d) "açılış onarımı kartı bozan" (ör. işaretli iadeyi kilitsiz sayan) → yeniden açılışta sayı değişir (kırmızı).
//   (e) "yeniden konmada kurmayan" (n3) → kart 300 kalır, iade yeniden taksit kapatamaz, F açığı ≠ kart kalanı (kırmızı); "büyütmeyi çift sayan" → kart > 900 ya da F ≠ kalan (kırmızı).
//   (f) "işaretsiz iadeyi de aday alan" (n4) → elle büyütülmüş işaretsiz kartı küçültür (kırmızı); "işaretsiz kartı her kilit değişiminde kuran" → aynı.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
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

// Veriyi kurar. tahsil: kart tahsilatları (10.12); bagsiz: [[gün, tutar]] carinin bağsız tahsilatları (kilitli dönemde); diger: eski borç D (01.11) tutarı; sonra: [[gün, tutar]] kilitten SONRA
// açılan açık hesap faturaları; adet: iadenin adedi; taksit: kartın taksit sayısı (adet × 300); lockFirst: kilit iadeden ÖNCE (false → iade kilitsiz yazılır, kilit sonra); iadeAdet0: Düzenle
// adımı için ilk adet (verilirse iade önce bu adetle yazılır).
async function kur(api, { tahsil = [300], bagsiz = [], diger = 0, sonra = [], adet = 3, taksit = 3, lockFirst = true, iade = true, odeme = {}, onceIade = null } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kart İade Kilit Aşan", type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: taksit, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: taksit, firstDue: "2027-02-01" } }, force: true, cashForce: true,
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
// Okuma: veri tabanı (kartın toplamı, taksitleri) + taksit kartı (API) + fatura kartları + cari kartı + Alacak Yaşlandırma (carinin satırı).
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
async function yaslandirma(api, ids) {
  const rep = await okOf("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const row = (rep.rows || []).find(r => String(r[0]).includes("Kart İade Kilit Aşan"));
  // Hücreler biçimli metin ("1.300,00 TL") — kuruşa çevrilir.
  const tl = v => (typeof v === "number" ? kurus(v) : /TL$/.test(String(v)) ? kurus(String(v).replace(/[^\d,-]/g, "").replace(",", ".")) : v);
  return { columns: rep.columns || rep.headers || null, row: row ? row.map(tl) : null };
}
// Kart tahsilatı (12.01) girilip düzenlenir (100 → 50) — routes/plans.mjs → syncOwnCard → ownCard (kartın hedefi yeniden hesaplanır).
async function editTahsilat(api, ids) {
  const id = (await okOf("kart tahsilatı (12.01)", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true }))).entryId;
  assert.ok(id, "12.01 tahsilatının kimliği");
  await okOf("kart tahsilatı düzenle", api.put(`/api/workspace/plans/${ids.P}/entries/${id}`, { kind: "in", amount: "50", method: "cash", date: "2027-01-12", note: "düzenlendi", cashForce: true }));
}
const isaret = (store, ids) => store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null;
const TAKSIT3 = "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000";

const KEYS = ["db", "kart", "acikTaksit", "f", "d", "bakiye", "gecikmis"];
const B2 = { diger: 1000 };
const K2 = { diger: 1000, adet: 1 };
// Beklenen (görev metni BEKLENEN SAYILAR — programdan türetilmedi; kuruş). db: kartın veri tabanındaki toplamı (taksit dağılımı ayrıca acikTaksit'te).
const KILITLI = {
  B2: { db: 90000, kart: [90000, 90000, 0], acikTaksit: "", f: 0, d: 70000, bakiye: 70000, gecikmis: 70000 },
  K2: { db: 90000, kart: [90000, 60000, 30000], acikTaksit: "2027-04-01:30000", f: 30000, d: 100000, bakiye: 130000, gecikmis: 100000 },
};
const KILITSIZ = {
  B2: { db: 30000, kart: [30000, 30000, 0], acikTaksit: "", f: 0, d: 70000, bakiye: 70000, gecikmis: 70000 },
  K2: { db: 60000, kart: [60000, 30000, 30000], acikTaksit: "2027-04-01:30000", f: 30000, d: 100000, bakiye: 130000, gecikmis: 100000 },
};
const ozet = out => ({ db: out.db[0], kart: out.kart, acikTaksit: out.acikTaksit, f: out.f, d: out.d, bakiye: out.bakiye, gecikmis: out.gecikmis });
// DEĞİŞMEZ İDDİA: F açığı, D, bakiye, gecikmiş kilitli hâldekiyle AYNI; kartın Ödenen + Kalan = Toplam; F'nin açığı = kartın Kalan'ı; veri tabanındaki toplam = kartın Toplam'ı.
function degismez(label, out, kilitli) {
  assert.deepEqual([out.f, out.d, out.bakiye, out.gecikmis], [kilitli.f, kilitli.d, kilitli.bakiye, kilitli.gecikmis], `${label}: para sütunları kilitli hâldekiyle aynı ${JSON.stringify(out)}`);
  assert.equal(out.kart[1] + out.kart[2], out.kart[0], `${label}: Ödenen + Kalan = Toplam ${JSON.stringify(out)}`);
  assert.equal(out.f, out.kart[2], `${label}: F'nin açığı = kartın Kalan'ı ${JSON.stringify(out)}`);
  assert.equal(out.db[0], out.kart[0], `${label}: veri tabanındaki toplam = kartın Toplam'ı ${JSON.stringify(out)}`);
}
// Bir hücre: aynı veri klasörüyle açılıp kapanabilen sunucu (yeniden açılış — açılış onarımı). acik(fn) sunucuyu açar, fn(api, store) çalışır, kapatır.
const cell = (name, fn) => it(name, { timeout: 300_000 }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "ud4586d-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const acik = async run => {
    const a = await bootVersion(CURRENT, { ...dirs, now: NOW, integrityScan: false });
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
// Kur → kilitli oku → kilit eylemleri (günler sırayla) → oku.
async function kurVeDegistir(acik, t, veri, gunler) {
  return acik(async (api, store) => {
    const ids = await kur(api, veri);
    assert.equal(isaret(store, ids), 1, "iade işaretli (kilit varken yazıldı)");
    const kilitli = await oku(api, store, ids);
    for (const gun of gunler) await lockTo(api, gun);
    const sonra = await oku(api, store, ids);
    t.diagnostic(JSON.stringify({ kilitli: ozet(kilitli), sonra: ozet(sonra) }));
    return { ids, kilitli, sonra };
  });
}

describe("UD #4586 devam 3 (S-UD4586-3 = A) — Dönem Kilidi değişince kilit altında yazılmış iadenin faturasının kartı yeniden kurulur", () => {
  for (const [ad, veri] of [["B2", B2], ["K2", K2]]) {
    cell(`(${ad === "B2" ? "a" : "b"}) ${ad} — kilit kaldırılınca kart ${ad === "B2" ? "300 / 300 / 0" : "600 / 300 / 300 (01.04 açık)"}, gecikmiş ${ad === "B2" ? "700" : "1.000"} (2.5.1 sayıları)`, async (acik, t) => {
      const { kilitli, sonra } = await kurVeDegistir(acik, t, veri, [""]);
      assert.deepEqual(ozet(kilitli), KILITLI[ad], `kilitli ${JSON.stringify(kilitli)}`);
      assert.deepEqual(ozet(sonra), KILITSIZ[ad], `kilit kaldırılınca ${JSON.stringify(sonra)}`);
      degismez("kilit kaldırılınca", sonra, KILITLI[ad]);
    });
  }
  // Her veri (B2, K2) kendi veri klasöründe (aynı dosyada ikinci kurgu tarih sırası / kilit yüzünden yazılamaz).
  for (const [ad, veri] of [["B2", B2], ["K2", K2]]) {
    cell(`(c) ${ad} — kilit 30.11.2026'ya geri alınınca 2.5.1 sayıları`, async (acik, t) => {
      const { kilitli, sonra } = await kurVeDegistir(acik, t, veri, ["2026-11-30"]);
      assert.deepEqual(ozet(kilitli), KILITLI[ad], `${ad} kilitli ${JSON.stringify(kilitli)}`);
      assert.deepEqual(ozet(sonra), KILITSIZ[ad], `${ad} 30.11'e geri alınınca ${JSON.stringify(sonra)}`);
      degismez(`${ad} 30.11'e geri alınınca`, sonra, KILITLI[ad]);
    });
    cell(`(d) ${ad} — kilit kaldırılmış hâlde program kapanıp AYNI veriyle açılınca sayılar aynı`, async (acik, t) => {
      const { ids, sonra } = await kurVeDegistir(acik, t, veri, [""]);
      await acik(async (api, store, app) => {
        t.diagnostic(`açılış: kilit onarımı ${JSON.stringify(app.context?.ownCardRelock || null)} · iade onarımı ${JSON.stringify(app.context?.ownCardRepair || null)}`);
        const acilis = await oku(api, store, ids);
        t.diagnostic(`${ad} açılıştan sonra ${JSON.stringify(ozet(acilis))}`);
        assert.deepEqual(ozet(acilis), ozet(sonra), `${ad} yeniden açılıştan sonra kapanıştakiyle aynı ${JSON.stringify(acilis)}`);
        assert.deepEqual(ozet(acilis), KILITSIZ[ad], `${ad} yeniden açılıştan sonra 2.5.1 sayıları ${JSON.stringify(acilis)}`);
        degismez(`${ad} yeniden açılış`, acilis, KILITLI[ad]);
      });
    });
    cell(`(e) ${ad} — kilit kaldırılıp 31.12.2026'ya yeniden konunca kart kilitteki hâline döner (BM-SORU-38 (4))`, async (acik, t) => {
      const { kilitli, sonra } = await kurVeDegistir(acik, t, veri, ["", "2026-12-31"]);
      assert.deepEqual(ozet(kilitli), KILITLI[ad], `${ad} kilitli ${JSON.stringify(kilitli)}`);
      assert.deepEqual(ozet(sonra), KILITLI[ad], `${ad} yeniden konunca ${JSON.stringify(sonra)}`);
      degismez(`${ad} yeniden konunca`, sonra, KILITLI[ad]);
    });
  }
  // (f) Kilit YOKKEN yazılmış (işaretsiz — S-K4B3-2 = B) iade (B2 verisi): kart kilit kaldırma / geri almada DEĞİŞMEZ. Sonra aynı kart ELLE (eski sürümün ya da elle düzenlemenin yaptığı
  // gibi; veri tabanına doğrudan) hedefinden 200 TL büyük bırakılır: kilit değişimi onu da DEĞİŞTİRMEZ (aday yalnız işaretli iadesi olan kart — n4'ü ayırır).
  cell("(f) kilit yokken yazılmış (işaretsiz) iadenin kartı kilit kaldırma / geri almada değişmez", async (acik, t) => {
    await acik(async (api, store, app) => {
      const ids = await kur(api, { diger: 1000, lockFirst: false });
      assert.equal(isaret(store, ids), 0, "iade işaretsiz (kilit yokken yazıldı)");
      const kart = () => store.get("SELECT total, updated_at AS u FROM plans WHERE id = ?", ids.P);
      const dene = async etiket => {
        const once = await oku(api, store, ids);
        const kartOnce = kart();
        t.diagnostic(`${etiket} önce: ${JSON.stringify(ozet(once))}`);
        for (const gun of ["", "2026-12-31", "2026-11-30", "", "2026-12-31"]) {
          await lockTo(api, gun);
          const simdi = await oku(api, store, ids);
          assert.deepEqual(ozet(simdi), ozet(once), `${etiket} · kilit ${gun || "kaldır"}: işaretsiz iadenin kartı ve sayıları değişmez ${JSON.stringify(simdi)}`);
          assert.deepEqual(kart(), kartOnce, `${etiket} · kilit ${gun || "kaldır"}: işaretsiz karta yazım yok`);
        }
      };
      await dene("gerçek veri");
      // Elle büyütme: kartın son taksiti + toplam 200 TL.
      const last = store.get("SELECT id FROM plan_items WHERE plan_id = ? ORDER BY due_date DESC, seq DESC LIMIT 1", ids.P);
      app.db.prepare("UPDATE plan_items SET amount = amount + 200 WHERE id = ?").run(last.id);
      app.db.prepare("UPDATE plans SET total = total + 200 WHERE id = ?").run(ids.P);
      await dene("elle büyütülmüş kart");
    });
  });
});
