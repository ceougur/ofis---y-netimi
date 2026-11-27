// 2.5.1 KİLİT PAKETİ — S-T4-1 = A sınıflarının ORTAK kurgusu (test dosyası DEĞİL; test/kilit-s-t4-1-251.test.mjs ve CI dışı test/kilit-v250-sinif.mjs kullanır).
// Veri programın KENDİ API'sinden (CLAUDE.md test kuralı); beklenen sayılar ELLE, karar metninden (iş listesi D, 27.11 18:16 UTC "önerlerini uygula" — S-T4-1 = A; BAŞ MİMAR OKUMASI:
// "kilitli dönemde bağsız kapanmış kısım" kilit anındaki GERÇEK durumda ölçülür; sonradan kurulan bağ yalnız o anda AÇIK kalan kısmı kapatır, fazlası bağsız gibi vadesi en önce gelen
// açık borca gider). Yalnız v2.5.0'da da olan uçlar kullanılır (eski sürümün gerçek koduyla aynı kurgu — ders 53 (b)). K = 31.12.2026.
//   a  (tohum 11 eşdeğeri — sayılar AYNEN): FIS-1 13.05 350,40 (175,20 + 175,20); FIS-2 01.07 2.673,20 (vade 19.01.2027); 25.07 iade 175,20 (FIS-1'e); 11.08 bağsız 1.603,00; FIS-3 22.11 408,00
//      (vade 22.12). Kilit K. 06.01.2027 tahsilat 128,00 FIS-1'e BAĞLI. A: açık 280,00 (22.12) + 1.245,40 (19.01); 10.01'de gecikmiş 280,00; bakiye 1.525,40.
//   b  (iadesiz aynı biçim): G-1 13.05 500; G-2 01.07 1.000 (vade 19.01.2027); 11.08 bağsız 700; G-3 22.11 300 (vade 22.12). Kilit. 06.01 128,00 G-1'e bağlı. A: 172,00 + 800,00; gecikmiş 172,00.
//   cb (kısmi, bağ açık kısımdan BÜYÜK): F 01.05 400 (100 + 300); F2 01.06 1.000 (vade 01.02.2027); 05.06 iade 100 (F'ye); 15.06 bağsız 250; F3 01.11 300 (vade 01.12). Kilit anında F'nin
//      açığı 50. 06.01 150 F'ye bağlı. A: bağ F'de 50, 100 bağsız → F3 → açık F3 200 + F2 1.000; 10.01'de gecikmiş 200; bakiye 1.200.
//   ck (kısmi, bağ açık kısımdan KÜÇÜK): aynı, bağ 30. A: F 20 + F3 300 + F2 1.000; gecikmiş 320; bakiye 1.320.
//   c2 (kısmi, aynı faturaya iki bağ — toplamları kilit anındaki açığı aşar): ck ile aynı belgeler; 06.01 iki bağlı tahsilat 30 + 30. A: bağlar F'de birlikte 50 (ilk 30, ikinci 20),
//      ikincinin 10'u bağsız → F3 → açık F3 290 + F2 1.000; gecikmiş 290; bakiye 1.290.
//   d  (Mahsup Et — ana belge kilitli dönemde): S 01.05 400 (100 + 300); 05.06 iade 100; 15.06 bağsız 250 (kilit anında açık 50); S3 01.11 300 (vade 01.12). Kilit. 08.01.2027 alış P 150;
//      mahsup S ↔ P 50 (S'nin kartından; programın üst sınırı açık tutar). A: S kapanır; NET görünümde P'nin kalan 100'ü S3'e (karar (5)) → S3 200 açık; bakiye 200.
//   e  (ödenecek yönü — a'nın aynası): AL-1 13.05 350,40; AL-2 01.07 2.673,20 (vade 19.01.2027); 25.07 alış iadesi 175,20; 11.08 bağsız Ödeme 1.603,00; AL-3 22.11 408,00 (vade 22.12).
//      Kilit. 06.01 Ödeme 128,00 AL-1'e bağlı. A: ödenecek 280,00 (22.12) + 1.245,40 (19.01); bakiye −1.525,40.
//   e2 (ödenecek yönü, iadesiz — b'nin aynası): AL-F1 13.05 500; AL-F2 01.07 1.000 (vade 19.01.2027); 11.08 bağsız Ödeme 700; AL-F3 22.11 300 (vade 22.12). Kilit. 06.01 Ödeme 128,00 AL-F1'e
//      bağlı. A: ödenecek 172,00 (22.12) + 800,00 (19.01); bakiye −972,00.
//   z  (boş: kilitli dönemde hiç kapanmamış fatura): F 01.05 300; kilit; 06.01 100 F'ye bağlı. A: bağın tamamı faturaya (kilit anındaki açık 300) → F 200; gecikmiş 200; bakiye 200.
//   g  (aynı gün iki bağ): a ile aynı, 06.01'de iki bağlı tahsilat 64,00 + 64,00. A: a ile aynı sayılar.
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
export const K = "2026-12-31";
export const CLASSES = ["a", "b", "cb", "ck", "c2", "d", "e", "e2", "g", "z"];

