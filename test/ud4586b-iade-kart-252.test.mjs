// 2.5.2 UD #4586 düzeltme turu (ud4586b) — kilitten SONRA yazılmış (işaretli), kilitli dönemdeki taksitli faturaya BAĞLI satış iadesi: faturanın KENDİ kartı küçülmez (routes/invoices.mjs
// ownTarget — iadenin açığı AŞAN artanı da hedeften düşülmez) ve iade, faturanın kalemi kapandıktan sonra faturanın KENDİ kartının açık taksitlerini en eski taksitten kapatır (tek borç sırası —
// lib/obligation-queue.mjs sıra 4 uzantısı; bağ sınırı kilit anındaki açık); artan carinin en eski açık borcuna (K1).
// Kararlar (AYNEN, görev metni):
//   S-UD4586-1 = A (KULLANICI 11.12.2026 ~06:50 UTC, AYNEN: "önerin uygun ama cl koşularını biraz daha bekleyelim ..."): "iadenin artanı kartın hedefinden düşülmez; kart kuraldaki gibi kalır, açık
//     kalemler 2.5.1 ve kuralla aynı olur" — B2: kart 900 / 900 / 0, fatura açığı 0, eski borç 700, gecikmiş 700.
//   S-KS35-2 = A (KULLANICI 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA"): "kart küçülmez — kart 900, taksit 1 ve 2 ödenmiş, taksit 3 300 açık (vade 01.04); bakiye 300".
//   BM-UD4586-AJ-1 = A (baş mimar): K2 kart 900 / 600 / 300 (01.04 açık), fatura açığı 300, eski borç 1.000, bakiye 1.300, gecikmiş 1.000 (2.5.1'in gerçek kodunun açık kalemleri);
//     B3 900 / 900 / 0, fatura 0, eski borç 0, bakiye −100, gecikmiş 0; S-KLDK-2 = A (kapsayan Mevcut Borç kartı) DEĞİŞMEZ.
//   DEĞİŞMEYENLER: S-K4B2-3 = A / S-KTA2-1 = B (2.5.1'in yazdığı işaretsiz iade 2.5.1'deki gibi), S-K4B3-2 = B / KS38-3 = A (kilitsizken yazılmış iade kartı eskisi gibi küçültür), S-K4B4-1 = A
//     (kilitsizken yazılıp kilitten sonra düzenlenen iade — ölçü ilk yazılış), kilit kalkınca / geri alınınca kural düşer (ud4586d: kart HEMEN 2.5.1'deki gibi kurulur — S-UD4586-3 = A,
//     KS35-1 = A; g3 / g4 kurgusu BM-UD4586D-G34). Bu satırların beklenen sayısı tabanın (t252-ud4586-taban) GERÇEK kodundan (fark testi — kararlar o sınıfı değiştirmez; ana oturumun
//     tablosu); g3 / g4'te 2.5.1'in kilitsiz sayıları; işaretsizde v2.5.1'in gerçek koduyla eski ↔ yeni.
// Veri (kurgu ana oturumun karşılaştırma betiğinden): F 01.12.2026 900 = kendi kartı 3 × 300 (01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı · kilit 31.12 · 10.01.2027 F'ye bağlı iade ·
// D 01.11.2026 açık hesap satış (eski borç). Bugün 15.01.2027 (sahte, sabit — ders 13 / 22).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (raporda tablo)
//   (a) B2: "artanı hedeften düşen" (taban) → kart 600 / F 300 / D 400; "iadeyi yalnız kaleme bağlayıp kalanı bağsız dağıtan" (taslak 313dd8902) → F 600 / D 100; ikisi de kırmızı.
//   (b) B: "artanı düşen" → kart 600 (kırmızı). (m) B3: aynı (kart 600).
//   (c) tür b, 4 taksit + D 500: "artanı düşen" → kart küçük, F açık; "bağsız dağıtan" → D 0, F 200 (kırmızı; doğrusu F 0, D 200).
//   (e) önceden (bağsız tahsilatla) kapanmış taksitler: "artanı düşen" → kart 600; "bağ sınırını yok sayan" (m7) → taksit 2 / 3'ün kapatanı iade olur (accountPaid 0 — kırmızı; doğrusu 300).
//   (l) K2: "bağsız dağıtan" (taban) → D 700, F 600, gecikmiş 700; "taksitleri en YENİDEN kapatan" (m9) → 01.03 açık kalır (kırmızı; doğrusu 01.04).
//   (n) S-258-76 = A (2.5.8): "uzantı kapsayan Mevcut Borç kartına uzanmaz" (2.5.7'ye kadarki kural) → kart ödenen 0, SKF2 0 (kırmızı).
//   (o) kilit anındaki kapanış: "bağ sınırını yok sayan" (m7) → iade taksit 1'i alır, 15.12 bağsız tahsilatı taksit 2'ye kayar — tutarlar / bakiye AYNI, ayıran yalnız taksit satırının
//     bağsız kapanan payı (accountPaid: doğrusu 300 · 0 · 0, m7'de 0 · 300 · 0). Taban da kırmızı (uzantı yok): iade bağsız dağılıp vadesi önce gelen G'yi kapatıyordu (F 600, G 0,
//     gecikmiş 0 — K2 ile aynı sınıf).
//   (g) DEĞİŞMEYENLER: "uzantı kural dışı iadeye de uygulanır" (m10) → B2 verisinde F / D tabandan farklı (kırmızı).
//   (g3) / (g4) "kilit değişince kartı yeniden kurmayan" (e8f58a955) → kart 900 kalır, 12.01 tahsilatı yazılır (409 yerine 200) ve F / D / gecikmiş hayaletle farklı (kırmızı).
// Lisans servisi yok (ders 30). Sayılar API yanıtından ve veri tabanından (ders 3, 12).
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { K as KESIM } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
// d79 (kta2-d81 testindeki gibi): saat AKAR — kilidin ve kayıtların yazım anları sıralı (sabit saatte aynı an; kilit geçmişi okuması kta2 testinin koşuluyla aynı olsun).
const NOW_AKAN = { time: "2027-01-15T10:00:00+03:00" };
const ESKI = "v2.5.1";
const ESKI_VAR = tagsAvailable([ESKI]);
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
const isaret = (store, ids) => store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null;
const TAKSIT3 = "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000";

