// 2.5.3 P1f — iadenin kesim kaydını bağsız para belirlemez (routes/invoices.mjs captureHeld → lib/held-replay.mjs heldTakes; göç 68 ile TEK tanım).
// Karar (AYNEN): S-DKP1-B2 = A — KULLANICI 21.12.2026 08:58 UTC: "önerini uygula ANCAK düzeltmeleri ana oturumda sen yap, ajana verme"; öneri: "iadenin yazıldığı anda kestiği taksiti bağsız
// para belirlemez. Sıra: kayıtlı önceki iadeler → kartın tahsilatları → bu iade. Sonuç 2.5.2 ve göçle gelen dosya ile aynı olmalı" (1.000).
// Kâhin programın yeni kodundan TÜRETİLMEDİ: (1) kararın sayısı (S3'te 15.03 Gecikmiş Borç 1.000) ve dar kontrol dk-p1'in B2 kurgusu; (2) v2.5.2 etiketinin GERÇEK koduyla yazılıp güncel kodla
// açılan (göç 68) dosya — aynı işlemler iki yoldan, sonuçlar birebir aynı olmalı; (3) heldTakes için elle sayılmış küçük tablolar (tanım kararın metninden).
// Veri: F 01.12.2026 900 = 3 × 300 ('Bu Satışı Taksitlendir'; t1 01.02, t2 01.03, t3 01.04.2027) · bağsız tahsilat 10.12.2026 (kart seçilmeden) · D 11.12.2026 1.000 (açık hesap) · Dönem
// Kilidi 31.12.2026 · iadeler F'ye bağlı. Saat sahte ve AKAN (ders 13 / 14 — kilit anı kayıtların yazılış anlarından okunur; sabit saatte bütün anlar aynı olurdu): yazım 26.01.2027, okuma
// 15.03.2027 (ayrı açılış — gerçek kurulum gibi). Sayılar veri tabanından ve yanıt gövdesinden (ders 3, 12).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   K1 (S3): kaydı tek borç sırasından okuyan kod (P1 / P1e — kilit anında bağsız paranın kapattığı t1 iadeye verilmez) → R1 t2, R2 t3; R1 iptal edilince t2 açılır, 15.03 Gecikmiş 1.300
//      (kırmızı; doğrusu R1 t1, R2 t2, 1.000). Önceki iadenin KAYDINI saymayan kod → R2 t1 (gecikmiş yine 1.000 — kayıt doğrudan okunur, ayırt eder).
//   K2 (S4 — kart tahsilatı): kartın KENDİ tahsilatını saymayan kod → R1 t1 (kırmızı; doğrusu t2 — kart tahsilatı t1'i kapatmıştı).
//   K3 (S7 — bağsız 600, iade 600): iadenin payını tek borç sırasının o karta verdiğinden (bağsız paranın bıraktığı) okuyan kod → kayıt yalnız t3 (kırmızı; doğrusu t1 + t2).
//   K4: göç ile yerli yazımın ayrıştığı her kod (K1–K3 dahil) — iki yolun bütün okumaları birebir karşılaştırılır.
//   heldTakes tabloları: çıkışı (kart iadesi) düşmeyen, taksite bağlı tahsilatı önce kendi taksitine vermeyen, kartta artık olmayan taksitin kayıt payını yok sayan kod ayrı satırlarda kırmızı.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { before, describe, it } from "node:test";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const YAZIM = { time: "2027-01-26T09:00:00+03:00", fixed: false };
const OKUMA = { time: "2027-03-15T10:00:00+03:00", fixed: false };
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 30));
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
// Kurgular: bağsız tahsilat (kart seçilmeden), kart tahsilatı (taksit seçilmeden), D (yeni açık borç), iadeler (gün, adet), iptal edilen iadelerin sırası.
const KURGU = [
  { ad: "S3", bagsiz: 300, D: 1000, iadeler: [["2027-01-10", 1], ["2027-01-20", 1]], iptal: [0] },
  { ad: "S4", kart: 300, iadeler: [["2027-01-10", 1], ["2027-01-20", 1]], iptal: [] },
  { ad: "S5", bagsiz: 300, iadeler: [["2027-01-10", 1], ["2027-01-20", 1]], iptal: [] },
  { ad: "S7", bagsiz: 600, iadeler: [["2027-01-10", 2]], iptal: [] },
];
async function yaz(api) {
  const out = [];
  for (const k of KURGU) {
    const x = { k, R: [] };
    x.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: `P1F ${k.ad}`, type: "customer", registeredOn: "2026-09-01" }))).id;
    const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
      kind: "sale", accountId: x.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
      payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
    }));
    x.F = f.id;
    x.P = f.planId || f.plan?.id;
    assert.ok(x.P, "faturanın kendi kartı açıldı");
    x.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${x.F}`))).lines[0].id;
    out.push(x);
  }
  for (const x of out) {
    if (x.k.kart) await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${x.P}/entries`, { kind: "in", amount: String(x.k.kart), method: "cash", date: "2026-12-10", cashForce: true }));
    if (x.k.bagsiz) await okOf("bağsız tahsilat", api.post(`/api/workspace/accounts/${x.C}/entries`, { kind: "in", amount: String(x.k.bagsiz), date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
    if (x.k.D) await okOf("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: x.C, issueDate: "2026-12-11", lines: [{ name: "Yeni", qty: 1, unitPrice: x.k.D, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }));
  }
  await bekle();
  await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await bekle();
  for (const day of ["2027-01-10", "2027-01-20"]) {
    for (const x of out) {
      for (const [d, qty] of x.k.iadeler) {
        if (d !== day) continue;
        x.R.push((await okOf(`iade ${d}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: x.C, originalId: x.F, issueDate: d, lines: [{ originLineId: x.line, qty }], payment: {}, force: true, cashForce: true }))).id);
        await bekle();
      }
    }
  }
  for (const x of out) {
    for (const index of x.k.iptal) {
      await okOf("iade iptal", api.post(`/api/workspace/invoices/${x.R[index]}/cancel`, { reason: "deneme" }));
      await bekle();
    }
  }
  return out;
}
const kayit = (store, x, returnId) => {
  const list = JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnId)?.j || "{}").heldCutItems?.[x.P];
  return Array.isArray(list) ? list.map(row => `${row.dueDate}:${kurus(row.take)}`).join(" ") : null;
};
async function oku(api, store, list) {
  const res = {};
  for (const x of list) {
    const plan = await okOf("kart", api.get(`/api/workspace/plans/${x.P}`));
    const items = plan.items || plan.plan?.items || [];
    const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${x.C}`))).totals;
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${x.F}`));
    res[x.k.ad] = {
      kayit: x.R.map(id => kayit(store, x, id)),
      taksit: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", x.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" "),
      acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
      f: kurus("ownOpen" in inv ? inv.ownOpen : inv.open),
      bakiye: kurus(acc.balance),
      gecikmis: kurus(acc.overdueDebt),
    };
  }
  return res;
}
// Yazan sürüm → güncel kod aynı klasörü 15.03'te açar: okuma, kilit kaldır → okuma, kilit yeniden → okuma.
async function yol(yazan) {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p1f-kayit-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const ac = async (version, now, run) => {
    const a = await bootVersion(version, { ...dirs, now, integrityScan: false });
    try {
      return await run(await a.login(), a.app.store);
    } finally {
      await a.close();
    }
  };
  try {
    const list = await ac(yazan, YAZIM, api => yaz(api));
    return await ac(CURRENT, OKUMA, async (api, store) => {
      const out = { kilitli: await oku(api, store, list) };
      await bekle();
      await okOf("kilit kaldır", api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
      await bekle();
      out.kilitsiz = await oku(api, store, list);
      await okOf("kilit yeniden", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
      await bekle();
      out.yeniden = await oku(api, store, list);
      return out;
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("2.5.3 P1f — iadenin kesim kaydı: kayıtlı önceki iadeler → kartın tahsilatları → bu iade (S-DKP1-B2 = A)", () => {
  let yerli = null;
  it("(K1–K3) güncel kodla yazılan iadenin kaydı bağsız paradan bağımsız; S3 15.03 Gecikmiş Borç 1.000", { timeout: 600_000 }, async () => {
    yerli = await yol(CURRENT);
    const { S3, S4, S5, S7 } = yerli.kilitli;
    assert.deepEqual(S3.kayit, ["2027-02-01:30000", "2027-03-01:30000"], "S3: R1 t1'i, R2 t2'yi keser (bağsız para t1'i almaz)");
    assert.equal(S3.gecikmis, 100000, "S3: 15.03 Gecikmiş Borç = D 1.000 (t2 R2'nin kaydında; t1 bağsız parayla kapalı)");
    assert.equal(S3.bakiye, 130000, "S3: bakiye 1.300 (1.000 + 900 − 300 − 300)");
    assert.equal(S3.acikTaksit, "2027-04-01:30000", "S3: açık yalnız t3");
    assert.deepEqual(S4.kayit, ["2027-03-01:30000", "2027-04-01:30000"], "S4: kart tahsilatı t1'i kapatmıştı — R1 t2, R2 t3");
    assert.deepEqual(S5.kayit, ["2027-02-01:30000", "2027-03-01:30000"], "S5: R1 t1, R2 t2");
    assert.deepEqual(S7.kayit, ["2027-02-01:30000 2027-03-01:30000"], "S7: iadenin payı 600 — t1 + t2 (bağsız 600 kaydı belirlemez)");
    assert.equal(S7.bakiye, -30000, "S7: bakiye −300 (900 − 600 − 600)");
    assert.equal(S7.gecikmis, 0, "S7: gecikmiş yok");
    assert.equal(yerli.kilitsiz.S3.gecikmis, 100000, "S3 kilit kalkınca: kart kayıttan küçülür, gecikmiş 1.000");
    assert.equal(yerli.kilitsiz.S3.taksit, "2027-02-01:30000 2027-04-01:30000", "S3 kilit kalkınca: kart R2'nin kaydındaki t2 kadar küçülür");
    assert.deepEqual(yerli.yeniden, yerli.kilitli, "kilit yeniden konunca kilitli hâlin okumaları geri gelir");
  });
  it("(K4) v2.5.2'nin gerçek koduyla yazılıp güncellenen dosya (göç 68) ile güncel kodla yazılan dosya birebir aynı", { timeout: 600_000, skip: tagsAvailable(["v2.5.2"]) ? false : "v2.5.2 etiketi yok (git fetch --tags)" }, async () => {
    const goc = await yol("v2.5.2");
    if (!yerli) yerli = await yol(CURRENT);
    for (const hal of ["kilitli", "kilitsiz", "yeniden"]) for (const ad of Object.keys(goc[hal])) assert.deepEqual(yerli[hal][ad], goc[hal][ad], `${hal} / ${ad}: yerli = göç`);
  });
});

describe("2.5.3 P1f — heldTakes tanımı (elle sayılmış tablolar)", () => {
  // Modül testin içinde yüklenir: eski kodda (dışa aktarım yok) yalnız bu bölüm "is not a function" ile kırmızı olur, kurgu bölümü yine koşar (ders 7 / 38).
  let heldOrder = null;
  let heldTakes = null;
  let order = null;
  before(async () => {
    ({ heldOrder, heldTakes } = await import("../server/lib/held-replay.mjs"));
    order = heldOrder([
      { id: "t3", seq: 3, dueDate: "2027-04-01", amount: 300 },
      { id: "t1", seq: 1, dueDate: "2027-02-01", amount: 300 },
      { id: "t2", seq: 2, dueDate: "2027-03-01", amount: 300 },
    ]);
  });
  const kisa = result => result.list.map(row => `${row.id}:${kurus(row.take)}`).join(" ");
  it("sıra vadeyle; kayıtsız ve tahsilatsız kartta iade en eski açıktan", () => {
    assert.deepEqual(order.map(item => item.id), ["t1", "t2", "t3"]);
    assert.equal(kisa(heldTakes({ order, share: 45000 })), "t1:30000 t2:15000");
  });
  it("önceki kayıt önce, sonra tahsilat (taksite bağlı önce kendi taksitine), sonra bu iade", () => {
    // kayıt t1 300; t3'e bağlı tahsilat 400 → t3 300, artan 100 en eski açığa (t2) → bu iade 300: t2 200
    assert.equal(kisa(heldTakes({ order, priors: [[{ id: "t1", take: 300 }]], collections: [{ kind: "in", amount: 40000, itemId: "t3" }], share: 30000 })), "t2:20000");
  });
  it("kart iadesi (çıkış) tahsilattan düşer; çıkış tahsilatı aşarsa göçte okunamaz, yazımda en geç taksitten geri açılır", () => {
    assert.equal(kisa(heldTakes({ order, collections: [{ kind: "in", amount: 30000 }, { kind: "out", amount: 10000 }], share: 30000 })), "t1:10000 t2:20000");
    const collections = [{ kind: "in", amount: 30000, itemId: "t2" }, { kind: "out", amount: 40000 }];
    assert.deepEqual(heldTakes({ order, collections, share: 30000 }), { negative: true });
    assert.equal(kisa(heldTakes({ order, collections, share: 30000, onNegative: "back" })), "t1:30000");
    // t1'e bağlı tahsilatın kart iadesi t1'i geri açar (kartın kendi dağılımı gibi en geç taksitten) → iade t1'i keser (geri açmayan kod t2 derdi)
    assert.equal(kisa(heldTakes({ order, collections: [{ kind: "in", amount: 30000, itemId: "t1" }, { kind: "out", amount: 30000 }], share: 30000, onNegative: "back" })), "t1:30000");
  });
  it("önceki kaydın taksiti kartta artık yoksa o pay tahsilatlardan sonra en eski açıktan", () => {
    assert.equal(kisa(heldTakes({ order, priors: [[{ id: "silinmis", take: 300 }]], collections: [{ kind: "in", amount: 30000 }], share: 30000 })), "t3:30000");
  });
});