/** api: { get, post, put } (unwrap edilmiş yanıt); must(label, promise) → data; clock(iso) sahte saati kurar. lock: false → kilit konmaz (kilitsiz eşdeğer). */
export async function buildClasses({ api, must, clock, lock = true }) {
  const ids = {};
  const account = async (key, type = "customer") => (ids[key] = (await must(key, api.post("/api/workspace/accounts", { name: `Kilit Sınıf ${key.toUpperCase()}`, type }))).id);
  const invoice = async (key, body) => {
    const out = await must(key, api.post("/api/workspace/invoices", { payment: body.dueDate ? { ...pay, dueDate: body.dueDate } : pay, force: true, ...body, dueDate: undefined }));
    ids[key] = out.id;
    return out;
  };
  const entry = async (key, party, body) => (ids[key] = (await must(key, api.post(`/api/workspace/accounts/${ids[party]}/entries`, body))).entryId);
  const ret = (key, kind, original, issueDate, line) => must(key, api.post("/api/workspace/invoices", { kind, originalId: ids[original], issueDate, lines: [{ originLineId: line, qty: 1 }], payment: {} })).then(out => (ids[key] = out.id));
  clock("2027-01-05T10:00:00+03:00");
  for (const key of ["a", "b", "cb", "ck", "c2", "d", "g", "z"]) await account(key);
  await account("e", "supplier");
  await account("e2", "supplier");
  // ---- ≤K (tarih sırasıyla) ----
  const cb = await invoice("cb_f", { kind: "sale", accountId: ids.cb, issueDate: "2026-05-01", lines: [L("Hizmet A", 100), L("Hizmet B", 300)] });
  const ck = await invoice("ck_f", { kind: "sale", accountId: ids.ck, issueDate: "2026-05-01", lines: [L("Hizmet A", 100), L("Hizmet B", 300)] });
  const c2 = await invoice("c2_f", { kind: "sale", accountId: ids.c2, issueDate: "2026-05-01", lines: [L("Hizmet A", 100), L("Hizmet B", 300)] });
  await invoice("z_f", { kind: "sale", accountId: ids.z, issueDate: "2026-05-01", lines: [L("Hizmet", 300)] });
  const ds = await invoice("d_s", { kind: "sale", accountId: ids.d, issueDate: "2026-05-01", lines: [L("Hizmet A", 100), L("Hizmet B", 300)] });
  const a1 = await invoice("a_f1", { kind: "sale", accountId: ids.a, issueDate: "2026-05-13", lines: [L("Hizmet A", 175.2), L("Hizmet B", 175.2)] });
  const g1 = await invoice("g_f1", { kind: "sale", accountId: ids.g, issueDate: "2026-05-13", lines: [L("Hizmet A", 175.2), L("Hizmet B", 175.2)] });
  await invoice("b_g1", { kind: "sale", accountId: ids.b, issueDate: "2026-05-13", lines: [L("Hizmet", 500)] });
  const e1 = await invoice("e_p1", { kind: "purchase", accountId: ids.e, number: "AL-E1", issueDate: "2026-05-13", lines: [L("Malzeme A", 175.2), L("Malzeme B", 175.2)] });
  await invoice("e2_p1", { kind: "purchase", accountId: ids.e2, number: "AL-F1", issueDate: "2026-05-13", lines: [L("Malzeme", 500)] });
  await invoice("cb_f2", { kind: "sale", accountId: ids.cb, issueDate: "2026-06-01", lines: [L("Hizmet", 1000)], dueDate: "2027-02-01" });
  await invoice("ck_f2", { kind: "sale", accountId: ids.ck, issueDate: "2026-06-01", lines: [L("Hizmet", 1000)], dueDate: "2027-02-01" });
  await invoice("c2_f2", { kind: "sale", accountId: ids.c2, issueDate: "2026-06-01", lines: [L("Hizmet", 1000)], dueDate: "2027-02-01" });
  await ret("cb_r", "sale_return", "cb_f", "2026-06-05", cb.lines[0].id);
  await ret("ck_r", "sale_return", "ck_f", "2026-06-05", ck.lines[0].id);
  await ret("c2_r", "sale_return", "c2_f", "2026-06-05", c2.lines[0].id);
  await ret("d_r", "sale_return", "d_s", "2026-06-05", ds.lines[0].id);
  await entry("cb_h", "cb", { kind: "in", amount: "250", date: "2026-06-15", note: "Havale" });
  await entry("ck_h", "ck", { kind: "in", amount: "250", date: "2026-06-15", note: "Havale" });
  await entry("c2_h", "c2", { kind: "in", amount: "250", date: "2026-06-15", note: "Havale" });
  await entry("d_h", "d", { kind: "in", amount: "250", date: "2026-06-15", note: "Havale" });
  await invoice("a_f2", { kind: "sale", accountId: ids.a, issueDate: "2026-07-01", lines: [L("Hizmet", 2673.2)], dueDate: "2027-01-19" });
  await invoice("g_f2", { kind: "sale", accountId: ids.g, issueDate: "2026-07-01", lines: [L("Hizmet", 2673.2)], dueDate: "2027-01-19" });
  await invoice("b_g2", { kind: "sale", accountId: ids.b, issueDate: "2026-07-01", lines: [L("Hizmet", 1000)], dueDate: "2027-01-19" });
  await invoice("e_p2", { kind: "purchase", accountId: ids.e, number: "AL-E2", issueDate: "2026-07-01", lines: [L("Malzeme", 2673.2)], dueDate: "2027-01-19" });
  await invoice("e2_p2", { kind: "purchase", accountId: ids.e2, number: "AL-F2", issueDate: "2026-07-01", lines: [L("Malzeme", 1000)], dueDate: "2027-01-19" });
  await ret("a_r", "sale_return", "a_f1", "2026-07-25", a1.lines[0].id);
  await ret("g_r", "sale_return", "g_f1", "2026-07-25", g1.lines[0].id);
  await ret("e_r", "purchase_return", "e_p1", "2026-07-25", e1.lines[0].id);
  await entry("a_h", "a", { kind: "in", amount: "1603", date: "2026-08-11", note: "Havale" });
  await entry("g_h", "g", { kind: "in", amount: "1603", date: "2026-08-11", note: "Havale" });
  await entry("b_h", "b", { kind: "in", amount: "700", date: "2026-08-11", note: "Havale" });
  await entry("e_h", "e", { kind: "out", amount: "1603", date: "2026-08-11", note: "Havale" });
  await entry("e2_h", "e2", { kind: "out", amount: "700", date: "2026-08-11", note: "Havale" });
  await invoice("cb_f3", { kind: "sale", accountId: ids.cb, issueDate: "2026-11-01", lines: [L("Hizmet", 300)], dueDate: "2026-12-01" });
  await invoice("ck_f3", { kind: "sale", accountId: ids.ck, issueDate: "2026-11-01", lines: [L("Hizmet", 300)], dueDate: "2026-12-01" });
  await invoice("c2_f3", { kind: "sale", accountId: ids.c2, issueDate: "2026-11-01", lines: [L("Hizmet", 300)], dueDate: "2026-12-01" });
  await invoice("d_s3", { kind: "sale", accountId: ids.d, issueDate: "2026-11-01", lines: [L("Hizmet", 300)], dueDate: "2026-12-01" });
  await invoice("a_f3", { kind: "sale", accountId: ids.a, issueDate: "2026-11-22", lines: [L("Hizmet", 408)], dueDate: "2026-12-22" });
  await invoice("g_f3", { kind: "sale", accountId: ids.g, issueDate: "2026-11-22", lines: [L("Hizmet", 408)], dueDate: "2026-12-22" });
  await invoice("b_g3", { kind: "sale", accountId: ids.b, issueDate: "2026-11-22", lines: [L("Hizmet", 300)], dueDate: "2026-12-22" });
  await invoice("e_p3", { kind: "purchase", accountId: ids.e, number: "AL-E3", issueDate: "2026-11-22", lines: [L("Malzeme", 408)], dueDate: "2026-12-22" });
  await invoice("e2_p3", { kind: "purchase", accountId: ids.e2, number: "AL-F3", issueDate: "2026-11-22", lines: [L("Malzeme", 300)], dueDate: "2026-12-22" });
  // ---- Dönem Kilidi K ----
  if (lock) {
    clock("2027-01-05T11:00:00+03:00");
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: K }));
  }
  // ---- >K (kilitten sonra) ----
  clock("2027-01-06T12:00:00+03:00");
  await entry("a_b", "a", { kind: "in", amount: "128", date: "2027-01-06", note: "Bağlı", invoiceId: ids.a_f1 });
  await entry("b_b", "b", { kind: "in", amount: "128", date: "2027-01-06", note: "Bağlı", invoiceId: ids.b_g1 });
  await entry("cb_b", "cb", { kind: "in", amount: "150", date: "2027-01-06", note: "Bağlı", invoiceId: ids.cb_f });
  await entry("ck_b", "ck", { kind: "in", amount: "30", date: "2027-01-06", note: "Bağlı", invoiceId: ids.ck_f });
  await entry("c2_b1", "c2", { kind: "in", amount: "30", date: "2027-01-06", note: "Bağlı 1", invoiceId: ids.c2_f });
  await entry("c2_b2", "c2", { kind: "in", amount: "30", date: "2027-01-06", note: "Bağlı 2", invoiceId: ids.c2_f, similarOk: true });
  await entry("z_b", "z", { kind: "in", amount: "100", date: "2027-01-06", note: "Bağlı", invoiceId: ids.z_f });
  await entry("e_b", "e", { kind: "out", amount: "128", date: "2027-01-06", note: "Bağlı", invoiceId: ids.e_p1 });
  await entry("e2_b", "e2", { kind: "out", amount: "128", date: "2027-01-06", note: "Bağlı", invoiceId: ids.e2_p1 });
  await entry("g_b1", "g", { kind: "in", amount: "64", date: "2027-01-06", note: "Bağlı 1", invoiceId: ids.g_f1 });
  await entry("g_b2", "g", { kind: "in", amount: "64", date: "2027-01-06", note: "Bağlı 2", invoiceId: ids.g_f1, similarOk: true });
  clock("2027-01-08T12:00:00+03:00");
  await invoice("d_p", { kind: "purchase", accountId: ids.d, number: "AL-D", issueDate: "2027-01-08", lines: [L("Malzeme", 150)] });
  ids.d_off = (await must("d mahsup", api.post(`/api/workspace/invoices/${ids.d_s}/offsets`, { counterType: "invoice", counterId: ids.d_p, amount: "50", date: "2027-01-08" })))?.id || "";
  clock("2027-01-10T12:00:00+03:00");
  return ids;
}

