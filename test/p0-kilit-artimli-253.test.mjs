// 2.5.3 P0 (B 268 + B 159 iskeleti) — Dönem Kilidi değişiminde YALNIZ durumu değişen taksit kartları, açılışta kilit değişmediyse HİÇBİR kart yeniden kurulur; PARA SONUCU 2.5.2'yle BİREBİR.
// (routes/invoices.mjs relockOwnCards — işaret ayarı invoices.relockBond; routes/ledger.mjs relockCards; app.mjs açılış.)
// Kararlar (AYNEN, görev metni): S-HIZ-K8-1 = B (11.12.2026 15:54 UTC, 5 dk yetkisiyle; BM-SORU-43) — "2.5.3: yalnız durumu değişen kartlar yeniden kurulur, açılışta kilit değişmediyse iş yok;
//   eşdeğerlik testi (para sonucu birebir)". Kullanıcı 12.12.2026: "2.5.3 planını onaylıyorum ...".
// KÂHİN (ders 5 / 40): 2.5.2'nin KENDİ para sonucu. İki yol: (1) her adımdan sonra AYNI kodda baştan kurma (relockOwnCards { full: true } — 2.5.2'nin bütün adayları kuran yolu; artımlı sonuç
//   doğruysa baştan kurma veri tabanında HİÇBİR şey değiştirmez); (2) taban etiketi (t253-taban = v2.5.2'nin kodu) bu depoda varsa aynı adımlar onun GERÇEK koduyla koşulur ve her adımın
//   kartları / ödenen / kalan / açık / cari bakiyesi / gecikmiş borcu / kesim kayıtları ad ad karşılaştırılır (etiket yoksa — sığ klon, CI — yalnız (1); tanı satırı yazar).
// SAYAÇ: kilit değişiminde yeniden kurulan kartlar = relockOwnCards'ın çağırdığı plans.leftOf'a gelen ADAY kart kimlikleri (taban kodda da ölçülür — orada her değişimde BÜTÜN adaylar);
//   açılışta app.context.ownCardRelock.rebuilt (taban kodda alan yok → bu satırlar orada BEKLENEN NEDENLE kırmızı; para satırları yeşil).
// Bugün 15.03.2027 (sahte, sabit — ders 13 / 22). Sayılar veri tabanından ve yanıt gövdesinden (ders 3, 12). Lisans servisi yok (ders 30).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   Veri: kurala girişi kilide göre AYRI AYRI değişen altı aday (asıl fatura 01.11 / 01.12 (iki iade) / 15.12 / 10.12 (kilit günüyle AYNI gün) ve aynı caride iki aday 01.12 + 15.12) + iadesiz
//   taksitli fatura + işaretsiz iadeli fatura. Kilit 31.12 → 30.11 → 10.12 → kaldır → 31.12 → 31.12 → (kapalıyken) 30.11; her adımda beklenen küme FARKLI.
//   (m-a) "yalnız kurala GİREN kartı kuran" → 30.11 / kaldırma adımında küçülmeyen kart: baştan kurma kartı değiştirir (kırmızı) + küme eksik.
//   (m-b) "açılışta işaret varsa hiç bakmayan" → kapalıyken 30.11'e alınan kilitte açılış 0 kurar, beklenen 5 (kırmızı) + baştan kurma değiştirir.
//   (m-c) "kilit günüyle aynı günlü faturayı dışarıda sayan" (<= yerine <) → 10.12'de F-S kurulmaz (kırmızı); "aynı caride sonraki adayı kurmayan" (dirty yok) → küme {B, G1, S} ≠ {B, G1, G2, S}.
//   (m-d) "işareti kart kurmadan ÖNCE ayrı işlemde yazan" → yarıda kesilen açılış kurmasından sonra yeniden açılış 0 kurar (kırmızı).
//   "her adımda bütün adayları kuran" (taban kod) → sayaç 6 / 6 / 6 … (kırmızı — beklenen nedenle); para satırları yeşil.
//   2.5.3 G1c (S-K4B3-1 = C): "iadeyi Tahsil Edilen'e katan" (2.5.2 anlamı; G1 tabanı) → kilit 31.12 adımlarında A / B / C / G1 / G2 / S'de para 600 / 900 ≠ 300 (kırmızı — her
//   ortamda, etiket gerekmez); "iadeyi hiçbir göstergeye yazmayan" → İade ile Kapanan 0 ≠ 300 × iade sayısı (kırmızı) + etiket varsa para + iade 2.5.2'nin ödenen'inden küçük
//   (kırmızı); "küçülen karttaki iadeyi de İade ile Kapanan sayan" → 30.11 / 10.12 / kaldır adımlarında ve E'de 0 yerine 300 (kırmızı).
//   Ayırt edemediği: kilit değişimi dışındaki yollarda (iade / tahsilat yazımı) kartın eşitlenmesi bu paketin konusu değil — rastgele bölüm baştan kurma kâhiniyle tutar.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { CURRENT, bootVersion, tagCommit } from "./guvenilirlik/surumler.mjs";
import { ADMIN_PASSWORD } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-03-15T10:00:00+03:00", fixed: true };
const TABAN = "t253-taban";
const kurus = value => Math.round((Number(value) || 0) * 100);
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
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