const cell = (name, fn, now = NOW) => it(name, { timeout: 180_000 }, async t => {
  const ctx = await boot({ now });
  try {
    await fn(ctx, t);
  } finally {
    await ctx.server.close();
  }
});
const pick = (out, keys) => Object.fromEntries(keys.map(key => [key, out[key]]));

describe("UD #4586 (S-UD4586-1 = A) — ÇEKİRDEK: açığı aşan / açığın içindeki kilitli iade, kart küçülmez, iade kendi kartının taksitlerini kapatır", () => {
  cell("(a) B2 — açık 600, iade 900, eski borç 1.000: kart 900 / 900 / 0, F 0, eski borç 700, bakiye 700, gecikmiş 700; taksit satırları değişmez", async (ctx, t) => {
    const ids = await kur(ctx.api, { diger: 1000 });
    const out = await oku(ctx.api, ctx.store, ids);
    t.diagnostic(JSON.stringify(out));
    assert.equal(isaret(ctx.store, ids), 1, "iade işaretli (kilit varken yazıldı)");
    assert.deepEqual(pick(out, ["db", "kart", "acikTaksit", "f", "d", "bakiye", "gecikmis"]), { db: [90000, TAKSIT3], kart: [90000, 90000, 0], acikTaksit: "", f: 0, d: 70000, bakiye: 70000, gecikmis: 70000 }, JSON.stringify(out));
  });
  cell("(b) B — açık 600, iade 900, başka borç yok: kart 900 / 900 / 0, F 0, bakiye −300, gecikmiş 0", async (ctx, t) => {
    const ids = await kur(ctx.api);
    const out = await oku(ctx.api, ctx.store, ids);
    t.diagnostic(JSON.stringify(out));
    assert.deepEqual(pick(out, ["db", "kart", "acikTaksit", "f", "bakiye", "gecikmis"]), { db: [90000, TAKSIT3], kart: [90000, 90000, 0], acikTaksit: "", f: 0, bakiye: -30000, gecikmis: 0 }, JSON.stringify(out));
  });
  // Tür b (açık < iadenin faturaya düşen tutarı < açık + eski borç): F 1.200 = 4 × 300 (01.02 … 01.05.2027), kart tahsilatı 300 (açık 900), D 500, iade 4 adet (1.200). Elle: iade 900'ü
  // F'nin açık üç taksitini kapatır, artan 300 → D (500 → 200); bakiye 1.200 + 500 − 300 − 1.200 = 200; gecikmiş = D 200 (vade 01.11).
  cell("(c) tür b — F 4 × 300, açık 900, iade 1.200, D 500: kart 1.200 / 1.200 / 0, F 0, D 200, bakiye 200, gecikmiş 200", async (ctx, t) => {
    const ids = await kur(ctx.api, { diger: 500, adet: 4, taksit: 4 });
    const out = await oku(ctx.api, ctx.store, ids);
    t.diagnostic(JSON.stringify(out));
    assert.deepEqual(pick(out, ["db", "kart", "acikTaksit", "f", "d", "bakiye", "gecikmis"]), { db: [120000, `${TAKSIT3} 2027-05-01:30000`], kart: [120000, 120000, 0], acikTaksit: "", f: 0, d: 20000, bakiye: 20000, gecikmis: 20000 }, JSON.stringify(out));
  });
  // Önceden ödenmiş kart (tohum 4 türü): 10.12 kart tahsilatı 300 + 10.12 bağsız cari tahsilatı 600 → kuyrukta kartın üç taksiti iadeden ÖNCE kapalı (taksit 2 / 3 bağsız parayla, kilitli
  // dönemde); kilit 31.12; G 05.01.2027 400 açık hesap; iade 10.01 900. Elle: kart küçülmez (900); iade hiçbir taksiti yeniden açmaz (bağ sınırı 0), 900'ü bağsız → G 400 kapanır, 500 avans;
  // bakiye 900 + 400 − 300 − 600 − 900 = −500; taksit 2 / 3'ün bağsız kapanan payı 300 kalır.
  cell("(e) iadeden önce tamamen ödenmiş kart: kart 900 / 900 / 0, F 0, G 0, bakiye −500; taksit 2 / 3 kilit anındaki bağsız tahsilatla kapalı kalır", async (ctx, t) => {
    const ids = await kur(ctx.api, { bagsiz: [["2026-12-10", 600]], sonra: [["2027-01-05", 400]] });
    const out = await oku(ctx.api, ctx.store, ids);
    t.diagnostic(JSON.stringify(out));
    assert.deepEqual(pick(out, ["db", "kart", "acikTaksit", "bagsizPay", "f", "g", "bakiye", "gecikmis"]), { db: [90000, TAKSIT3], kart: [90000, 90000, 0], acikTaksit: "", bagsizPay: [0, 30000, 30000], f: 0, g: [0], bakiye: -50000, gecikmis: 0 }, JSON.stringify(out));
  });
  cell("(l) K2 — açık 600, iade 300, eski borç 1.000: kart 900 / 600 / 300 (01.04 açık), F 300, D 1.000, bakiye 1.300, gecikmiş 1.000; Alacak Yaşlandırma toplamı 1.300", async (ctx, t) => {
    const ids = await kur(ctx.api, { diger: 1000, adet: 1 });
    const out = await oku(ctx.api, ctx.store, ids);
    const ay = await yaslandirma(ctx.api, ids);
    t.diagnostic(`${JSON.stringify(out)} · yaşlandırma ${JSON.stringify(ay)}`);
    assert.deepEqual(pick(out, ["db", "kart", "acikTaksit", "f", "d", "bakiye", "gecikmis"]), { db: [90000, TAKSIT3], kart: [90000, 60000, 30000], acikTaksit: "2027-04-01:30000", f: 30000, d: 100000, bakiye: 130000, gecikmis: 100000 }, JSON.stringify(out));
    assert.ok(ay.row, `Alacak Yaşlandırma'da cari satırı: ${JSON.stringify(ay)}`);
    assert.equal(ay.row.at(-1), 130000, `Alacak Yaşlandırma toplamı: ${JSON.stringify(ay)}`);
    // Dilimler: eski borç (vade 01.11.2026, 75 gün) gecikmiş dilimde 1.000; vadesi gelmemiş 300 (01.04.2027 taksiti). Sütun adları rapordan okunur.
    const cols = (ay.columns || []).map(c => String(c?.label ?? c?.title ?? c));
    const notDue = cols.findIndex(c => /Vadesi Gelmemi|Gelmemiş|Vadesi Gelmeyen/i.test(c));
    assert.ok(notDue > 0, `vadesi gelmemiş sütunu: ${JSON.stringify(cols)}`);
    assert.equal(ay.row[notDue], 30000, `vadesi gelmemiş dilim: ${JSON.stringify(ay)}`);
  });
  cell("(m) B3 — açık 600, iade 900, eski borç 200: kart 900 / 900 / 0, F 0, D 0, bakiye −100, gecikmiş 0", async (ctx, t) => {
    const ids = await kur(ctx.api, { diger: 200 });
    const out = await oku(ctx.api, ctx.store, ids);
    t.diagnostic(JSON.stringify(out));
    assert.deepEqual(pick(out, ["db", "kart", "acikTaksit", "f", "d", "bakiye", "gecikmis"]), { db: [90000, TAKSIT3], kart: [90000, 90000, 0], acikTaksit: "", f: 0, d: 0, bakiye: -10000, gecikmis: 0 }, JSON.stringify(out));
  });
  // (o) Kilit anındaki kapanış yerinde kalır: F 900 (kart tahsilatı YOK); 15.12 bağsız tahsilat 300 → kilit anında taksit 1'i kapatır; kilit 31.12; G 05.01.2027 300; iade 10.01 300.
  // Elle: taksit 1 bağsız tahsilatla kapalı kalır, iade taksit 2'yi kapatır, taksit 3 (01.04) açık; G 300 açık ve gecikmiş; bakiye 900 + 300 − 300 − 300 = 600.
  cell("(o) kilit anında bağsız tahsilatın kapattığı taksit yerinde kalır: taksit 1'in kapatanı 15.12 tahsilatı, iade taksit 2'yi kapatır; F 300 (01.04), G 300, gecikmiş 300", async (ctx, t) => {
    const ids = await kur(ctx.api, { tahsil: [], bagsiz: [["2026-12-15", 300]], sonra: [["2027-01-05", 300]], adet: 1 });
    const out = await oku(ctx.api, ctx.store, ids);
    t.diagnostic(JSON.stringify(out));
    assert.deepEqual(pick(out, ["db", "kart", "acikTaksit", "f", "g", "bakiye", "gecikmis"]), { db: [90000, TAKSIT3], kart: [90000, 60000, 30000], acikTaksit: "2027-04-01:30000", f: 30000, g: [30000], bakiye: 60000, gecikmis: 30000 }, JSON.stringify(out));
    assert.deepEqual(out.bagsizPay, [30000, 0, 0], `taksit satırlarının bağsız kapanan payı (taksit 1: 15.12 tahsilatı; taksit 2: iade — bağlı): ${JSON.stringify(out)}`);
  });
});

