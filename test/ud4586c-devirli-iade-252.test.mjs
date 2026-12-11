// 2.5.2 UD #4586 düzeltme turu — DEVAM 2 (ud4586c): DEVİRLİ dosyada geçen yılın (arşive ayrılmış) taksitli faturasına devirden sonra yazılan satış iadesi. BM-UD4586-DVR-1 = A (BAŞ MİMAR
// KARARI 11.12.2026 10:25 UTC): kuralına giren (işaretli, asıl fatura ≤ güncel kilit) iade, faturanın yeni yıla taşınan KENDİ kartının açık taksitlerini devirsizdeki AYNI kuralla kapatır;
// beklenen sayılar devirli = devirsiz (devir ilkesi; S-D4A11-3 = A emsali) — YENİ PARA KURALI DEĞİL (S-UD4586-1 = A "devirli her dosyada açılabilir"; S-KS35-2 = A; S-KLDK-2 = A).
// Kararlar (AYNEN, görev metni ud4586c / ud4586b):
//   S-UD4586-1 = A (KULLANICI 11.12.2026 ~06:50 UTC, AYNEN: "önerin uygun ama cl koşularını biraz daha bekleyelim ..."): B2 kart 900 / 900 / 0, eski borç 700, gecikmiş 700.
//   S-KS35-2 = A (KULLANICI 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA"): "kart 900, taksit 1 ve 2 ödenmiş, taksit 3 300 açık (vade 01.04)".
//   BM-UD4586-AJ-1 = A: K2 kart 900 / 600 / 300 (01.04 açık), bakiye 1.300, gecikmiş 1.000; Alacak Yaşlandırma Vadesi Gelmemiş 300 · 61–90 Gün 1.000 · Toplam 1.300.
//   DEĞİŞMEYENLER: S-K4B3-2 = B (kilitsizken yazılmış iade — işaret false — uzantıya girmez); beklenen sayısı önceki ajanın son kodunun (b506d2bd0) GERÇEK çıktısı (görev metni: "b506d2bd0 ile
//   aynı sayılar") — devirli dosyada iade devirden ÖNCE ve kilitsizken yazılmıştır (devirli dosyada devir tabanı kilidi K hep dolu: devirden SONRA kilitsiz iade yazılamaz).
// Veri (önceki ajanın yoklaması docs/kanit/2026-12-11/ud4586b-devirli-yoklama.mjs.txt): cari 01.10.2026; D 01.11.2026 açık hesap (eski borç); F 01.12.2026 900 = kendi kartı 3 × 300 (01.02 /
// 01.03 / 01.04.2027); 10.12 kart tahsilatı 300 (nakit); Aralık KDV mahsubu; programın takaslı devri (K 31.12.2026); devirsiz eşte Dönem Kilidi K; 10.01.2027 F'ye iade. Bugün 15.01.2027 (sahte,
// sabit — ders 13 / 22). Her testte devirli ve devirsiz AYNI veriyle (devirli dosya devirsizin kopyasından programın kendi devriyle kurulur — devirliKur).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (raporda tablo)
//   (a) B2: arşiv başvurusunu çözmeyen (b506d2bd0) → devirli kart 900 / 300 / 600 (01.03 + 01.04 açık), gecikmiş 100; işareti yazmayan (n3 eşi) → aynı; uzantıyı başka karta götüren (n4) → kart açık;
//       uzantı sınırında ölçüm geçişinin kart havuzu payını düşen (ilk düzeltme denemesi) → 01.03 açık, gecikmiş 400 — hepsi kırmızı.
//   (b) K2: çözmeyen → gecikmiş 700, 01.03 + 01.04 açık; havuz payını düşen → 01.03 açık (01.04 kapalı); en yeniden kapatan → 01.03 açık — kırmızı (doğrusu 01.04 açık).
//   (c) B: çözmeyen kodda da aynı (gerileme koruması); başka karta / kapsayan karta uzanan → kart açık kalır.
//   (d) değişmeyen: işaret koşulunu yok sayan (uzantı işaretsiz / false iadeye) → küçülmüş kartın açık taksiti kapanır, gecikmiş / açık taksit b506d2bd0'dan farklı.
// Lisans servisi yok (ders 30). Sayılar API yanıtından ve veri tabanından (ders 3, 12).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { K as KESIM } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const CARI = "Devirli İade Kartı";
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
  await okOf(`kilit ${day}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
};

// Devirsiz veriyi kurar (≤K). diger: eski borç D (01.11) tutarı; tahsil: [[gün, tutar]] kartın kendi tahsilatları.
async function kur(api, { diger = 0, tahsil = [["2026-12-10", 300]] } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: CARI, type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await okOf("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-11-01", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: diger, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }))).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  for (const [date, amount] of tahsil) await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true }));
  return ids;
}
// İade (10.01.2027). Devirli dosyada asıl fatura arşivde: kimliği iade aramasından (`arsiv:<yıl>:<fatura>`) — programın kendi yolu.
async function iadeYaz(side, ids, adet, { devirli }) {
  let originalId = ids.F;
  if (devirli) {
    const list = await okOf("iade arama", side.api.get(`/api/workspace/invoices/returnable?side=sale&account=${ids.C}`));
    const hit = (list.invoices || []).find(row => row.id === `arsiv:${KESIM.slice(0, 4)}:${ids.F}`);
    assert.ok(hit, `arşivdeki fatura iade aramasında: ${JSON.stringify(list).slice(0, 400)}`);
    originalId = hit.id;
  }
  const res = await okOf("iade", side.api.post("/api/workspace/invoices", { kind: "sale_return", originalId, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: adet }], payment: {}, force: true, cashForce: true }));
  return res.id;
}
async function yaslandirma(api) {
  const rep = await okOf("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const row = (rep.rows || []).find(r => String(r[0]).includes(CARI));
  const tl = v => (typeof v === "number" ? kurus(v) : /TL$/.test(String(v)) ? kurus(String(v).replace(/[^\d,-]/g, "").replace(",", ".")) : v);
  const cols = (rep.columns || rep.headers || []).map(c => String(c?.label ?? c?.title ?? c));
  return { cols, row: row ? row.map(tl) : null };
}
// Okuma: taksit kartı (API) + cari kartı + veri tabanı (iadenin bağı ve işareti).
async function oku(side, ids, R) {
  const plan = await okOf("kart", side.api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const acc = (await okOf("cari", side.api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  const row = side.store.get("SELECT original_id AS o, json_extract(payment_json, '$.lockAwareReturn') AS m FROM invoices WHERE id = ?", R);
  return {
    kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
    bag: row?.o ?? null,
    isaret: row?.m ?? null,
  };
}
const SAYI = ["kart", "acikTaksit", "bakiye", "gecikmis"];
const pick = (out, keys = SAYI) => Object.fromEntries(keys.map(key => [key, out[key]]));

// Bir hücre: devirsiz sunucu + programın devriyle devirli kopyası. once: iade devirden ÖNCE ve kilitsizken devirsiz dosyaya yazılır (devirli kopyaya devirle taşınır); yoksa iade devirden SONRA
// iki dosyaya da yazılır (devirsizde Dönem Kilidi K'den sonra).
const cell = (name, opts, check) => it(name, { timeout: 300_000 }, async t => {
  const side = await boot({ now: NOW });
  let dv = null;
  try {
    const ids = await kur(side.api, opts);
    // Aralık KDV mahsubu (devrin ön denetimi): bu veride KDV yok → program "mahsup edilecek tutar yok" der (409 vat-offset-blocked); başka yanıt hatadır (ders 3).
    const mahsup = await side.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
    assert.ok(mahsup.status === 200 || (mahsup.status === 409 && mahsup.data?.code === "vat-offset-blocked"), `Aralık KDV mahsubu: ${mahsup.status} ${JSON.stringify(mahsup.data).slice(0, 300)}`);
    let Rs = null;
    let Rd = null;
    if (opts.once) Rs = await iadeYaz(side, ids, opts.adet, { devirli: false });
    dv = await devirliKur(side, { K: KESIM, now: NOW });
    await bekle();
    await lockTo(side.api, KESIM);
    if (opts.once) Rd = Rs;
    else {
      Rs = await iadeYaz(side, ids, opts.adet, { devirli: false });
      Rd = await iadeYaz(dv, ids, opts.adet, { devirli: true });
    }
    const out = { devirsiz: await oku(side, ids, Rs), devirli: await oku(dv, ids, Rd) };
    if (opts.yas) out.yas = { devirsiz: await yaslandirma(side.api), devirli: await yaslandirma(dv.api) };
    t.diagnostic(JSON.stringify(out));
    await check(out, t);
  } finally {
    await side.server.close().catch(() => {});
    if (dv) {
      await dv.server.close().catch(() => {});
      removeTestDir(dv.root);
    }
  }
});

describe("UD #4586 (BM-UD4586-DVR-1 = A) — ÇEKİRDEK: devirli dosyada arşivdeki taksitli faturaya iade, devirli = devirsiz", () => {
  cell("(a) B2 — iade 900, eski borç 1.000: kart 900 / 900 / 0, açık taksit yok, bakiye 700, gecikmiş 700 (devirli = devirsiz)", { diger: 1000, adet: 3 }, out => {
    const beklenen = { kart: [90000, 90000, 0], acikTaksit: "", bakiye: 70000, gecikmis: 70000 };
    assert.deepEqual(pick(out.devirsiz), beklenen, `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(pick(out.devirli), beklenen, `devirli: ${JSON.stringify(out)}`);
    // Bağ devrin biçiminde ('' + arşiv başvurusu); işaret yazıldı (devir tabanı kilidi varken).
    assert.equal(out.devirli.bag, "", `devirli iadenin bağı devrin biçiminde: ${JSON.stringify(out)}`);
    assert.equal(out.devirli.isaret, 1, `devirli iade işaretli: ${JSON.stringify(out)}`);
    assert.equal(out.devirsiz.isaret, 1, `devirsiz iade işaretli: ${JSON.stringify(out)}`);
  });
  cell("(b) K2 — iade 300, eski borç 1.000: kart 900 / 600 / 300 (01.04 açık), bakiye 1.300, gecikmiş 1.000; Alacak Yaşlandırma VG 300 · 61–90 Gün 1.000 · Toplam 1.300 (devirli = devirsiz)", { diger: 1000, adet: 1, yas: true }, out => {
    const beklenen = { kart: [90000, 60000, 30000], acikTaksit: "2027-04-01:30000", bakiye: 130000, gecikmis: 100000 };
    assert.deepEqual(pick(out.devirsiz), beklenen, `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(pick(out.devirli), beklenen, `devirli: ${JSON.stringify(out)}`);
    for (const ad of ["devirsiz", "devirli"]) {
      const { cols, row } = out.yas[ad];
      assert.ok(row, `${ad} Alacak Yaşlandırma'da cari satırı: ${JSON.stringify(out.yas[ad])}`);
      const notDue = cols.findIndex(c => /Vadesi Gelmemi|Gelmemiş|Vadesi Gelmeyen/i.test(c));
      const d61 = cols.findIndex(c => /61\D+90/.test(c));
      assert.ok(notDue > 0 && d61 > 0, `${ad} dilim sütunları: ${JSON.stringify(cols)}`);
      assert.equal(row[notDue], 30000, `${ad} Vadesi Gelmemiş: ${JSON.stringify(out.yas[ad])}`);
      assert.equal(row[d61], 100000, `${ad} 61–90 Gün: ${JSON.stringify(out.yas[ad])}`);
      assert.equal(row.at(-1), 130000, `${ad} Toplam: ${JSON.stringify(out.yas[ad])}`);
    }
    assert.deepEqual(out.yas.devirli.row.slice(1), out.yas.devirsiz.row.slice(1), "Alacak Yaşlandırma devirli = devirsiz");
  });
  cell("(c) B — iade 900, başka borç yok: kart 900 / 900 / 0, bakiye −300, gecikmiş 0 (devirli = devirsiz)", { adet: 3 }, out => {
    const beklenen = { kart: [90000, 90000, 0], acikTaksit: "", bakiye: -30000, gecikmis: 0 };
    assert.deepEqual(pick(out.devirsiz), beklenen, `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(pick(out.devirli), beklenen, `devirli: ${JSON.stringify(out)}`);
  });
  // DEĞİŞMEYEN (S-K4B3-2 = B): iade devirden ÖNCE ve kilit YOKKEN yazıldı (işaret false; devirle '' + arşiv başvurusuna çevrildi) → uzantı YOK; sayılar b506d2bd0'ın (önceki ajanın son kodu)
  // GERÇEK çıktısı (görev metni "b506d2bd0 ile aynı sayılar"; ölçüm docs/kanit/2026-12-11/ud4586c-cekirdek-eski-UTC.log): K2 verisi (iade 300 açığın içinde) — işaret koşulunu yok sayan kod
  // küçülmüş kartın açık taksitini kapatır.
  cell("(d) değişmeyen — devirden önce ve kilitsizken yazılmış iade (işaret false): uzantı uygulanmaz, sayılar b506d2bd0 ile aynı", { diger: 1000, adet: 1, once: true }, out => {
    assert.equal(out.devirli.isaret, 0, `iade kilitsizken yazıldı (işaret false): ${JSON.stringify(out)}`);
    assert.match(out.devirli.bag, /^devir-2026-kalem-inv:/, `devirle bağ açık kalemin devir anahtarına çevrildi: ${JSON.stringify(out)}`);
    assert.deepEqual(pick(out.devirsiz), D_DEVIRSIZ, `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(pick(out.devirli), D_DEVIRLI, `devirli: ${JSON.stringify(out)}`);
  });
});
// (d)'nin beklenen sayıları (b506d2bd0'ın GERÇEK çıktısı — yukarıdaki not).
const D_DEVIRSIZ = { kart: [60000, 30000, 30000], acikTaksit: "2027-04-01:30000", bakiye: 130000, gecikmis: 100000 };
const D_DEVIRLI = { kart: [60000, 30000, 30000], acikTaksit: "2027-04-01:30000", bakiye: 130000, gecikmis: 100000 };