// Sürüm (CURRENT ya da taban etiketi) aynı veri klasörüyle açılıp kapanabilir: acik(fn) açar, fn(api, store, app) çalışır, kapatır.
function ortam(version) {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p0-253-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  let cur = null;
  const acik = async run => {
    const a = await bootVersion(version, { ...dirs, now: NOW, integrityScan: false });
    cur = a;
    try {
      return await run(await a.login(), a.app.store, a.app);
    } finally {
      await a.close();
    }
  };
  // İkinci kullanıcı oturumu (aynı yönetici, ayrı istemci — iki pencere): açık sürümde.
  const ikinci = () => cur.login();
  return { acik, ikinci, dirs, sil: () => rmSync(root, { recursive: true, force: true }) };
}

// HAM DURUM (aynı çalıştırmada baştan kurma kâhini için): kartlar, taksitler, tahsilatlar, iadelerin / faturaların ödeme alanı (kesim kayıtları). Zaman damgası yok.
function ham(store) {
  return JSON.stringify({
    plans: store.all("SELECT id, total, status, deleted_at AS d FROM plans ORDER BY id"),
    items: store.all("SELECT id, plan_id AS p, seq, due_date AS due, amount, note FROM plan_items ORDER BY id"),
    entries: store.all("SELECT * FROM plan_entries ORDER BY id").map(row => Object.fromEntries(Object.entries(row).filter(([key]) => !/_at$|_by$/.test(key)))),
    invoices: store.all("SELECT id, status, plan_id AS p, payment_json AS j FROM invoices ORDER BY id"),
  });
}
// Baştan kurma kâhini: AYNI kodda bütün adaylar (2.5.2'nin yolu); doğru artımlı sonuçta veri tabanı değişmez.
function bastanKurmaAyni(app, label) {
  const once = ham(app.store);
  app.context.invoices.relockOwnCards(null, { full: true, note: "Baştan kurma (test kâhini)", logText: "Baştan kurma (test kâhini)" });
  const sonra = ham(app.store);
  assert.equal(sonra, once, `${label}: baştan kurma (2.5.2 yolu) veri tabanını DEĞİŞTİRMEMELİ — artımlı sonuç eksik ya da yanlış`);
}
// Kilit değişiminde yeniden kurulan adaylar: plans.leftOf'a gelen kart kimlikleri (adaylarla kesişim).
async function sayarak(app, adayPlanlari, fn) {
  const p = app.context.plans;
  const asil = p.leftOf;
  const gorulen = new Set();
  p.leftOf = (planId, ...rest) => {
    if (adayPlanlari.has(planId)) gorulen.add(planId);
    return asil.call(p, planId, ...rest);
  };
  try {
    await fn();
  } finally {
    p.leftOf = asil;
  }
  return gorulen;
}

// ---------- Belirli senaryo ----------
const FATURALAR = [
  // [ad, cari, gün, iade günleri (her biri 1 adet; boş = iadesiz)]
  ["A", "CA", "2026-11-01", ["2027-01-10"]],
  ["B", "CB", "2026-12-01", ["2027-01-10", "2027-01-12"]],
  ["C", "CC", "2026-12-15", ["2027-01-10"]],
  ["G1", "CG", "2026-12-01", ["2027-01-10"]],
  ["G2", "CG", "2026-12-15", ["2027-01-12"]],
  ["S", "CS", "2026-12-10", ["2027-01-10"]],
  ["N", "CN", "2026-12-01", []],
];
const ADAYLAR = ["A", "B", "C", "G1", "G2", "S"];
// Kurala giriş (işaretli iade 10.01 / 12.01; asıl fatura ≤ L): beklenen yeniden kurulan kümeler (G2, G1'in kartı yazılınca aynı caride sonra gelen aday olarak da kurulur).
const ADIMLAR = [
  { ad: "31.12 → 30.11 (geri)", gun: "2026-11-30", kurulan: ["B", "C", "G1", "G2", "S"] },
  { ad: "30.11 → 10.12 (ileri; kilit günüyle aynı günlü F-S)", gun: "2026-12-10", kurulan: ["B", "G1", "G2", "S"] },
  { ad: "10.12 → kaldır", gun: "", kurulan: ["A", "B", "G1", "G2", "S"] },
  { ad: "kaldır → 31.12 (yeniden koy; eski güne dönüş)", gun: "2026-12-31", kurulan: ["A", "B", "C", "G1", "G2", "S"] },
  { ad: "31.12 → 31.12 (aynı güne yeniden)", gun: "2026-12-31", kurulan: [] },
];