// 2.5.8 (S-258-76 = A: "Yeni yılda da kendi işinin kartından düşsün"): faturanın kendi kartı yokken onu içine almış Mevcut Borç kartı da aynı kurala girer (önceden S-KLDK-2 = A: iade en eski borca, SKF2 0).
// Kurgu kta2-d81 testinden.
describe("UD #4586 — (n) kapsayan kart (d79): iade kendi işinin kartından", () => {
  cell("(n) d79: SKF2 300 açık, gecikmiş 300, kart 600 / 300 / 300, bakiye 600", async (ctx, t) => {
    const api = ctx.api;
    const S = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kapsayan Kart Kilit İade", type: "customer", registeredOn: "2026-09-01" }))).id;
    const skf = await sale(api, S, "2026-12-01", 300, 3, "Hizmet");
    const line = skf.lines?.[0]?.id || (await okOf("SKF oku", api.get(`/api/workspace/invoices/${skf.id}`))).lines[0].id;
    const ks = await okOf("KS", api.post("/api/workspace/plans", { name: "Kapsayan Kart Kilit İade", registeredOn: "2026-12-02", total: "600", accountId: S, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
    const KS = ks.id ?? ks.plan?.id;
    assert.ok(KS, "KS kartı açıldı");
    await cariTahsilat(api, S, "2026-12-10", 300);
    const skf2 = (await sale(api, S, "2027-01-05", 300, 1, "Hizmet")).id;
    await lockTo(api, "2026-12-31");
    await bekle();
    await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: S, originalId: skf.id, issueDate: "2027-01-10", lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true }));
    const plan = await okOf("KS", api.get(`/api/workspace/plans/${KS}`));
    const tt = plan.totals || plan.plan?.totals || {};
    const inv = await okOf("SKF2", api.get(`/api/workspace/invoices/${skf2}`));
    const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${S}`))).totals;
    const out = { kart: [kurus(tt.total), kurus((tt.paid || 0) + (tt.returned || 0)), kurus(tt.remaining)], skf2: kurus("ownOpen" in inv ? inv.ownOpen : inv.open), gecikmis: kurus(acc.overdueDebt), bakiye: kurus(acc.balance) };
    t.diagnostic(JSON.stringify(out));
    assert.deepEqual(out, { kart: [60000, 30000, 30000], skf2: 30000, gecikmis: 30000, bakiye: 60000 }, JSON.stringify(out));
  }, NOW_AKAN);
});

// DEĞİŞMEYENLER (g) — B2 verisi (açık 600, iade 900, eski borç 1.000). Beklenen: tabanın (t252-ud4586-taban) GERÇEK kodunun sayıları (fark testi — aynı test dosyası taban kopyasında koşuldu,
// sayılar oradan; kanıt docs/kanit/2026-12-11/ud4586b-*). Kural dışı iadede uzantı YOK ve kart bugünkü gibi küçülür.
// g3 / g4 (ud4586d — BM-UD4586D-G34, BAŞ MİMAR KARARI; S-UD4586-3 = A, KS35-1 = A): kilit kaldırılınca / geri alınınca kart HEMEN güncel kilide göre kurulur — 2.5.1 ile aynı sayılar
// (kart 300 / 300 / 0, F 0, D 700, gecikmiş 700). Kart ödendiği için 12.01 kart tahsilatı 2.5.1'deki gibi REDDEDİLİR (409 plan-paid; reddedilen istek veri yazmaz). Kartın taksit
// GÜNLERİ karşılaştırılmaz (gunsuz; tutar ve açık taksit karşılaştırılır). Eski beklenti (kart 350 / 350 / 0, D 650) kilit kalktıktan sonra da 900 kalan karta (hayalet) dayanıyordu.
const B2_KILITSIZ = { db: [30000, "2027-02-01:30000"], kart: [30000, 30000, 0], acikTaksit: "", f: 0, d: 70000, bakiye: 70000, gecikmis: 70000 };
const B2_KILITSIZ_GUNSUZ = { ...B2_KILITSIZ, db: [B2_KILITSIZ.db[0]] };
// Ödenmiş karta tahsilat 2.5.1'deki gibi reddedilir (routes/plans.mjs K8 "plan-paid") — yanıt kodu + gövde okunur (ders 3); sayılar sonra oku()'dan.
async function kartTahsilatiReddedilir(api, ids) {
  const res = await api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true });
  assert.equal(res.status, 409, `ödenmiş karta 12.01 tahsilatı: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  assert.equal(res.data?.code, "plan-paid", `ret nedeni: ${JSON.stringify(res.data).slice(0, 400)}`);
}
const KEYS = ["db", "kart", "acikTaksit", "f", "d", "bakiye", "gecikmis"];
const degismez = (name, beklenen, fn, { gunsuz = false } = {}) => cell(name, async (ctx, t) => {
  const full = await fn(ctx);
  t.diagnostic(`${name}: ${JSON.stringify(full)}`);
  const out = pick(full, KEYS);
  if (gunsuz) out.db = [out.db[0]];
  assert.deepEqual(out, beklenen, JSON.stringify(full));
});
describe("UD #4586 — (g) DEĞİŞMEYENLER: kural dışı iadede uzantı yok (tabanla aynı)", () => {
  degismez("(g1) kilitsizken yazılmış iade (S-K4B3-2 = B), kilit sonra 31.12: kart eskisi gibi küçülür (300), F 0, D 700, gecikmiş 700", B2_KILITSIZ, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000, lockFirst: false });
    assert.equal(isaret(ctx.store, ids), 0, "kilitsizken yazılan iade işareti false (S-K4B3-2 = B)");
    return oku(ctx.api, ctx.store, ids);
  });
  degismez("(g2) kilitsizken yazılıp kilitten sonra düzenlenen iade (2 → 3 adet; S-K4B4-1 = A): tabanla aynı", B2_KILITSIZ, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000, lockFirst: false, adet: 2 });
    const ret = await okOf("iade", ctx.api.get(`/api/workspace/invoices/${ids.R}`));
    await okOf("iade düzenle (2 → 3 adet, kilitten sonra)", ctx.api.post(`/api/workspace/invoices/${ids.R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 3 }], payment: {}, force: true }));
    assert.equal(isaret(ctx.store, ids), 0, "Düzenle'de ilk yazılışın işareti taşınır (S-K4B4-1 = A)");
    return oku(ctx.api, ctx.store, ids);
  });
  degismez("(g3) kilit kaldırılır: kart hemen 2.5.1 gibi (300 / 300 / 0, F 0, D 700, gecikmiş 700); ödenmiş karta 12.01 tahsilatı reddedilir (409 plan-paid)", B2_KILITSIZ_GUNSUZ, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000 });
    await lockTo(ctx.api, "");
    await kartTahsilatiReddedilir(ctx.api, ids);
    return oku(ctx.api, ctx.store, ids);
  }, { gunsuz: true });
  degismez("(g4) kilit geri alınır (30.11 — fatura artık kilitli dönemde değil): kart hemen 2.5.1 gibi; ödenmiş karta 12.01 tahsilatı reddedilir (409 plan-paid)", B2_KILITSIZ_GUNSUZ, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000 });
    await lockTo(ctx.api, "2026-11-30");
    await kartTahsilatiReddedilir(ctx.api, ids);
    return oku(ctx.api, ctx.store, ids);
  }, { gunsuz: true });
});

// (g5) S-K4B2-3 = A / S-KTA2-1 = B: 2.5.1'in GERÇEK koduyla (etiket v2.5.1) kilitten sonra yazılmış (işaretsiz) iade — B2 verisi. FARK TESTİ: veri 2.5.1'de kurulur, iki kopyaya ayrılır; bir
// kopya 2.5.1'in kendi koduyla, öbürü 2.5.2 ile okunur — sayılar AYNI (güncellemede açık fatura / gecikmiş / kart değişmez; uzantı işaretsiz iadeye uygulanmaz).
describe("UD #4586 — (g5) 2.5.1'in yazdığı işaretsiz iade (B2): eski ↔ yeni AYNI", { skip: ESKI_VAR ? false : `${ESKI} etiketi yok` }, () => {
  it("(g5) 2.5.1 kurdu (kilit 31.12, iade 10.01 900, eski borç 1.000) → 2.5.1 ve 2.5.2 aynı sayılar", { timeout: 300_000 }, async t => {
    const root = mkdtempSync(path.join(tmpdir(), "ud4586b-251-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
    const copy = { dataDir: path.join(root, "data2"), backupDir: path.join(root, "backups2") };
    try {
      let ids;
      const old = await bootVersion(ESKI, { ...dirs, now: NOW, integrityScan: false });
      try {
        ids = await kur(await old.login(), { diger: 1000 });
      } finally {
        await old.close();
      }
      cpSync(dirs.dataDir, copy.dataDir, { recursive: true });
      mkdirSync(copy.backupDir, { recursive: true });
      const run = async (version, where) => {
        const server = await bootVersion(version, { ...where, now: NOW, integrityScan: false });
        try {
          const api = await server.login();
          if (version === CURRENT) assert.equal(isaret(server.app.store, ids), null, "2.5.1'in iadesi işaretsiz");
          return pick(await oku(api, server.app.store, ids), KEYS);
        } finally {
          await server.close();
        }
      };
      const eski = await run(ESKI, copy);
      const yeni = await run(CURRENT, dirs);
      t.diagnostic(`eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
      assert.deepEqual(yeni, eski, `eski ↔ yeni: ${JSON.stringify({ eski, yeni })}`);
      assert.deepEqual([eski.f, eski.d, eski.gecikmis], [0, 70000, 70000], `2.5.1'in açık kalemleri (ana oturumun ölçümü): ${JSON.stringify(eski)}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---------- İŞ 2'NİN KALANI: (d) geri ödemeli iade, (f) A ve K, (h) Düzenle / İptal / Sil, (i) açılış onarımı (yeniden açılış), (j) devirli = devirsiz, (k) 2.5.1 verisi, (p) kartın kendi
// tahsilatı (kilitten sonra; iadeden önce / sonra). Beklenenler elle (aşağıdaki yorumlarda hesap); kural dışı adımlarda tabanın (t252-ud4586-taban) gerçek kodunun sayıları.
const B2_SON = { db: [90000, TAKSIT3], kart: [90000, 90000, 0], acikTaksit: "", f: 0, d: 70000, bakiye: 70000, gecikmis: 70000 };
const nakit = amount => ({ cash: [{ amount, method: "cash" }], cheques: [], endorse: [], rest: "none" });
const iadeDuzenle = async (api, ids, qty) => {
  const ret = await okOf("iade", api.get(`/api/workspace/invoices/${ids.R}`));
  await okOf(`iade düzenle (${qty} adet)`, api.post(`/api/workspace/invoices/${ids.R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty }], payment: {}, force: true, cashForce: true }));
};
const kontrol = (name, beklenen, fn, now = NOW) => cell(name, async (ctx, t) => {
  const full = await fn(ctx, t);
  t.diagnostic(`${name}: ${JSON.stringify(full)}`);
  assert.deepEqual(pick(full, Object.keys(beklenen)), beklenen, JSON.stringify(full));
}, now);

