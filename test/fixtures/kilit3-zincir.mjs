// 2.5.2 KİLİT PAKETİ TUR 3 — kilit zinciri ve kilit değişiminden sonra okuma yolları için ORTAK kurgu (test dosyası DEĞİL; test/kilit3-*.test.mjs ve CI dışı
// test/kilit3-olcum.mjs kullanır). Veri programın KENDİ API'sinden (CLAUDE.md test kuralı); kurgu cari kâhininin iki senaryosunun adımlarıyla AYNI (senaryo girdileri
// test/bagimsiz/cari/senaryolar/d75-c5c-kilit-ileri-zincir.json ve d71-c5c-mahsup-kilit-komsular.json — yalnız ADIMLAR okundu; beklenen değerler testlerde ELLE, karar metninden).
// Yalnız v2.5.0'da da olan uçlar kullanılır (eski sürümün gerçek koduyla aynı kurgu koşulabilsin — ders 53 (b)). Bugün 15.01.2027 (sahte saat, akar).
//   T  (S-T4-1'in tohum 11 eşdeğeri): TF 01.12 350,40 (2 × 175,20); tb elle Borç 05.12 1.245,40 vade 19.01.2027; 10.12 iade 175,20 (TF'ye); 15.12 bağsız havale 175,20;
//      TF2 22.12 408,00. Kilit 31.12. 06.01.2027 tahsilat 128,00 TF'ye BAĞLI.
//   F  (EK-2B madde 28 F1 / F2 / F3): FF1 01.11 10.000; 20.11 bağsız 10.000; fb2 elle Borç 05.12 10.000 vade 31.03.2027; kilit; FF3 05.01 10.000; 10.01 tahsilat 10.000 FF1'e BAĞLI.
//   G  (bağsız): GF 01.12 1.000; kilit; 05.01 bağsız 400.
//   MH (Mahsup Et kabul → geriye tarihli bağsız → kilit): MHF1 01.11 10.000; mb elle Borç 05.12 10.000 vade 31.03.2027; MHF3 05.01 10.000; MHA (alış) 06.01 10.000;
//      Mahsup Et MHF1 ↔ MHA 10.000 (07.01 — MHF1 o anda açık, kabul); SONRA 20.11 tarihli bağsız tahsilat 10.000 (geriye tarihli); sonra kilit 31.12.
//   SK (S255 yolu + kilit): SKF 01.12 900; Mevcut Borç kartı KSK 02.12 600 (3 taksit, ilk vade 01.02.2027 — faturanın 600'ünü içine alır); 10.12 bağsız 300; kilit 31.12;
//      SKF2 05.01 300; 10.01 tahsilat 300 SKF'ye BAĞLI.
// Kilit ilk kez 31.12.2026'ya, MH'nin bağsız tahsilatından SONRA ve kilitten sonraki kayıtlardan ÖNCE konur (senaryoların sırası). Sonraki kilit adımlarını test verir.
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price, qty = 1) => ({ name, qty, unitPrice: price, discountRate: 0, vatRate: 0 });
export const K = "2026-12-31";
export const TODAY = "2027-01-15";