/** Programın KENDİ tek borç sırasıyla (verilen kökün modülleri) bir carinin görünümü: açık kalemler [ad, yön, vade, kuruş], gecikmiş(gün), bakiye, faturanın kapatanları. */
export function viewOf({ store, input, buildObligations, ids, key, day = "2027-01-10", invoiceKey = "" }) {
  const nameOf = id => Object.entries(ids).find(([name, value]) => value === id && !CLASSES.includes(name))?.[0] || id;
  const r = buildObligations(input.accountInput(ids[key], day));
  const items = r.items
    .filter(item => item.remaining > 0.005)
    .map(item => [item.invoiceId ? nameOf(item.invoiceId) : `${item.kind}:${nameOf(item.lineId)}`, item.side, item.vade, Math.round(item.remaining * 100)]);
  const balance = r.items.reduce((sum, item) => sum + Math.round(item.remaining * 100) * (item.side === "receivable" ? 1 : -1), 0);
  const closers = invoiceKey ? (r.invoices.get(ids[invoiceKey])?.closers || []).map(c => [c.mode || c.label || "", Math.round((c.amount || 0) * 100)]) : [];
  return { items, overdue: Math.round(r.overdue(day).amount * 100), balance, closers, open: invoiceKey ? Math.round((r.invoices.get(ids[invoiceKey])?.open || 0) * 100) : null, store: Boolean(store) };
}