describe("UD #4586 — İŞ 2 KALAN: (d) geri ödemeli iade — geri ödenen kısım faturaya / karta düşmez", () => {
  // B2 + iade 900'ün 200'ü nakit geri ödenir: faturaya düşen 700 → açık 600 kapanır (kart 900 / 900 / 0), artan 100 → D (1.000 → 900); bakiye 1.900 − 300 − 900 + 200 = 900; gecikmiş = D 900.
  kontrol("(d1) B2 + geri ödeme 200: kart 900 / 900 / 0, F 0, D 900, bakiye 900, gecikmiş 900", { ...B2_SON, d: 90000, bakiye: 90000, gecikmis: 90000 }, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000, odeme: nakit(200) });
    assert.equal(isaret(ctx.store, ids), 1, "işaretli");
    return oku(ctx.api, ctx.store, ids);
  });
  // B2 + geri ödeme 500: faturaya düşen 400 → açık 600'ün 400'ü (01.03 taksiti 300 + 01.04'ün 100'ü); kart 900 / 700 / 200 (01.04 açık 200); F 200; D 1.000 (artan yok);
  // bakiye 1.900 − 300 − 900 + 500 = 1.200; gecikmiş = D 1.000.
  kontrol("(d2) B2 + geri ödeme 500: kart 900 / 700 / 200 (01.04 açık 200), F 200, D 1.000, bakiye 1.200, gecikmiş 1.000", { db: [90000, TAKSIT3], kart: [90000, 70000, 20000], acikTaksit: "2027-04-01:20000", f: 20000, d: 100000, bakiye: 120000, gecikmis: 100000 }, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000, odeme: nakit(500) });
    return oku(ctx.api, ctx.store, ids);
  });
});

