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
import { restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001 } from "./fixtures/d4c3-ortak.mjs";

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
async function kur(api, { diger = 0, tahsil = [["2026-12-10", 300]], ikinci = false } = {}) {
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
  if (ikinci) {
    // (h) aynı carinin İKİNCİ taksitli faturası F2 (02.12.2026, 3 × 300, aynı vadeler) + kendi kartının 10.12 tahsilatı 300 — iade yalnız F'nin kartına uzanmalı.
    const f2 = await okOf("ikinci taksitli fatura", api.post("/api/workspace/invoices", {
      kind: "sale", accountId: ids.C, issueDate: "2026-12-02", lines: [{ name: "İkinci Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
      payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
    }));
    ids.F2 = f2.id;
    ids.P2 = f2.planId || f2.plan?.id;
    assert.ok(ids.P2, "ikinci faturanın kendi kartı açıldı");
    await okOf("ikinci kart tahsilatı", api.post(`/api/workspace/plans/${ids.P2}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  }
  return ids;
}
// İade (10.01.2027). Devirli dosyada asıl fatura arşivde: kimliği iade aramasından (`arsiv:<yıl>:<fatura>`) — programın kendi yolu.
async function iadeYaz(side, ids, adet, { devirli, odeme = {} }) {
  let originalId = ids.F;
  if (devirli) {
    const list = await okOf("iade arama", side.api.get(`/api/workspace/invoices/returnable?side=sale&account=${ids.C}`));
    const hit = (list.invoices || []).find(row => row.id === `arsiv:${KESIM.slice(0, 4)}:${ids.F}`);
    assert.ok(hit, `arşivdeki fatura iade aramasında: ${JSON.stringify(list).slice(0, 400)}`);
    originalId = hit.id;
  }
  const res = await okOf("iade", side.api.post("/api/workspace/invoices", { kind: "sale_return", originalId, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: adet }], payment: odeme, force: true, cashForce: true }));
  return res.id;
}
async function yaslandirma(api) {
  const rep = await okOf("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const row = (rep.rows || []).find(r => String(r[0]).includes(CARI));
  const tl = v => (typeof v === "number" ? kurus(v) : /TL$/.test(String(v)) ? kurus(String(v).replace(/[^\d,-]/g, "").replace(",", ".")) : v);
  const cols = (rep.columns || rep.headers || []).map(c => String(c?.label ?? c?.title ?? c));
  return { cols, row: row ? row.map(tl) : null };
}
// Açık Faturalar ve Yaşlandırma — carinin satırları (görev metni: devirli gösterim YALNIZ raporlanır, iddia edilmez; t.diagnostic'e yazılır).
async function acikFaturalar(api) {
  const rep = await okOf("Açık Faturalar", api.get("/api/workspace/report-center/acik-faturalar"));
  const cols = (rep.columns || rep.headers || []).map(c => String(c?.label ?? c?.title ?? c));
  return { cols, rows: (rep.rows || []).filter(r => r.some(v => String(v).includes(CARI))) };
}
// Okuma: taksit kartı (API) + cari kartı + veri tabanı (iadenin bağı ve işareti).
async function oku(side, ids, R) {
  const plan = await okOf("kart", side.api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const acc = (await okOf("cari", side.api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  const row = side.store.get("SELECT original_id AS o, json_extract(payment_json, '$.lockAwareReturn') AS m FROM invoices WHERE id = ?", R);
  const ikinci = {};
  if (ids.P2) {
    const plan2 = await okOf("ikinci kart", side.api.get(`/api/workspace/plans/${ids.P2}`));
    const t2 = plan2.totals || plan2.plan?.totals || {};
    ikinci.kart2 = [kurus(t2.total), kurus((t2.paid || 0) + (t2.returned || 0)), kurus(t2.remaining)]; // G1 madde 4 (S-K4B3-1 = C): iadenin kapattığı kısım Tahsil Edilen'den İade ile Kapanan'a geçti — kapanan = Tahsil Edilen + İade ile Kapanan (sayılar AYNEN; ayrım test/g1-iade-kapanan-253)
    ikinci.acikTaksit2 = (plan2.items || plan2.plan?.items || []).filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" ");
  }
  return {
    ...ikinci,
    kart: [kurus(totals.total), kurus((totals.paid || 0) + (totals.returned || 0)), kurus(totals.remaining)],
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
    if (opts.once) Rs = await iadeYaz(side, ids, opts.adet, { devirli: false, odeme: opts.odeme });
    dv = await devirliKur(side, { K: KESIM, now: NOW });
    await bekle();
    await lockTo(side.api, KESIM);
    if (opts.onceIade) {
      await opts.onceIade(side, ids);
      await opts.onceIade(dv, ids);
    }
    if (opts.once) Rd = Rs;
    else {
      Rs = await iadeYaz(side, ids, opts.adet, { devirli: false, odeme: opts.odeme });
      Rd = await iadeYaz(dv, ids, opts.adet, { devirli: true, odeme: opts.odeme });
    }
    if (opts.sonra) {
      // Sonraki adım (Düzenle / İptal / Devri Yenile) iki dosyada; adım yeni iade kimliği ya da yeniden açılmış devirli sunucu döndürebilir.
      const next = (await opts.sonra({ side, dv, ids, Rs, Rd, t })) || {};
      if (next.dv) dv = next.dv;
      Rs = next.Rs || Rs;
      Rd = next.Rd || Rd;
    }
    const out = { devirsiz: await oku(side, ids, Rs), devirli: await oku(dv, ids, Rd) };
    if (opts.yas) out.yas = { devirsiz: await yaslandirma(side.api), devirli: await yaslandirma(dv.api) };
    if (opts.acik) t.diagnostic(`Açık Faturalar: ${JSON.stringify({ devirsiz: await acikFaturalar(side.api), devirli: await acikFaturalar(dv.api) })}`);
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
  cell("(a) B2 — iade 900, eski borç 1.000: kart 900 / 900 / 0, açık taksit yok, bakiye 700, gecikmiş 700 (devirli = devirsiz)", { diger: 1000, adet: 3, acik: true }, out => {
    const beklenen = { kart: [90000, 90000, 0], acikTaksit: "", bakiye: 70000, gecikmis: 70000 };
    assert.deepEqual(pick(out.devirsiz), beklenen, `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(pick(out.devirli), beklenen, `devirli: ${JSON.stringify(out)}`);
    // Bağ devrin biçiminde ('' + arşiv başvurusu); işaret yazıldı (devir tabanı kilidi varken).
    assert.equal(out.devirli.bag, "", `devirli iadenin bağı devrin biçiminde: ${JSON.stringify(out)}`);
    assert.equal(out.devirli.isaret, 1, `devirli iade işaretli: ${JSON.stringify(out)}`);
    assert.equal(out.devirsiz.isaret, 1, `devirsiz iade işaretli: ${JSON.stringify(out)}`);
  });
  cell("(b) K2 — iade 300, eski borç 1.000: kart 900 / 600 / 300 (01.04 açık), bakiye 1.300, gecikmiş 1.000; Alacak Yaşlandırma VG 300 · 61–90 Gün 1.000 · Toplam 1.300 (devirli = devirsiz)", { diger: 1000, adet: 1, yas: true, acik: true }, out => {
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

// ---------- KALAN (görev metni ud4586c İş 2): (e) geri ödemeli nakit iade, (f) Düzenle ve İptal / Sil, (g) Devri Yenile'den sonra, (h) aynı carinin iki arşiv faturası, (x) kilitten sonra kart
// tahsilatı. Her hücrede devirli = devirsiz; devirsiz sayılar önceki ajanın kullanıcı / baş mimar onaylı hesabıyla (test/ud4586b-iade-kart-252 (d1)(d2)(h1)–(h4) — aynı kurgu: D 01.11, F 01.12 3 × 300,
// 10.12 kart tahsilatı 300, kilit 31.12, iade 10.01.2027) ya da aşağıdaki elle hesapla.
const B2_SON = { kart: [90000, 90000, 0], acikTaksit: "", bakiye: 70000, gecikmis: 70000 };
const nakit = amount => ({ cash: [{ amount, method: "cash" }], cheques: [], endorse: [], rest: "none" });
const ARSIV = ids => `arsiv:${KESIM.slice(0, 4)}:${ids.F}`;
const ikiDosya = (beklenen, extra = []) => out => {
  const keys = [...Object.keys(beklenen), ...extra];
  assert.deepEqual(pick(out.devirsiz, Object.keys(beklenen)), beklenen, `devirsiz: ${JSON.stringify(out)}`);
  assert.deepEqual(pick(out.devirli, keys), pick(out.devirsiz, keys), `devirli = devirsiz: ${JSON.stringify(out)}`);
};
async function iadeDuzenle(side, ids, R, qty, { devirli }) {
  const ret = await okOf("iade", side.api.get(`/api/workspace/invoices/${R}`));
  await okOf(`iade düzenle (${qty} adet)`, side.api.post(`/api/workspace/invoices/${R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: devirli ? ARSIV(ids) : ids.F, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty }], payment: {}, force: true, cashForce: true }));
}
const iptal = (side, R) => okOf("iade iptal", side.api.post(`/api/workspace/invoices/${R}/cancel`, { reason: "deneme" }));

describe("UD #4586 C — KALAN: (e) geri ödemeli nakit iade — geri ödenen kısım karta düşmez (devirli = devirsiz)", () => {
  // ud4586b (d1): B2 + 200 nakit geri ödeme → faturaya düşen 700: açık 600 kapanır, artan 100 eski borca; bakiye 900, gecikmiş 900.
  cell("(e1) B2 + geri ödeme 200: kart 900 / 900 / 0, bakiye 900, gecikmiş 900", { diger: 1000, adet: 3, odeme: nakit(200) }, ikiDosya({ ...B2_SON, bakiye: 90000, gecikmis: 90000 }, ["isaret"]));
  // ud4586b (d2): B2 + 500 geri ödeme → faturaya düşen 400: 01.03 (300) + 01.04'ün 100'ü; kart 900 / 700 / 200 (01.04 açık 200), bakiye 1.200, gecikmiş 1.000.
  cell("(e2) B2 + geri ödeme 500: kart 900 / 700 / 200 (01.04 açık 200), bakiye 1.200, gecikmiş 1.000", { diger: 1000, adet: 3, odeme: nakit(500) }, ikiDosya({ kart: [90000, 70000, 20000], acikTaksit: "2027-04-01:20000", bakiye: 120000, gecikmis: 100000 }, ["isaret"]));
});

describe("UD #4586 C — KALAN: (f) Düzenle ve İptal / Sil (devirli = devirsiz)", () => {
  // ud4586b (h1): B2 iadesi 3 → 2 adet (600 = açığın tamamı): kart kapanır, artan yok; bakiye 1.000, gecikmiş 1.000; işaret Düzenle'de korunur.
  cell("(f1) B2 iadesi Düzenle 3 → 2: kart 900 / 900 / 0, bakiye 1.000, gecikmiş 1.000; işaret yerinde", { diger: 1000, adet: 3, sonra: async ({ side, dv, ids, Rs, Rd }) => {
    await iadeDuzenle(side, ids, Rs, 2, { devirli: false });
    await iadeDuzenle(dv, ids, Rd, 2, { devirli: true });
  } }, out => {
    ikiDosya({ ...B2_SON, bakiye: 100000, gecikmis: 100000 }, ["isaret"])(out);
    assert.equal(out.devirli.isaret, 1, "devirli: Düzenle'den sonra işaret yerinde");
  });
  // ud4586b (h2): K2 iadesi 1 → 3 adet (900, açığı aşar): B2'nin sayıları.
  cell("(f2) K2 iadesi Düzenle 1 → 3: B2'nin sayıları", { diger: 1000, adet: 1, sonra: async ({ side, dv, ids, Rs, Rd }) => {
    await iadeDuzenle(side, ids, Rs, 3, { devirli: false });
    await iadeDuzenle(dv, ids, Rd, 3, { devirli: true });
  } }, ikiDosya(B2_SON, ["isaret"]));
  // ud4586b (h3): B2 iadesi İptal → iade yok sayılır: kart 900 / 300 / 600 (01.03 + 01.04 açık), bakiye 1.600, gecikmiş 1.000.
  cell("(f3) B2 iadesi İptal: kart 900 / 300 / 600, bakiye 1.600, gecikmiş 1.000", { diger: 1000, adet: 3, sonra: async ({ side, dv, Rs, Rd }) => {
    await iptal(side, Rs);
    await iptal(dv, Rd);
  } }, ikiDosya({ kart: [90000, 30000, 60000], acikTaksit: "2027-03-01:30000 2027-04-01:30000", bakiye: 160000, gecikmis: 100000 }));
  // ud4586b (h4): iptal + aynı iade yeniden yazılır (kilit K hâlâ) → yeni iade de işaretli → B2'nin sayıları.
  cell("(f4) B2 iadesi iptal edilip yeniden yazılır: B2'nin sayıları; yeni iade işaretli", { diger: 1000, adet: 3, sonra: async ({ side, dv, ids, Rs, Rd }) => {
    await iptal(side, Rs);
    await iptal(dv, Rd);
    await bekle();
    return { Rs: await iadeYaz(side, ids, 3, { devirli: false }), Rd: await iadeYaz(dv, ids, 3, { devirli: true }) };
  } }, out => {
    ikiDosya(B2_SON, ["isaret"])(out);
    assert.equal(out.devirli.isaret, 1, "devirli: yeniden yazılan iade işaretli");
  });
});

describe("UD #4586 C — KALAN: (g) Devri Yenile'den sonra sayılar aynı", () => {
  // Devirli dosyada iade yazıldıktan sonra Devri Yenile (oturum açılır, düzeltme yapılmadan Bitir) → program yeniden başlatılır: iadenin arşiv başvurusu ve işareti yerinde, B2 / K2 sayıları aynı.
  const yenile = async ({ dv }) => {
    const job = await yenileBaslat(dv.api, "sirket-001");
    const done = await bitir001(dv.api, job);
    assert.equal(done.state, "done", `Devri Yenile: ${JSON.stringify(done.nedenler || done).slice(0, 900)}`);
    const next = await restart(dv, { now: NOW });
    const staged = next.server.app.stagedRestore;
    assert.equal(staged?.ok, true, `yenilenmiş yıl açılışta uygulandı: ${JSON.stringify(staged).slice(0, 400)}`);
    return { dv: { server: next.server, api: next.api, store: next.server.app.store, root: dv.root } };
  };
  cell("(g1) B2 → Devri Yenile: kart 900 / 900 / 0, bakiye 700, gecikmiş 700; işaret yerinde", { diger: 1000, adet: 3, sonra: yenile }, out => {
    ikiDosya(B2_SON, ["isaret"])(out);
    assert.equal(out.devirli.isaret, 1, "devirli: yenilemeden sonra işaret yerinde");
  });
  cell("(g2) K2 → Devri Yenile: kart 900 / 600 / 300 (01.04 açık), bakiye 1.300, gecikmiş 1.000", { diger: 1000, adet: 1, sonra: yenile }, ikiDosya({ kart: [90000, 60000, 30000], acikTaksit: "2027-04-01:30000", bakiye: 130000, gecikmis: 100000 }, ["isaret"]));
});

describe("UD #4586 C — KALAN: (h) aynı carinin iki arşiv faturası — iade yalnız kendi faturasının kartına uzanır", () => {
  // F (01.12) ve F2 (02.12) aynı vadeli 3 × 300 kartlar, ikisinin de 10.12 tahsilatı 300; D 1.000; F'ye iade 900. Elle: F'nin kartı 900 / 900 / 0 (açık 600 iadeyle), artan 300 en eski
  // borca (D: 1.000 → 700); F2'nin kartı DEĞİŞMEZ 900 / 300 / 600 (01.03 + 01.04 açık); bakiye 1.000 + 900 + 900 − 300 − 300 − 900 = 1.300; gecikmiş = D 700 (taksitlerin vadesi gelmedi).
  // Yanlış kod: iadeyi F2'nin kartına (ya da ilk bulduğu devir kartına) götüren → F'nin kartında açık kalır, F2'nin kartı kapanır — kırmızı.
  cell("(h1) F'ye iade 900: F'nin kartı 900 / 900 / 0, F2'nin kartı 900 / 300 / 600 değişmez, bakiye 1.300, gecikmiş 700", { diger: 1000, adet: 3, ikinci: true },
    ikiDosya({ ...B2_SON, bakiye: 130000, gecikmis: 70000, kart2: [90000, 30000, 60000], acikTaksit2: "2027-03-01:30000 2027-04-01:30000" }, ["isaret"]));
});

describe("UD #4586 C — KALAN: (x) kilitten sonra kartın kendi tahsilatı iadeden ÖNCE (uzantının üst sınırı)", () => {
  // K2 + 12.01.2027 kart tahsilatı 100 (iadeden önce; kilitten sonra): tahsilat 01.03'ün 100'ünü kapatır; iade 300 faturanın kendi kartının açık taksitlerini EN ESKİDEN kapatır (01.03'ün
  // kalan 200'ü + 01.04'ün 100'ü) → kart 900 / 700 / 200 (01.04 açık 200); bakiye 1.000 + 900 − 300 − 100 − 300 = 1.200; gecikmiş = D 1.000.
  // Yanlış kod (ölçüldü, b506d2bd0): uzantı sınırından ölçüm geçişinin kartla ödeme payını (fixed) düşen DEVİRSİZ kod iadenin yalnız 200'ünü karta, 100'ünü eski borca götürür → kart
  // 900 / 600 / 300 (01.04 açık 300), gecikmiş 900; arşiv başvurusunu çözmeyen DEVİRLİ kod → kart 900 / 400 / 500 (01.03 açık 200 + 01.04 300), gecikmiş 700 — ikisi de kırmızı.
  const tahsilat12 = async (side, ids) => okOf("12.01 kart tahsilatı", side.api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true }));
  cell("(x1) K2 + 12.01 kart tahsilatı 100 iadeden önce: kart 900 / 700 / 200 (01.04 açık 200), bakiye 1.200, gecikmiş 1.000", { diger: 1000, adet: 1, onceIade: tahsilat12 },
    ikiDosya({ kart: [90000, 70000, 20000], acikTaksit: "2027-04-01:20000", bakiye: 120000, gecikmis: 100000 }, ["isaret"]));
});