/** Karar metninden ELLE yazılmış beklenenler (S-T4-1 = A; kuruş). items: [ad, yön, vade, kuruş] vade sırasıyla. */
export const EXPECTED = {
  a: { items: [["a_f3", "receivable", "2026-12-22", 28000], ["a_f2", "receivable", "2027-01-19", 124540]], overdue: 28000, balance: 152540 },
  b: { items: [["b_g3", "receivable", "2026-12-22", 17200], ["b_g2", "receivable", "2027-01-19", 80000]], overdue: 17200, balance: 97200 },
  cb: { items: [["cb_f3", "receivable", "2026-12-01", 20000], ["cb_f2", "receivable", "2027-02-01", 100000]], overdue: 20000, balance: 120000 },
  ck: { items: [["ck_f", "receivable", "2026-05-01", 2000], ["ck_f3", "receivable", "2026-12-01", 30000], ["ck_f2", "receivable", "2027-02-01", 100000]], overdue: 32000, balance: 132000 },
  c2: { items: [["c2_f3", "receivable", "2026-12-01", 29000], ["c2_f2", "receivable", "2027-02-01", 100000]], overdue: 29000, balance: 129000 },
  d: { items: [["d_s3", "receivable", "2026-12-01", 20000]], overdue: 20000, balance: 20000 },
  e: { items: [["e_p3", "payable", "2026-12-22", 28000], ["e_p2", "payable", "2027-01-19", 124540]], overdue: 0, balance: -152540 },
  e2: { items: [["e2_p3", "payable", "2026-12-22", 17200], ["e2_p2", "payable", "2027-01-19", 80000]], overdue: 0, balance: -97200 },
  z: { items: [["z_f", "receivable", "2026-05-01", 20000]], overdue: 20000, balance: 20000 },
  g: { items: [["g_f3", "receivable", "2026-12-22", 28000], ["g_f2", "receivable", "2027-01-19", 124540]], overdue: 28000, balance: 152540 },
};