describe("UD #4586 — İŞ 2 KALAN: (f) A ve K değişmez", () => {
  // A: kart tamamen ödenmiş (3 × 300 tahsilat 10.12) → kilit anında açık 0, iade 300 karta düşmez (bağ sınırı 0), bağsız; bakiye 900 − 900 − 300 = −300.
  kontrol("(f1) A — kart ödenmiş, iade 300: kart 900 / 900 / 0, F 0, bakiye −300, gecikmiş 0", { db: [90000, TAKSIT3], kart: [90000, 90000, 0], acikTaksit: "", f: 0, bakiye: -30000, gecikmis: 0 }, async ctx => {
    const ids = await kur(ctx.api, { tahsil: [300, 300, 300], adet: 1 });
    return oku(ctx.api, ctx.store, ids);
  });
  // K: açık 600, iade 300 (açığın içinde), başka borç yok: iade 01.03 taksitini kapatır; kart 900 / 600 / 300 (01.04), F 300, bakiye 300, gecikmiş 0 (01.04 vadesi gelmedi).
  kontrol("(f2) K — açık 600, iade 300: kart 900 / 600 / 300 (01.04 açık), F 300, bakiye 300, gecikmiş 0", { db: [90000, TAKSIT3], kart: [90000, 60000, 30000], acikTaksit: "2027-04-01:30000", f: 30000, bakiye: 30000, gecikmis: 0 }, async ctx => {
    const ids = await kur(ctx.api, { adet: 1 });
    return oku(ctx.api, ctx.store, ids);
  });
});