async function kurSenaryo(api) {
  const ids = { cari: {}, f: {}, p: {}, line: {}, r: {} };
  for (const cari of [...new Set(FATURALAR.map(row => row[1])), "CE"]) ids.cari[cari] = (await okOf(`cari ${cari}`, api.post("/api/workspace/accounts", { name: `P0 Cari ${cari}`, type: "customer", registeredOn: "2026-10-01" }))).id;
  // Eski borç (bağsız tahsilatın en eski borca gitmesi kart payını etkilesin diye — ayırt edici): CA ve CG'de 01.11 açık hesap 1.000.
  for (const cari of ["CA", "CG"]) await okOf(`eski borç ${cari}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.cari[cari], issueDate: "2026-10-20", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
  const taksitli = async (ad, cari, gun) => {
    const f = await okOf(`taksitli ${ad}`, api.post("/api/workspace/invoices", {
      kind: "sale", accountId: ids.cari[cari], issueDate: gun, lines: [{ name: `Hizmet ${ad}`, qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
      payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
    }));
    ids.f[ad] = f.id;
    ids.p[ad] = f.planId || f.plan?.id;
    assert.ok(ids.p[ad], `${ad}: faturanın kendi kartı açıldı`);
    ids.line[ad] = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
  };
  // Belge numarası ve tarih sırası uyuşmalı: tarih sırasıyla (aynı günde tablo sırası) yazılır.
  for (const [ad, cari, gun] of [...FATURALAR, ["E", "CE", "2026-12-01"]].sort((x, y) => (x[2] < y[2] ? -1 : x[2] > y[2] ? 1 : 0))) await taksitli(ad, cari, gun);
  // Kart tahsilatı (10.12, 300) — her adayda ve E'de.
  for (const ad of [...ADAYLAR, "E"]) await okOf(`kart tahsilatı ${ad}`, api.post(`/api/workspace/plans/${ids.p[ad]}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  // E: kilit YOKKEN yazılan (işaretsiz) iade — aday değil.
  ids.r.E = [await iade(api, ids, "E", "2027-01-05")];
  await lockTo(api, "2026-12-31");
  for (const [ad] of FATURALAR) ids.r[ad] = [];
  const iadeler = FATURALAR.flatMap(([ad, , , gunler]) => gunler.map(gun => [ad, gun])).sort((x, y) => (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0));
  for (const [ad, gun] of iadeler) ids.r[ad].push(await iade(api, ids, ad, gun));
  return ids;
}
const iade = async (api, ids, ad, gun) =>
  (await okOf(`iade ${ad} ${gun}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.cari[FATURALAR.find(row => row[0] === ad)?.[1] || "CE"], originalId: ids.f[ad], issueDate: gun, lines: [{ originLineId: ids.line[ad], qty: 1 }], payment: {}, force: true, cashForce: true }))).id;

// AD AD DURUM (sürümler arası karşılaştırma): her kartın taksitleri (vade:tutar), Toplam / Tahsil Edilen + İade ile Kapanan / Kalan, faturanın açığı, carinin bakiyesi ve gecikmiş borcu,
// iadelerin kesim kayıtları. 2.5.3 G1c (S-K4B3-1 = C; S-G1-FREN = A): 'Tahsil Edilen' artık YALNIZ para, iade / değersiz ayrı göstergede; 2.5.2'nin 'ödenen'i ikisinin toplamıydı → sürümler
// arası karşılaştırma TOPLAMLA (kart[1] = para + iade; taban kodda iade alanı yok → 0), ayrım ayrı alanda (ayrim: ad → [para, iade]) ve sürümler arası karşılaştırmaya GİRMEZ — test (1)
// onu kurulum verisinden yazılmış beklenenle denetler.
async function durum(api, store, ids) {
  const out = {};
  const ayrim = {};
  const plansById = Object.fromEntries(Object.entries(ids.p).map(([ad, id]) => [id, ad]));
  for (const [ad, planId] of Object.entries(ids.p)) {
    const plan = await okOf(`kart ${ad}`, api.get(`/api/workspace/plans/${planId}`));
    const totals = plan.totals || plan.plan?.totals || {};
    const inv = await okOf(`fatura ${ad}`, api.get(`/api/workspace/invoices/${ids.f[ad]}`));
    out[ad] = {
      taksit: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", planId).map(row => `${row.d}:${kurus(row.amount)}`).join(" "),
      kart: [kurus(totals.total), kurus(totals.paid) + kurus(totals.returned), kurus(totals.remaining)],
      acik: kurus("ownOpen" in inv ? inv.ownOpen : inv.open),
    };
    ayrim[ad] = [kurus(totals.paid), kurus(totals.returned)];
  }
  out.ayrim = ayrim;
  for (const [cari, id] of Object.entries(ids.cari)) {
    const acc = (await okOf(`cari ${cari}`, api.get(`/api/workspace/accounts/${id}`))).totals;
    out[cari] = { bakiye: kurus(acc.balance), gecikmis: kurus(acc.overdueDebt) };
  }
  for (const [ad, list] of Object.entries(ids.r)) {
    list.forEach((id, index) => {
      const cuts = JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", id)?.j || "{}").ownCutItems || {};
      out[`R-${ad}${index + 1}`] = Object.entries(cuts).map(([planId, rows]) => `${plansById[planId] || "?"}=${rows.map(row => `${row.dueDate || row.due || ""}:${kurus(row.take)}`).join(",")}`).join(" ");
    });
  }
  return out;
}

// Senaryoyu bir sürümde koşar; her adımın durumunu, sayacını ve baştan kurma kâhinini toplar.
async function senaryo(version, t, { kahin = true } = {}) {
  const o = ortam(version);
  const kayit = [];
  try {
    let dbPath = "";
    const ids = await o.acik(async (api, store, app) => {
      dbPath = app.config.dbPath;
      const ids = await kurSenaryo(api);
      const adayPlan = new Set(ADAYLAR.map(ad => ids.p[ad]));
      const adOf = new Map(ADAYLAR.map(ad => [ids.p[ad], ad]));
      kayit.push({ adim: "kurulum (kilit 31.12)", durum: await durum(api, store, ids) });
      if (kahin) bastanKurmaAyni(app, "kurulum");
      for (const adim of ADIMLAR) {
        const gorulen = await sayarak(app, adayPlan, () => lockTo(api, adim.gun));
        const kurulan = [...gorulen].map(id => adOf.get(id)).sort();
        kayit.push({ adim: adim.ad, kurulan, durum: await durum(api, store, ids) });
        t.diagnostic(`${version} · ${adim.ad}: kurulan ${kurulan.join(",") || "yok"}`);
        if (kahin) bastanKurmaAyni(app, adim.ad);
      }
      return ids;
    });
    // Açılış (kilit değişmedi).
    await o.acik(async (api, store, app) => {
      kayit.push({ adim: "açılış (kilit değişmedi)", acilis: app.context.ownCardRelock?.rebuilt, durum: await durum(api, store, ids) });
      t.diagnostic(`${version} · açılış (değişmedi): ${JSON.stringify(app.context.ownCardRelock || null)}`);
      if (kahin) bastanKurmaAyni(app, "açılış (değişmedi)");
    });
    // Program KAPALIYKEN kilit değişir (eski sürümün yazdığı gibi: ayar + denetim izi) → açılış yalnız kurala girişi değişenleri kurar.
    const db = new DatabaseSync(dbPath);
    try {
      db.prepare("UPDATE settings SET value = '2026-11-30' WHERE key = 'ledger.lockedUntil'").run();
      db.prepare("INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES ('event-p0-kapali', 'ledger.period.locked', 'period', 'system', 'Eski Sürüm', ?, '2027-03-15T07:30:00.000Z')").run(JSON.stringify({ previous: "2026-12-31", lockedUntil: "2026-11-30" }));
    } finally {
      db.close();
    }
    await o.acik(async (api, store, app) => {
      kayit.push({ adim: "açılış (kapalıyken 31.12 → 30.11)", acilis: app.context.ownCardRelock?.rebuilt, durum: await durum(api, store, ids) });
      t.diagnostic(`${version} · açılış (kapalıyken değişti): ${JSON.stringify(app.context.ownCardRelock || null)}`);
      if (kahin) bastanKurmaAyni(app, "açılış (kapalıyken değişti)");
    });
    await o.acik(async (api, store, app) => {
      kayit.push({ adim: "açılış (yeniden; değişmedi)", acilis: app.context.ownCardRelock?.rebuilt, durum: await durum(api, store, ids) });
      if (kahin) bastanKurmaAyni(app, "açılış (yeniden)");
    });
    return kayit;
  } finally {
    o.sil();
  }
}


// ---------- (4) Tohumlu rastgele eşdeğerlik (B 159 iskeleti) ----------
// Tohumlu dizi: taksitli fatura, açık hesap fatura, iade (kilit altında / dışında — işaret yazım anındaki kilitten), iade iptali, kart tahsilatı, tahsilat silme, bağsız tahsilat, kilit ileri /
// geri / kaldır / aynı gün / fatura günüyle aynı gün, kapat → aç. Her adımdan sonra: artımlı sonuç = baştan kurma (aynı kod, 2.5.2 yolu). Taban etiketi varsa ilk tohum 2.5.2'nin gerçek
// koduyla da koşulur, son durum ad ad karşılaştırılır. Reddedilen istek (kilitli döneme yazım, fazla tahsilat …) adım sayılır ama durum değiştirmez; yanıt kodu kayda girer (ders 3).
const TOHUMLAR = (process.env.P0_TOHUMLAR || "253,2531,25302").split(",").map(Number);
const ISLEM = Number(process.env.P0_ISLEM || 150);
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gunEkle = (day, n) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
async function rastgele(version, seed, t, { kahin = true } = {}) {
  const o = ortam(version);
  const r = rng(seed);
  const pick = list => list[Math.floor(r() * list.length)];
  const st = { cari: [], f: [], ret: [], pay: [], kilit: "", gun: "2026-10-01" };
  const sayac = { adim: 0, red: 0, kilit: 0, kurulan: 0, acilis: [], durumlar: {} };
  const ilerle = () => {
    st.gun = gunEkle(st.gun, Math.floor(r() * 3));
    if (st.gun > "2027-03-14") st.gun = "2027-03-14";
    return st.gun;
  };
  const kayit = (label, res) => {
    sayac.adim += 1;
    if (!(res.status >= 200 && res.status < 300)) sayac.red += 1;
    sayac.durumlar[`${label}:${res.status}`] = (sayac.durumlar[`${label}:${res.status}`] || 0) + 1;
    return res.status >= 200 && res.status < 300 ? res.data : null;
  };
  const adim = async (api, app) => {
    const x = r();
    if (x < 0.16 || st.f.length < 2) {
      const gun = ilerle();
      const data = kayit("taksitli", await api.post("/api/workspace/invoices", { kind: "sale", accountId: pick(st.cari), issueDate: gun, lines: [{ name: "Rastgele Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: gunEkle(gun, 20 + Math.floor(r() * 40)) } }, force: true, cashForce: true }));
      if (data?.planId || data?.plan?.id) st.f.push({ id: data.id, planId: data.planId || data.plan.id, line: data.lines?.[0]?.id || (await api.get(`/api/workspace/invoices/${data.id}`)).data.lines[0].id, cari: data.accountId || app.store.get("SELECT account_id AS a FROM invoices WHERE id = ?", data.id).a, kalan: 3 });
    } else if (x < 0.21) {
      kayit("açık hesap", await api.post("/api/workspace/invoices", { kind: "sale", accountId: pick(st.cari), issueDate: ilerle(), lines: [{ name: "Açık Hizmet", qty: 1, unitPrice: 250 + Math.floor(r() * 5) * 50, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
    } else if (x < 0.39) {
      const f = pick(st.f.filter(item => item.kalan > 0).concat(st.f.length ? [] : []));
      if (!f) return;
      const data = kayit("iade", await api.post("/api/workspace/invoices", { kind: "sale_return", accountId: f.cari, originalId: f.id, issueDate: ilerle(), lines: [{ originLineId: f.line, qty: 1 }], payment: {}, force: true, cashForce: true }));
      if (data?.id) {
        f.kalan -= 1;
        st.ret.push({ id: data.id, f, aktif: true });
      }
    } else if (x < 0.45) {
      const ret = pick(st.ret.filter(item => item.aktif));
      if (!ret) return;
      if (kayit("iade iptal", await api.post(`/api/workspace/invoices/${ret.id}/cancel`, { reason: "p0 rastgele" }))) {
        ret.aktif = false;
        ret.f.kalan += 1;
      }
    } else if (x < 0.57) {
      const f = pick(st.f);
      const data = kayit("kart tahsilatı", await api.post(`/api/workspace/plans/${f.planId}/entries`, { kind: "in", amount: String(pick([100, 200, 300])), method: "cash", date: ilerle(), cashForce: true }));
      if (data?.entryId) st.pay.push({ planId: f.planId, id: data.entryId, aktif: true });
    } else if (x < 0.62) {
      const pay_ = pick(st.pay.filter(item => item.aktif));
      if (!pay_) return;
      if (kayit("tahsilat sil", await api.del(`/api/workspace/plans/${pay_.planId}/entries/${pay_.id}?cashForce=1`))) pay_.aktif = false;
    } else if (x < 0.67) {
      kayit("bağsız tahsilat", await api.post(`/api/workspace/accounts/${pick(st.cari)}/entries`, { kind: "in", amount: String(pick([150, 400])), date: ilerle(), method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
    } else if (x < 0.92) {
      // Kilit: kaldır / ay sonu / bir faturanın GÜNÜ (sınır) / aynı gün; yazılabilir günden ileri değil.
      const gunler = ["", "2026-10-31", "2026-11-30", "2026-12-31", "2027-01-31", st.kilit, ...st.f.map(item => app.store.get("SELECT issue_date AS d FROM invoices WHERE id = ?", item.id)?.d || "")].filter(day => day === "" || day < st.gun);
      const gun = pick(gunler);
      const adayPlan = new Set(st.f.map(item => item.planId));
      let res;
      const gorulen = await sayarak(app, adayPlan, async () => {
        res = await api.put("/api/admin/period-lock", { lockedUntil: gun, force: true });
      });
      if (kayit("kilit", res)) {
        st.kilit = gun;
        sayac.kilit += 1;
        sayac.kurulan += gorulen.size;
      }
    } else {
      return "ac";
    }
  };
  try {
    let dbPath = "";
    let kalan = ISLEM;
    let acilis = null;
    let son = null;
    while (kalan > 0) {
      const sonuc = await o.acik(async (api, store, app) => {
        dbPath = app.config.dbPath;
        if (acilis !== null) {
          sayac.acilis.push(app.context.ownCardRelock?.rebuilt);
          if (kahin) bastanKurmaAyni(app, `tohum ${seed} · açılış ${sayac.acilis.length}`);
        }
        if (!st.cari.length) {
          for (const ad of ["R1", "R2", "R3"]) st.cari.push((await okOf(`cari ${ad}`, api.post("/api/workspace/accounts", { name: `P0 Rastgele ${ad}`, type: "customer", registeredOn: "2026-09-01" }))).id);
          await okOf("eski borç", api.post("/api/workspace/invoices", { kind: "sale", accountId: st.cari[0], issueDate: "2026-09-15", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
        }
        while (kalan > 0) {
          kalan -= 1;
          const ne = await adim(api, app);
          if (kahin) bastanKurmaAyni(app, `tohum ${seed} · adım ${ISLEM - kalan}`);
          if (ne === "ac") return "ac";
        }
        son = {};
        for (const [index, f] of st.f.entries()) {
          const plan = (await api.get(`/api/workspace/plans/${f.planId}`)).data;
          const totals = plan.totals || plan.plan?.totals || {};
          const inv = (await api.get(`/api/workspace/invoices/${f.id}`)).data;
          son[`F${index}`] = { taksit: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", f.planId).map(row => `${row.d}:${kurus(row.amount)}`).join(" "), kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)], acik: kurus("ownOpen" in inv ? inv.ownOpen : inv.open) };
        }
        for (const [index, id] of st.cari.entries()) {
          const acc = (await api.get(`/api/workspace/accounts/${id}`)).data.totals;
          son[`R${index + 1}`] = { bakiye: kurus(acc.balance), gecikmis: kurus(acc.overdueDebt) };
        }
        return "bitti";
      });
      acilis = sonuc;
    }
    assert.ok(dbPath);
    const adaySayisi = st.f.length;
    t.diagnostic(`${version} · tohum ${seed}: ${sayac.adim} adım (${sayac.red} reddedildi), ${sayac.kilit} kilit değişimi, toplam kurulan ${sayac.kurulan}, açılış kurulan ${JSON.stringify(sayac.acilis)}, taksitli ${adaySayisi}, iade ${st.ret.length} · ${JSON.stringify(sayac.durumlar)}`);
    return { son, sayac };
  } finally {
    o.sil();
  }
}

describe("2.5.3 P0 (B 268) — Dönem Kilidi değişiminde yalnız durumu değişen kartlar; açılışta kilit değişmediyse hiçbir kart", () => {
  it("(1) eşdeğerlik + sayaç: kilit geri / ileri / kaldır / yeniden koy / aynı gün; açılış (değişmedi / kapalıyken değişti) — para 2.5.2 ile birebir, kurulan küme beklenen", { timeout: 600_000 }, async t => {
    const yeni = await senaryo(CURRENT, t);
    // 2.5.3 G1c (S-K4B3-1 = C, AYNEN: "'Tahsil Edilen' yalnız para … ayrı 'İade ile Kapanan' göstergesi … Para değişmez"): her adımda her kartın Tahsil Edilen'i YALNIZ kart tahsilatı
    // (kurulum: ADAYLAR + E'ye 10.12'de birer 300; N'ye yok). İade ile Kapanan YALNIZ G1 madde 4'ün sınıfında: kilitten SONRA yazılmış (işaretli) iadenin asıl faturası o adımdaki kilidin
    // içinde (fatura günü ≤ kilit günü) → kart küçülmez, iade taksiti kapatır: 300 × iade sayısı. Sınıf dışında (kilit kalktı / geri alındı ya da kilitsiz yazılmış iade — E) iade kartı
    // KÜÇÜLTÜR (2B-S3 = A; P1 — kilit kalkınca kart iadenin kesim kaydından küçülür): İade ile Kapanan 0, para aynı. Beklenen kurulum verisinden ve adımların kilit gününden yazılır
    // (programın çıktısından değil — ders 5). NOT (ders 6 / 40, kayıt): ilk taslak 'her iade her adımda İade ile Kapanan' diyordu — eski kod koşusunda E'nin (kilitsiz iade) 0 çıkması
    // taslağın karar metinleriyle çeliştiğini gösterdi; beklenen karar metinlerinden (yukarıdaki iki kural) yeniden yazıldı, programın yeni koduna bakılmadan.
    const kilitGunleri = ["2026-12-31", ...ADIMLAR.map(adim => adim.gun), "2026-12-31", "2026-11-30", "2026-11-30"];
    assert.equal(kilitGunleri.length, yeni.length, "her kayıt için kilit günü (kurulum + adımlar + üç açılış)");
    const beklenenAyrim = kilit => Object.fromEntries([
      ...FATURALAR.map(([ad, , gun, iadeler]) => [ad, [ADAYLAR.includes(ad) ? 30000 : 0, kilit && gun <= kilit ? iadeler.length * 30000 : 0]]),
      ["E", [30000, 0]],
    ]);
    yeni.forEach((adim, index) => assert.deepEqual(adim.durum.ayrim, beklenenAyrim(kilitGunleri[index]), `${adim.adim} (kilit ${kilitGunleri[index] || "yok"}): Tahsil Edilen yalnız para, İade ile Kapanan ayrı (S-K4B3-1 = C)`));
    const parasi = durumu => Object.fromEntries(Object.entries(durumu).filter(([key]) => key !== "ayrim"));
    // Para: taban etiketi varsa 2.5.2'nin GERÇEK koduyla ad ad (her adım) — kart[1] = Tahsil Edilen + İade ile Kapanan (2.5.2'nin 'ödenen'i).
    if (tagCommit(TABAN)) {
      const taban = await senaryo(TABAN, t, { kahin: false });
      assert.equal(taban.length, yeni.length);
      yeni.forEach((adim, index) => assert.deepEqual(parasi(adim.durum), parasi(taban[index].durum), `${adim.adim}: kartlar / ödenen (para + iade) / kalan / açık / bakiye / gecikmiş / kesim kayıtları 2.5.2 (${TABAN}) ile aynı`));
      // Taban kodun kendi sayacı (bilgi): her kilit değişiminde BÜTÜN adaylar.
      t.diagnostic(`taban sayaç: ${taban.filter(adim => adim.kurulan).map(adim => `${adim.adim}=${adim.kurulan.length}`).join(" · ")}`);
    } else t.diagnostic(`${TABAN} etiketi bu depoda yok — para kâhini yalnız AYNI kodda baştan kurma`);
    // Kurulan kümeler (kilit değişimi) ve açılış sayacı.
    ADIMLAR.forEach((adim, index) => assert.deepEqual(yeni[index + 1].kurulan, [...adim.kurulan].sort(), `${adim.ad}: yeniden kurulan kartlar YALNIZ kurala girişi değişenler`));
    const acilis = yeni.slice(ADIMLAR.length + 1).map(adim => [adim.adim, adim.acilis]);
    assert.deepEqual(acilis, [["açılış (kilit değişmedi)", 0], ["açılış (kapalıyken 31.12 → 30.11)", 5], ["açılış (yeniden; değişmedi)", 0]], "açılışta yeniden kurulan kart sayısı");
  });

  it("(2) yarıda kesilme: kilit değişiminin ve açılış kurmasının ortasında hata → hiçbir şey yazılmaz (işaret dahil); sonraki deneme / açılış doğru tamamlar", { timeout: 300_000 }, async t => {
    const o = ortam(CURRENT);
    try {
      const ids = await o.acik(async (api, store, app) => {
        const ids = await kurSenaryo(api);
        const isaret = () => store.get("SELECT value FROM settings WHERE key = 'invoices.relockBond'")?.value ?? null;
        const p = app.context.plans;
        // 2.5.3 P1: kilit kalkınca kart iadenin kesim kaydından da küçülür (shrinkListed) — kart yazımı üç yoldan.
        const asil = { shrinkPlan: p.shrinkPlan, growForInvoice: p.growForInvoice, shrinkListed: p.shrinkListed };
        // Kilit değişimi: ikinci kart yazımında düşer.
        let n = 0;
        const boz = fn => (...args) => {
          n += 1;
          if (n === 2) throw new Error("p0 deneme: yarıda kesilme");
          return fn.apply(p, args);
        };
        const once = { ham: ham(store), isaret: isaret(), kilit: store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value };
        p.shrinkPlan = boz(asil.shrinkPlan);
        p.growForInvoice = boz(asil.growForInvoice);
        p.shrinkListed = boz(asil.shrinkListed);
        const res = await api.put("/api/admin/period-lock", { lockedUntil: "2026-11-30", force: true });
        Object.assign(p, asil);
        t.diagnostic(`kesilen kilit değişimi: ${res.status} ${JSON.stringify(res.data).slice(0, 160)} · yazım denemesi ${n}`);
        assert.ok(res.status >= 400, `kesilen kilit değişimi reddedilmeli: ${res.status}`);
        assert.ok(n >= 2, "ikinci kart yazımına ulaşıldı (kesilme gerçekten ortada)");
        assert.equal(ham(store), once.ham, "kesilen değişim kartlara hiçbir şey yazmadı");
        assert.equal(isaret(), once.isaret, "kesilen değişim işareti yazmadı");
        assert.equal(store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value, once.kilit, "kesilen değişim kilidi yazmadı");
        await lockTo(api, "2026-11-30");
        bastanKurmaAyni(app, "kesilmeden sonra yeniden deneme");
        // Açılış kurmasının kesilmesi: kilit doğrudan (eski sürüm gibi) 31.12'ye; kurma çağrısı ortada düşer.
        app.db.prepare("UPDATE settings SET value = '2026-12-31' WHERE key = 'ledger.lockedUntil'").run();
        const once2 = { ham: ham(store), isaret: isaret() };
        n = 0;
        p.shrinkPlan = boz(asil.shrinkPlan);
        p.growForInvoice = boz(asil.growForInvoice);
        p.shrinkListed = boz(asil.shrinkListed);
        assert.throws(() => app.context.invoices.relockOwnCards(null, {}), /yarıda kesilme/);
        Object.assign(p, asil);
        assert.equal(ham(store), once2.ham, "kesilen açılış kurması kartlara hiçbir şey yazmadı");
        assert.equal(isaret(), once2.isaret, "kesilen açılış kurması işareti yazmadı");
        return ids;
      });
      // Yeniden açılış: işaret eski (30.11) → kurala girişi değişen 5 kart kurulur; baştan kurma değiştirmez.
      await o.acik(async (api, store, app) => {
        t.diagnostic(`kesilmeden sonra açılış: ${JSON.stringify(app.context.ownCardRelock || null)}`);
        assert.equal(app.context.ownCardRelock?.rebuilt, 5, "yarıda kesilen kurmadan sonra açılış kurala girişi değişen 5 kartı kurar");
        bastanKurmaAyni(app, "kesilmeden sonra açılış");
        assert.ok(ids.f.B);
      });
    } finally {
      o.sil();
    }
  });

  it("(3) iki kullanıcı aynı anda (biri kilidi değiştirirken öteki iade yazar / iptal eder), kilit dururken iade iptali, yedekten geri yükleme — baştan kurma değiştirmez", { timeout: 300_000 }, async t => {
    const o = ortam(CURRENT);
    try {
      await o.acik(async (api, store, app) => {
        const ids = await kurSenaryo(api);
        const api2 = await o.ikinci();
        // Aynı anda: kilit 30.11'e geri alınırken C'ye ikinci iade (13.01) ve B'nin ikinci iadesinin iptali.
        const [kilit, iade2, iptal] = await Promise.all([
          api.put("/api/admin/period-lock", { lockedUntil: "2026-11-30", force: true }),
          api2.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.cari.CC, originalId: ids.f.C, issueDate: "2027-01-13", lines: [{ originLineId: ids.line.C, qty: 1 }], payment: {}, force: true, cashForce: true }),
          api2.post(`/api/workspace/invoices/${ids.r.B[1]}/cancel`, { reason: "p0 aynı anda" }),
        ]);
        t.diagnostic(`aynı anda: kilit ${kilit.status} · iade ${iade2.status} · iptal ${iptal.status}`);
        assert.ok(kilit.status < 300 && iade2.status < 300 && iptal.status < 300, `aynı anda üç istek: ${kilit.status} ${iade2.status} ${iptal.status} ${JSON.stringify([kilit.data, iade2.data, iptal.data]).slice(0, 300)}`);
        bastanKurmaAyni(app, "aynı anda");
        // Kilit dururken (30.11) A'nın iadesi iptal; sonra 31.12.
        await okOf("A iade iptal", api.post(`/api/workspace/invoices/${ids.r.A[0]}/cancel`, { reason: "p0 kilit dururken" }));
        bastanKurmaAyni(app, "kilit dururken iade iptali");
        await lockTo(api, "2026-12-31");
        bastanKurmaAyni(app, "iptallerden sonra 31.12");
        // Yedek (kilit 31.12, işaret 31.12) → kilit kaldır → yedeği geri yükle.
        const yedek = (await okOf("yedek", api.post("/api/admin/backups", { scope: "one", companyId: "sirket-001" }))).backups[0].name;
        const yedekHam = ham(store);
        await lockTo(api, "");
        bastanKurmaAyni(app, "yedekten sonra kilit kaldırma");
        await okOf("yedeği geri yükle", api.post("/api/admin/backups/restore", { name: yedek, company: "sirket-001", confirm: "001", password: ADMIN_PASSWORD }));
        t.diagnostic(`yedek ${yedek}`);
        return { ids, yedekHam };
      }).then(async ({ yedekHam }) => {
        await o.acik(async (api, store, app) => {
          t.diagnostic(`geri yüklemeden sonra açılış: ${JSON.stringify(app.context.ownCardRelock || null)}`);
          assert.equal(store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value, "2026-12-31", "geri yüklenen kilit");
          assert.equal(ham(store), yedekHam, "geri yüklenen kartlar yedektekiyle aynı");
          assert.equal(app.context.ownCardRelock?.rebuilt, 0, "işaret yedekle döndü: açılışta kart kurulmaz");
          bastanKurmaAyni(app, "geri yüklemeden sonra");
        });
      });
    } finally {
      o.sil();
    }
  });

  it(`(4) tohumlu rastgele eşdeğerlik (B 159): ${TOHUMLAR.length} tohum × ${ISLEM} işlem — her adımdan sonra artımlı = baştan kurma; ilk tohum 2.5.2'nin gerçek koduyla (para sayıları — P1)`, { timeout: 1_800_000 }, async t => {
    for (const [index, seed] of TOHUMLAR.entries()) {
      const yeni = await rastgele(CURRENT, seed, t);
      assert.ok(yeni.sayac.kilit >= 5, `tohum ${seed}: en az 5 kilit değişimi (${yeni.sayac.kilit})`);
      if (index === 0 && tagCommit(TABAN)) {
        const taban = await rastgele(TABAN, seed, t, { kahin: false });
        assert.deepEqual(yeni.sayac.durumlar, taban.sayac.durumlar, `tohum ${seed}: istek sonuçları 2.5.2 ile aynı`);
        // 2.5.3 P1 (S-DKUD4586E-1 öneri A, S-FARK251-1 = B — BM-SORU-40 / BM-SORU-42): kilitten sonra yazılmış iadenin kestiği taksit artık KAYITTAN (2.5.1'deki gibi) — kartın taksitleri,
        // Toplam'ı ve gecikmiş borç bu ailede 2.5.2'den BİLEREK farklı olabilir (2.5.1 karşılaştırması: test/p1-v251-karsilastirma-253.test.mjs; fark testinin 22 tohumu ana oturumda). Para
        // sayıları (faturanın açığı, cari bakiye) ve istek sonuçları 2.5.2 ile AYNI kalır.
        const para = son => Object.fromEntries(Object.entries(son || {}).map(([key, value]) => [key, key.startsWith("F") ? { acik: value.acik } : { bakiye: value.bakiye }]));
        assert.deepEqual(para(yeni.son), para(taban.son), `tohum ${seed}: son durum (faturanın açığı, bakiye) 2.5.2 (${TABAN}) ile aynı`);
      }
    }
  });
});