/**
 * (f) S-KD3-1 = a (27.11 22:43 UTC; kullanıcının 20:26 yetkisiyle öneri): POS tahsilatı kilitli dönemde, kısmi POS iadesi kilitten SONRA → kilitli dönem DEĞİŞMEZ, iade ayrı kalem (vade = iade
 * günü). Örnek (kararın sayıları): F1 500 (vade 15.12), 28.12 POS tahsilatı 500, 31.12 kilit, 02.01 iade 10 → 02.01'de gecikmiş 0, 03.01'de 10. P: banka-220-pos-ortak.mjs (kökün kendi
 * yardımcıları). tahsilat: "500" / "300" (kısmi); bagli: tahsilat faturaya bağlı mı. Dönüş { party, invoice }.
 */
export async function buildPos({ P, api, clock, lock = true, tahsilat = "500", bagli = false }) {
  clock("2026-12-01T10:00:00+03:00");
  const acc = await P.openAcceptanceAccounts(api);
  const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
  const party = await P.must("cari", api.post("/api/workspace/accounts", { name: "POS İade Carisi", type: "customer" }));
  const f1 = await P.must("F1", api.post("/api/workspace/invoices", { kind: "sale", accountId: party.id, issueDate: "2026-12-01", lines: [L("Hizmet", 500)], payment: { ...pay, dueDate: "2026-12-15" }, force: true }));
  clock("2026-12-28T10:00:00+03:00");
  await P.must("POS tahsilatı", api.post(`/api/workspace/accounts/${party.id}/entries`, { kind: "in", method: "card", amount: tahsilat, date: "2026-12-28", posId: pos.id, note: "POS", ...(bagli ? { invoiceId: f1.id } : {}) }));
  clock("2027-01-02T09:00:00+03:00");
  if (lock) await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  clock("2027-01-02T10:00:00+03:00");
  const sale = (await P.salesOf(api, "?kind=sale&status=")).find(row => row.party?.id === party.id);
  await P.must("POS iadesi", api.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount: "10", date: "2027-01-02", note: "Kısmi iade" }));
  return { party: party.id, invoice: f1.id };
}