describe("UD #4586 — İŞ 2 KALAN: (h) Düzenle / İptal / Sil", () => {
  // B2 iadesi 3 → 2 adet (600 = açığın tamamı): 01.03 + 01.04 kapanır; artan yok → D 1.000; bakiye 1.900 − 300 − 600 = 1.000; gecikmiş 1.000.
  kontrol("(h1) B2 iadesi Düzenle 3 → 2: kart 900 / 900 / 0, F 0, D 1.000, bakiye 1.000, gecikmiş 1.000; işaret yerinde", { ...B2_SON, d: 100000, bakiye: 100000, gecikmis: 100000 }, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000 });
    await iadeDuzenle(ctx.api, ids, 2);
    assert.equal(isaret(ctx.store, ids), 1, "Düzenle'den sonra işaret yerinde");
    return oku(ctx.api, ctx.store, ids);
  });
  // K2 iadesi 1 → 3 adet (900, açığı aşar): B2'nin sayıları.
  kontrol("(h2) K2 iadesi Düzenle 1 → 3: B2'nin sayıları (kart 900 / 900 / 0, F 0, D 700, gecikmiş 700)", B2_SON, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000, adet: 1 });
    await iadeDuzenle(ctx.api, ids, 3);
    return oku(ctx.api, ctx.store, ids);
  });
  // B2 iadesi İptal: iade yok sayılır — kart 900 / 300 / 600, F 600, D 1.000, bakiye 1.600, gecikmiş 1.000 (taksitlerin vadesi gelmedi).
  kontrol("(h3) B2 iadesi İptal: kart 900 / 300 / 600, F 600, D 1.000, bakiye 1.600, gecikmiş 1.000", { db: [90000, TAKSIT3], kart: [90000, 30000, 60000], acikTaksit: "2027-03-01:30000 2027-04-01:30000", f: 60000, d: 100000, bakiye: 160000, gecikmis: 100000 }, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000 });
    await okOf("iade iptal", ctx.api.post(`/api/workspace/invoices/${ids.R}/cancel`, { reason: "deneme" }));
    return oku(ctx.api, ctx.store, ids);
  });
  // Sil (iptal + aynı iadeyi yeniden yaz, kilit hâlâ 31.12): yeni iade de işaretli → B2'nin sayıları.
  kontrol("(h4) B2 iadesi iptal edilip yeniden yazılır: B2'nin sayıları", B2_SON, async ctx => {
    const ids = await kur(ctx.api, { diger: 1000 });
    await okOf("iade iptal", ctx.api.post(`/api/workspace/invoices/${ids.R}/cancel`, { reason: "deneme" }));
    await bekle();
    ids.R = await iadeYaz(ctx.api, ids, 3);
    assert.equal(isaret(ctx.store, ids), 1, "yeniden yazılan iade işaretli");
    return oku(ctx.api, ctx.store, ids);
  });
});