/** api: { get, post, put } (unwrap edilmiş yanıt); must(label, promise) → data. Dönüş: kimlikler. */
export async function buildChain({ api, must }) {
  const ids = {};
  const account = async (key, name) => (ids[key] = (await must(key, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-10-01" }))).id);
  const invoice = async (key, body) => {
    const out = await must(key, api.post("/api/workspace/invoices", { payment: pay, force: true, ...body }));
    ids[key] = out.id;
    return out;
  };
  const entry = async (key, party, body) => (ids[key] = (await must(key, api.post(`/api/workspace/accounts/${ids[party]}/entries`, { method: "cash", cashForce: true, similarOk: true, note: key, ...body }))).entryId);
  const lock = value => must(`kilit ${value || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: value, force: true }));
  await account("T", "Tülin Kilit Zinciri");
  await account("F", "Ferda Kilit Zinciri");
  await account("G", "Gül Bağsız Zincir");
  await account("MH", "Mahir Mahsup Sonra Bağsız");
  await account("SK", "Selim S255 Kilit");
  await invoice("FF1", { kind: "sale", accountId: ids.F, issueDate: "2026-11-01", lines: [L("Hizmet", 10000)] });
  await invoice("MHF1", { kind: "sale", accountId: ids.MH, issueDate: "2026-11-01", lines: [L("Hizmet", 10000)] });
  await entry("fp", "F", { kind: "in", amount: "10000", date: "2026-11-20" });
  const tf = await invoice("TF", { kind: "sale", accountId: ids.T, issueDate: "2026-12-01", lines: [L("Hizmet", 175.2, 2)] });
  await invoice("GF", { kind: "sale", accountId: ids.G, issueDate: "2026-12-01", lines: [L("Hizmet", 1000)] });
  await invoice("SKF", { kind: "sale", accountId: ids.SK, issueDate: "2026-12-01", lines: [L("Hizmet", 900)] });
  ids.KSK = (await must("KSK", api.post("/api/workspace/plans", { name: "Selim S255 Kilit", registeredOn: "2026-12-02", total: "600", accountId: ids.SK, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }))).id;
  await entry("tb", "T", { kind: "debt", amount: "1245,40", date: "2026-12-05", dueDate: "2027-01-19", method: undefined, cashForce: undefined });
  await entry("fb2", "F", { kind: "debt", amount: "10000", date: "2026-12-05", dueDate: "2027-03-31", method: undefined, cashForce: undefined });
  await entry("mb", "MH", { kind: "debt", amount: "10000", date: "2026-12-05", dueDate: "2027-03-31", method: undefined, cashForce: undefined });
  ids.TI = (await must("TI", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.TF, issueDate: "2026-12-10", lines: [{ originLineId: tf.lines[0].id, qty: 1 }], payment: {} }))).id;
  await entry("skt", "SK", { kind: "in", amount: "300", date: "2026-12-10" });
  await entry("th", "T", { kind: "in", amount: "175,20", date: "2026-12-15", method: "bank" });
  await invoice("TF2", { kind: "sale", accountId: ids.T, issueDate: "2026-12-22", lines: [L("Hizmet", 408)] });
  await invoice("MHF3", { kind: "sale", accountId: ids.MH, issueDate: "2027-01-05", lines: [L("Hizmet", 10000)] });
  await invoice("MHA", { kind: "purchase", accountId: ids.MH, number: "KZ-A1", issueDate: "2027-01-06", lines: [L("Gider", 10000)] });
  ids.mhm = (await must("mhm", api.post(`/api/workspace/invoices/${ids.MHF1}/offsets`, { counterType: "invoice", counterId: ids.MHA, amount: "10000", date: "2027-01-07", note: "mhm" }))).id || "";
  await entry("mhp", "MH", { kind: "in", amount: "10000", date: "2026-11-20" });
  await lock(K);
  await invoice("FF3", { kind: "sale", accountId: ids.F, issueDate: "2027-01-05", lines: [L("Hizmet", 10000)] });
  await invoice("SKF2", { kind: "sale", accountId: ids.SK, issueDate: "2027-01-05", lines: [L("Hizmet", 300)] });
  await entry("gt", "G", { kind: "in", amount: "400", date: "2027-01-05" });
  await entry("tt", "T", { kind: "in", amount: "128", date: "2027-01-06", invoiceId: ids.TF });
  await entry("ft", "F", { kind: "in", amount: "10000", date: "2027-01-10", invoiceId: ids.FF1 });
  await entry("skb", "SK", { kind: "in", amount: "300", date: "2027-01-10", invoiceId: ids.SKF });
  return ids;
}

const kurus = value => Math.round((Number(value) || 0) * 100);
export const INVOICES = ["TF", "TF2", "FF1", "FF3", "GF", "MHF1", "MHF3", "MHA", "SKF", "SKF2"];
export const ENTRIES = { tb: "T", fb2: "F", mb: "MH" };

/** Programın okuduğu değerler (kuruş): fatura kartı (kendi açık / gösterilen / kartta), faturalar listesi (gösterilen), elle borcun Kalan'ı, cari kartı (bakiye, Gecikmiş Borç),
 *  taksit kartı, takvim (GET /api/workspace/dues) kalemleri, Anlık Durum › Vade Takip satırları. Okunamayan "okunamadı" (ders 4). */
export async function readAll({ api, must, ids }) {
  const out = {};
  for (const name of INVOICES) {
    const d = await must(`fatura ${name}`, api.get(`/api/workspace/invoices/${ids[name]}`));
    out[`fatura:${name}:acik`] = kurus("ownOpen" in d ? d.ownOpen : d.open);
    out[`fatura:${name}:gosterilen`] = kurus(d.open);
    if ("inPlan" in d) out[`fatura:${name}:kartta`] = kurus(d.inPlan);
  }
  const list = await must("faturalar", api.get("/api/workspace/invoices?limit=500"));
  const rows = Array.isArray(list) ? list : list.invoices || list.items || list.rows || [];
  for (const name of INVOICES) {
    const row = rows.find(r => r.id === ids[name]);
    out[`fatura:${name}:liste:gosterilen`] = row ? kurus(row.open) : "satır yok";
  }
  for (const key of ["T", "F", "G", "MH", "SK"]) {
    const d = await must(`cari ${key}`, api.get(`/api/workspace/accounts/${ids[key]}`));
    out[`cari:${key}:bakiye`] = kurus(d.totals?.balance);
    out[`cari:${key}:gecikmis`] = kurus(d.totals?.overdueDebt);
    for (const [entryKey, party] of Object.entries(ENTRIES)) {
      if (party !== key) continue;
      const e = (d.entries || []).find(x => x.id === ids[entryKey]);
      out[`hareket:${entryKey}:kalan`] = e ? kurus(e.remaining) : "yok";
    }
  }
  const card = await must("kart KSK", api.get(`/api/workspace/plans/${ids.KSK}`));
  out["kart:KSK:odenen"] = kurus(card.totals?.paid);
  out["kart:KSK:kalan"] = kurus(card.totals?.remaining);
  (card.items || []).forEach((item, i) => (out[`kart:KSK:taksit${i + 1}:odenen`] = kurus(item.paid)));
  const dues = await must("takvim", api.get("/api/workspace/dues"));
  const items = Array.isArray(dues.items) ? dues.items : [];
  for (const name of INVOICES) {
    const x = items.find(y => y.id === `invoice|${ids[name]}`);
    out[`takvim:fatura:${name}`] = x ? kurus(x.amount) : "yok";
  }
  for (const entryKey of Object.keys(ENTRIES)) {
    const x = items.find(y => y.id === `account|${ids[entryKey]}`);
    out[`takvim:hareket:${entryKey}`] = x ? kurus(x.amount) : "yok";
  }
  const vt = await must("Vade Takip", api.get("/api/workspace/overview/vade-takip?preset=open"));
  const vtRows = Array.isArray(vt.rows) ? vt.rows : [];
  for (const name of INVOICES) {
    const r = vtRows.find(y => JSON.stringify(y).includes(ids[name]));
    out[`vadeTakip:fatura:${name}`] = r ? kurus(r.amount) : "yok";
  }
  for (const entryKey of Object.keys(ENTRIES)) {
    const r = vtRows.find(y => JSON.stringify(y).includes(ids[entryKey]));
    out[`vadeTakip:hareket:${entryKey}`] = r ? kurus(r.amount) : "yok";
  }
  return out;
}

// Karar sayıları (ELLE; test/kilit3-zincir-252.test.mjs başlığındaki gerekçeyle): LOCKED = kilit 31.12 ya da 10.01'e İLERİ (L_b = 31.12), FREE = kilit 30.06'ya GERİ, SK-65 sırası, kaldırılmış.
// MH'de yalnız İKİ okumada (S-K3-1) aynı olan sayılar. Test ve CI dışı test/kilit-v250-sinif.mjs (zincir kipi) okur.
export const LOCKED = {
  "fatura:TF2:acik": 28000, "hareket:tb:kalan": 124540, "cari:T:gecikmis": 28000, "takvim:fatura:TF2": 28000, "takvim:hareket:tb": 124540, "vadeTakip:fatura:TF2": 28000, "vadeTakip:hareket:tb": 124540,
  "fatura:FF3:acik": 0, "hareket:fb2:kalan": 1000000, "cari:F:gecikmis": 0, "takvim:fatura:FF3": "yok", "vadeTakip:fatura:FF3": "yok", "vadeTakip:hareket:fb2": 1000000,
  "fatura:SKF:acik": 60000, "fatura:SKF:gosterilen": 0, "fatura:SKF:kartta": 60000, "fatura:SKF:liste:gosterilen": 0, "kart:KSK:odenen": 0, "kart:KSK:kalan": 60000,
  "kart:KSK:taksit1:odenen": 0, "kart:KSK:taksit2:odenen": 0, "kart:KSK:taksit3:odenen": 0, "fatura:SKF2:acik": 0, "fatura:SKF2:liste:gosterilen": 0, "cari:SK:gecikmis": 0, "takvim:fatura:SKF2": "yok",
  "cari:MH:gecikmis": 0, "takvim:fatura:MHF3": "yok", "hareket:mb:kalan": 1000000,
};
export const FREE = {
  "fatura:TF2:acik": 40800, "hareket:tb:kalan": 111740, "cari:T:gecikmis": 40800, "takvim:fatura:TF2": 40800, "takvim:hareket:tb": 111740, "vadeTakip:fatura:TF2": 40800, "vadeTakip:hareket:tb": 111740,
  "fatura:FF3:acik": 1000000, "hareket:fb2:kalan": 0, "cari:F:gecikmis": 1000000, "takvim:fatura:FF3": 1000000, "vadeTakip:fatura:FF3": 1000000, "vadeTakip:hareket:fb2": "yok",
  "fatura:SKF:acik": 30000, "fatura:SKF:gosterilen": 0, "fatura:SKF:kartta": 30000, "fatura:SKF:liste:gosterilen": 0, "kart:KSK:odenen": 30000, "kart:KSK:kalan": 30000,
  "kart:KSK:taksit1:odenen": 20000, "kart:KSK:taksit2:odenen": 10000, "kart:KSK:taksit3:odenen": 0, "fatura:SKF2:acik": 30000, "fatura:SKF2:liste:gosterilen": 30000, "cari:SK:gecikmis": 30000, "takvim:fatura:SKF2": 30000,
  "cari:MH:gecikmis": 1000000, "takvim:fatura:MHF3": 1000000, "fatura:MHA:acik": 0, "fatura:MHF3:acik": 1000000, "hareket:mb:kalan": 0,
};
export const ALWAYS = { "cari:T:bakiye": 152540, "cari:F:bakiye": 1000000, "cari:MH:bakiye": 1000000, "cari:SK:bakiye": 60000, "cari:G:bakiye": 60000, "fatura:GF:acik": 60000, "cari:G:gecikmis": 60000, "takvim:fatura:GF": 60000 };