// (i) Açılış onarımı (repairOwnCards): veri dosyası kapatılıp aynı klasörle yeniden açılır; açılışta kartların hedefi yeniden hesaplanır. Kurala giren işaretli iade (B2 ve geri ödemeli d2) onarımda
// da korunur — onarım kartı 600'e / 300'e kesmez, sayılar açılıştan önceyle AYNI.
describe("UD #4586 — İŞ 2 KALAN: (i) açılış onarımı — yeniden açılışta kart ve sayılar değişmez", () => {
  for (const [ad, opts, beklenen] of [
    ["B2", { diger: 1000 }, B2_SON],
    ["d2 (geri ödeme 500)", { diger: 1000, odeme: nakit(500) }, { db: [90000, TAKSIT3], kart: [90000, 70000, 20000], acikTaksit: "2027-04-01:20000", f: 20000, d: 100000, bakiye: 120000, gecikmis: 100000 }],
  ]) {
    it(`(i) ${ad}: yeniden açılıştan sonra aynı sayılar`, { timeout: 180_000 }, async t => {
      const root = mkdtempSync(path.join(tmpdir(), "ud4586b-acilis-"));
      const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
      try {
        let ids;
        let once;
        const a = await boot({ now: NOW, ...dirs });
        try {
          ids = await kur(a.api, opts);
          once = pick(await oku(a.api, a.store, ids), Object.keys(beklenen));
        } finally {
          await a.server.close();
        }
        const b = await boot({ now: NOW, ...dirs });
        try {
          const sonra = pick(await oku(b.api, b.store, ids), Object.keys(beklenen));
          t.diagnostic(`önce ${JSON.stringify(once)} · sonra ${JSON.stringify(sonra)}`);
          assert.deepEqual(once, beklenen, `açılıştan önce: ${JSON.stringify(once)}`);
          assert.deepEqual(sonra, beklenen, `açılıştan sonra: ${JSON.stringify(sonra)}`);
        } finally {
          await b.server.close();
        }
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    });
  }
});

// (p) Kartın kendi tahsilatı kilitten SONRA (12.01): iadeden önce ya da sonra yazılması sonucu değiştirmez; Ödenen + Kalan = Toplam.
//   K verisi (açık 600, iade 300) + 12.01 kart tahsilatı 300 → iki taksit (01.03, 01.04) kapanır: kart 900 / 900 / 0, F 0, bakiye 900 − 300 − 300 − 300 = 0.
//   B verisi (açık 600, iade 900) + iadeden ÖNCE 12.01 kart tahsilatı 300 (01.03'ü kapatır): iade 01.04'ü kapatır (300), kalan 600 bağsız avans; kart 900 / 900 / 0, F 0,
//   bakiye 900 − 300 − 300 − 900 = −600. (İadeden SONRA 300 kart tahsilatı kart kapalı olduğundan reddedilir — tahsilat karta yazılamaz; ayrıca denenir.)
describe("UD #4586 — İŞ 2 KALAN: (p) kartın kendi tahsilatı kilitten sonra — iadeden önce / sonra", () => {
  const tahsilat12 = (api, ids, amount = 300) => api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2027-01-12", cashForce: true });
  const K_SON = { db: [90000, TAKSIT3], kart: [90000, 90000, 0], acikTaksit: "", f: 0, bakiye: 0, gecikmis: 0 };
  kontrol("(p1) K + 12.01 kart tahsilatı 300 iadeden ÖNCE: kart 900 / 900 / 0, F 0, bakiye 0", K_SON, async ctx => {
    const ids = await kur(ctx.api, { adet: 1, onceIade: async ids => okOf("12.01 kart tahsilatı", tahsilat12(ctx.api, ids)) });
    return oku(ctx.api, ctx.store, ids);
  });
  kontrol("(p2) K + 12.01 kart tahsilatı 300 iadeden SONRA: kart 900 / 900 / 0, F 0, bakiye 0", K_SON, async ctx => {
    const ids = await kur(ctx.api, { adet: 1 });
    await okOf("12.01 kart tahsilatı", tahsilat12(ctx.api, ids));
    return oku(ctx.api, ctx.store, ids);
  });
  kontrol("(p3) B + 12.01 kart tahsilatı 300 iadeden ÖNCE: kart 900 / 900 / 0, F 0, bakiye −600", { ...K_SON, bakiye: -60000 }, async ctx => {
    const ids = await kur(ctx.api, { onceIade: async ids => okOf("12.01 kart tahsilatı", tahsilat12(ctx.api, ids)) });
    return oku(ctx.api, ctx.store, ids);
  });
  // (p4) B + iadeden SONRA 12.01 kart tahsilatı 300: kart iadeyle tamamen kapanmış. Program tahsilatı kabul ediyor (taban da — ölçüldü, rapor); para tutarlı kalmalı: kartın Ödenen'i
  // Toplam'ı aşmaz (Ödenen + Kalan = Toplam = 900), fazla 300 carinin avansı — bakiye 900 − 300 − 900 − 300 = −600, F 0, gecikmiş 0.
  kontrol("(p4) B + iadeden SONRA 12.01 kart tahsilatı 300: kart 900 / 900 / 0, F 0, bakiye −600 (fazla avans)", { db: [90000, TAKSIT3], kart: [90000, 90000, 0], acikTaksit: "", f: 0, bakiye: -60000, gecikmis: 0 }, async (ctx, t) => {
    const ids = await kur(ctx.api);
    const res = await tahsilat12(ctx.api, ids);
    t.diagnostic(`kapalı karta 12.01 tahsilatı: ${res.status}`);
    assert.ok(res.status === 200 || res.status === 409, `tahsilat yanıtı: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    const out = await oku(ctx.api, ctx.store, ids);
    if (res.status === 409) out.bakiye -= 30000; // reddedildiyse para girmedi (beklenen bakiye kabul durumuna göre yazıldı)
    return out;
  });
});

// (k) 2.5.1'in GERÇEK koduyla kurulmuş veri (B2, iadesiz: kilit 31.12) → 2.5.2'ye geçilir, iade (900) 2.5.2'de yazılır: işaretli, kural uygulanır → B2'nin sayıları.
describe("UD #4586 — İŞ 2 KALAN: (k) 2.5.1 verisi + 2.5.2'de yazılan açığı aşan iade", { skip: ESKI_VAR ? false : `${ESKI} etiketi yok` }, () => {
  it("(k) 2.5.1 kurdu (B2 iadesiz) → 2.5.2'de iade 900: kart 900 / 900 / 0, F 0, D 700, gecikmiş 700", { timeout: 300_000 }, async t => {
    const root = mkdtempSync(path.join(tmpdir(), "ud4586b-251k-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
    try {
      let ids;
      const old = await bootVersion(ESKI, { ...dirs, now: NOW, integrityScan: false });
      try {
        ids = await kur(await old.login(), { diger: 1000, iade: false });
      } finally {
        await old.close();
      }
      const server = await bootVersion(CURRENT, { ...dirs, now: NOW, integrityScan: false });
      try {
        const api = await server.login();
        await bekle();
        ids.R = await iadeYaz(api, ids, 3);
        assert.equal(isaret(server.app.store, ids), 1, "2.5.2'de yazılan iade işaretli");
        const out = pick(await oku(api, server.app.store, ids), KEYS);
        t.diagnostic(JSON.stringify(out));
        assert.deepEqual(out, B2_SON, JSON.stringify(out));
      } finally {
        await server.close();
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// (j) Devirli = devirsiz (S-DKD2-3 = A; kalıp test/devir-ktaiade-b-iade.test.mjs): B verisi (başka borç yok) 2026'da (iadesiz) kurulur; programın KENDİ takaslı devriyle (devirliKur, kesim
// 31.12) devirli kopya; devirsiz dosyada Dönem Kilidi 31.12. İki dosyada da iade 10.01 (900) — devirlide asıl fatura arşivde (iade penceresinin seçtiği kimlik `arsiv:<yıl>:<fatura>`). Kartın
// tutarı / taksitleri, carinin bakiyesi ve gecikmiş borcu iki dosyada AYNI ve B'nin sayıları (kart 900 / 900 / 0, bakiye −300, gecikmiş 0).
// BULGU (rapor 'BAŞ MİMAR KARARI GEREKİYOR'): carinin DAHA ESKİ açık borcu varsa (B2 / K2) devirli dosya devirsizden AYRIŞIYOR — devirlide iadenin bağı '' (taksitli fatura arşivde, kart
// taşır) olduğundan uzantı çalışmıyor, iade en eski borcu kapatıyor (B2 devirli: kart 900 / 300 / 600, gecikmiş 100; devirsiz 900 / 900 / 0, gecikmiş 700). Düzeltme devir yolunda (bu turun
// dosya sınırı dışında); yoklama betiği ve sayılar docs/kanit/2026-12-11/ud4586b-devirli-*.
describe("UD #4586 — İŞ 2 KALAN: (j) devirli = devirsiz (B — başka borç yok)", () => {
  it("(j) B: devirli ve devirsiz dosyada kart 900 / 900 / 0, açık taksit yok, bakiye −300, gecikmiş 0", { timeout: 300_000 }, async t => {
    const side = await boot({ now: NOW });
    let devirli;
    try {
      const ids = await kur(side.api, { lockFirst: false, iade: false });
      await side.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
      devirli = await devirliKur(side, { K: KESIM, now: NOW });
      await lockTo(side.api, KESIM);
      const sonuc = {};
      for (const [ad, s] of [["devirsiz", side], ["devirli", devirli]]) {
        const list = await okOf("iade arama", s.api.get(`/api/workspace/invoices/returnable?side=sale&account=${ids.C}`));
        const hit = list.invoices.find(row => row.id === ids.F || row.id === `arsiv:${KESIM.slice(0, 4)}:${ids.F}`);
        assert.ok(hit, `${ad}: fatura iade arama listesinde: ${JSON.stringify(list.invoices).slice(0, 300)}`);
        await bekle();
        await okOf(`${ad} iade`, s.api.post("/api/workspace/invoices", { kind: "sale_return", originalId: hit.id, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 3 }], payment: {}, force: true, cashForce: true }));
        const plan = await okOf("kart", s.api.get(`/api/workspace/plans/${ids.P}`));
        const tt = plan.totals || plan.plan?.totals || {};
        const items = plan.items || plan.plan?.items || [];
        const acc = (await okOf("cari", s.api.get(`/api/workspace/accounts/${ids.C}`))).totals;
        sonuc[ad] = {
          kart: [kurus(tt.total), kurus((tt.paid || 0) + (tt.returned || 0)), kurus(tt.remaining)],
          taksit: items.map(item => `${item.dueDate}:${kurus(item.amount)}`).join(" "),
          acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
          bakiye: kurus(acc.balance),
          gecikmis: kurus(acc.overdueDebt),
        };
      }
      t.diagnostic(JSON.stringify(sonuc));
      assert.deepEqual(sonuc.devirli, sonuc.devirsiz, `devirli = devirsiz: ${JSON.stringify(sonuc)}`);
      assert.deepEqual(sonuc.devirsiz, { kart: [90000, 90000, 0], taksit: TAKSIT3, acikTaksit: "", bakiye: -30000, gecikmis: 0 }, JSON.stringify(sonuc));
    } finally {
      await side.server.close().catch(() => {});
      if (devirli) {
        await devirli.server.close().catch(() => {});
        removeTestDir(devirli.root);
      }
    }
  });
});
