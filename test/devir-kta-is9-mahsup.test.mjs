// 2.5.2 KTA-HAZIR — İş 9 (BM-D4C4-9 = A; d4c4-rapor §16 / §27; BM-KTA-1 (a)(b)): devirli dosyada Mahsup Et'in karşı belgesi devir kalemi (≤K açık faturanın yeni yıldaki kalemi —
// `devir-<yıl>-kalem-inv:<fatura>`, Mahsup penceresinde Borç Yaz / Alacak Yaz satırı) olduğunda yeni yılın faturası KAPANIR (devirli = devirsiz). Kök neden: Mahsup Et satırı karşı belgeyi
// `counter_type = 'entry'` ile saklar; kuyruk fatura sınıfı devir kalemini `inv:` anahtarıyla kurar, `line:` araması onu bulamıyordu (lib/obligation-queue.mjs '0: Mahsup Et').
// KÂHİN (ders 5): programın DEVİRSİZ dosyası (aynı veri, Dönem Kilidi K — devrin kilidiyle aynı) + elle yazılmış sayılar (aşağıda). Veri programın API'sinden (ders 17); devir programın
// KENDİ takaslı devriyle (devirliKur); saat sahte (ders 13); sayılar yanıt gövdesinden ve veri tabanından (ders 3, 12); iki TZ'de koşulur.
// TABANDA BEKLENEN KIRMIZI (t252-d2b): devirli dosyada alış faturası 'Mahsup' sonrası AÇIK kalır (açık 600 / ödenen 0 / kapatan yok) — devirsizde 0 / 600 / [Mahsup 600].
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · 'line:' araması (taban): tam kapamada açık 600 (beklenen 0), kısmide 960 (beklenen 560 → 360), silmeden sonra 960 (beklenen 760), ters yönde 360 (beklenen 0) — her adımda AYRI sayı.
//   · Yalnız fatura tipine ikinci arama ekleyen yanlış yama (counterType 'invoice' dalı): devir kalemi 'entry' → yine 600 — kırmızı.
//   · Yanlış anahtarla ikinci arama (`line:` yeniden): 600 — kırmızı.
//   · Kalemi iki kez düşen kod (kuyrukta mahsup hem 'inv:' hem 'line:' kalemi kapatır): devir kaleminin Mahsup penceresindeki kalanı ayrı yerden (invoices.mjs 'used') okunur, bakiye
//     ve 120 ise defterden — kuyruk kalemi çift düşerse alış faturasının durumu / kapatanları, Alacak Yaşlandırma ve cari kartının gecikmişi devirsizden ayrışır (A–H) — kırmızı.
//     (Açık Faturalar'ın Açık Alacak'ı KTA-HAZIR'da eşitlikten çıkarılmıştı; 2.5.2 KTA-IADE (a) — S-KTAH-1 = A ile eşitliğe GERİ ALINDI: devirli = devirsiz, 1.180.)
//   · Kısmi tutarlar (600 / 400 / 200 / 120 / 360) ve kalanlar (1.200 → 600 → 200 → 0; silmeden sonra 400; S2 300 → 180) birbirinden ayrık; aynı adlı ikinci carinin 600'ü değişmez.
//   · AYIRT EDEMEDİĞİ: düzenli ifadenin gevşemesi ve iki aramanın sırasının ters çevrilmesi EŞDEĞER mutantlardır (olağan satır kimliği hiçbir faturanın kimliği olamaz; devir
//     fatura kalemi yalnız 'inv:' anahtarıyla kuruludur) — rapordaki MUTANT TABLOSU'nda gerekçesiyle.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { hesapMizani } from "./fixtures/devir-d4a9-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

// Sahte saat (ders 13): 15.01.2027 — 05–08.01 faturaları ileri tarihli olmasın (date-future), 10.01 kilidi bugünden önce kalsın.
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };

const YIL = K.slice(0, 4);
const KALEM = id => `devir-${YIL}-kalem-inv:${id}`;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const tracked = [];
after(async () => {
  for (const side of tracked) {
    await side.server.close().catch(() => {});
    if (side.root) removeTestDir(side.root);
  }
});

const fatura = async (s, kind, accountId, day, unitPrice, number) =>
  (await must(`${kind} ${day}`, s.api.post("/api/workspace/invoices", { kind, accountId, number, issueDate: day, lines: [{ name: kind === "sale" ? "Hizmet" : "Malzeme", qty: 1, unitPrice, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id;
/** Fatura sayfası: açık / ödenen / durum / kapatanlar (yanıt gövdesinden). */
async function durum(s, id) {
  const d = await must("fatura", s.api.get(`/api/workspace/invoices/${id}`));
  const inv = d.invoice || d;
  return { acik: inv.open, odenen: inv.paid, durum: inv.payState, kapatan: (inv.closers || d.closers || []).map(row => [row.mode, row.amount]) };
}
/** Mahsup penceresi (sayfası açılan faturanın adayları): ≤K belgenin devirsizde fatura, devirlide devir kalemi satırı olarak karşılığı. */
async function karsi(s, pageId, oldId) {
  const cand = await must("Mahsup adayları", s.api.get(`/api/workspace/invoices/${pageId}/offsets`));
  const inv = cand.invoices.find(row => row.id === oldId);
  if (inv) return { counterType: "invoice", counterId: oldId, kalan: inv.open, etiket: "fatura" };
  const entry = cand.entries.find(row => row.id === KALEM(oldId));
  if (entry) return { counterType: "entry", counterId: entry.id, kalan: entry.left, etiket: entry.label };
  return null;
}
async function mahsup(s, pageId, oldId, amount, date) {
  const counter = await karsi(s, pageId, oldId);
  assert.ok(counter, `Mahsup adayı yok (${oldId})`);
  const r = await s.api.post(`/api/workspace/invoices/${pageId}/offsets`, { counterType: counter.counterType, counterId: counter.counterId, amount: String(amount), date });
  return { status: r.status, code: r.data?.code || "", offsetId: r.data?.offsetId || r.data?.data?.offsetId || "", etiket: counter.etiket };
}
const bakiye = async (s, id) => (await must("Cari Listesi", s.api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.id === id)?.balance;

describe("KTA-HAZIR İş 9 — devirli dosyada Mahsup Et devir kalemiyle yeni yılın faturasını kapatır (devirli = devirsiz)", () => {
  const sides = {};
  const ids = {};
  before(async () => {
    const side = await boot({ now: NOW });
    tracked.push(side);
    const api = side.api;
    const cari = async (name, type) => (await must(name, api.post("/api/workspace/accounts", { name, type }))).id;
    ids.X = await cari("Hem Müşteri Hem Tedarikçi", "customer");
    ids.X2 = await cari("Hem Müşteri Hem Tedarikçi", "customer");
    ids.Y = await cari("Devir Tedarikçisi", "supplier");
    ids.S1 = await fatura(side, "sale", ids.X, "2026-12-10", 1000);
    // Seri numara ↔ tarih sırası (FIS serisinde yeni belge daha eski tarihli olamaz): S3 (12.12) S2'den (15.12) önce.
    ids.S3 = await fatura(side, "sale", ids.X2, "2026-12-12", 500);
    ids.S2 = await fatura(side, "sale", ids.X, "2026-12-15", 250);
    ids.P0 = await fatura(side, "purchase", ids.Y, "2026-12-15", 800, "TDR2026000000901");
    await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    const devirli = await devirliKur(side, { K, now: NOW });
    tracked.push(devirli);
    // Devirsiz eşi: devrin kilidiyle aynı Dönem Kilidi (K).
    await must("Dönem Kilidi K", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    sides.devirsiz = side;
    sides.devirli = devirli;
  });
  const ikisi = async fn => ({ devirsiz: await fn(sides.devirsiz, "devirsiz"), devirli: await fn(sides.devirli, "devirli") });
  const out = {};

  it("ön koşul (ders 3): devirli dosyada ≤K faturalar arşivde (sayfa 404), yerlerinde fatura sınıfı devir kalemi (Borç Yaz / Alacak Yaz satırı)", async () => {
    const kalemler = sides.devirli.server.app.store.all("SELECT id, kind, amount FROM account_entries WHERE id LIKE 'devir-%-kalem-inv:%' ORDER BY id");
    assert.deepEqual(kalemler.map(row => [row.id, row.kind, row.amount]).sort(), [[KALEM(ids.P0), "credit", 960], [KALEM(ids.S1), "debt", 1200], [KALEM(ids.S2), "debt", 300], [KALEM(ids.S3), "debt", 600]].sort());
    assert.equal((await sides.devirli.api.get(`/api/workspace/invoices/${ids.S1}`)).status, 404);
    assert.equal((await sides.devirsiz.api.get(`/api/workspace/invoices/${ids.S1}`)).status, 200);
  });

  it("A — tam kapama: 05.01 alış 600, Mahsup 600 (kalem S1) → alış 0 / 600 / [Mahsup 600]; S1 kalanı 600; bakiye 900; 120 = 1.500", async () => {
    const r = await ikisi(async s => {
      ids[`PA_${s === sides.devirli ? "l" : "s"}`] = await fatura(s, "purchase", ids.X, "2027-01-05", 500, "A-PA");
      const pa = ids[`PA_${s === sides.devirli ? "l" : "s"}`];
      const m = await mahsup(s, pa, ids.S1, 600, "2027-01-05");
      return { kayit: [m.status, m.code], etiket: m.etiket, alis: await durum(s, pa), s1: (await karsi(s, pa, ids.S1))?.kalan, bakiye: await bakiye(s, ids.X), h120: (await hesapMizani(s.api, "2027-01-01", "2027-12-31")).rows["120"]?.balance };
    });
    out.A = r;
    assert.deepEqual(r.devirsiz.etiket, "fatura");
    assert.match(r.devirli.etiket, /^Satış Faturası FIS2026\d{9}$/); // 2.5.8 ET-47 (S-258-13 = A): önceden "Borç Yaz"
    for (const [ad, v] of Object.entries(r)) {
      assert.deepEqual(v.kayit, [200, ""], `${ad} kayıt`);
      assert.equal(v.alis.acik, 0, `${ad}: alış faturası kapanmalı (açık) — ${JSON.stringify(v.alis)}`);
      assert.equal(v.alis.odenen, 600, `${ad}: ödenen`);
      assert.equal(v.alis.kapatan.length, 1, `${ad}: kapatan ${JSON.stringify(v.alis.kapatan)}`);
      assert.equal(v.alis.kapatan[0][1], 600, `${ad}: kapatan tutar`);
      assert.equal(v.s1, 600, `${ad}: S1 kalanı`);
      assert.equal(v.bakiye, 900, `${ad}: bakiye`);
      assert.equal(v.h120, 1500, `${ad}: 120`);
    }
    assert.deepEqual({ ...r.devirli, etiket: "" }, { ...r.devirsiz, etiket: "" }, "devirli = devirsiz");
  });

  it("B — kısmi + ikinci Mahsup: 06.01 alış 960; Mahsup 400 → 560 / 400 (S1 kalanı 200); Mahsup 200 → 360 / 600, S1 tükenir (aday kaybolur), fazlası 409", async () => {
    const r = await ikisi(async (s, ad) => {
      const pb = (ids[`PB_${ad}`] = await fatura(s, "purchase", ids.X, "2027-01-06", 800, "A-PB"));
      const m1 = await mahsup(s, pb, ids.S1, 400, "2027-01-06");
      ids[`PB_off_${ad}`] = m1.offsetId;
      const ara = { alis: await durum(s, pb), s1: (await karsi(s, pb, ids.S1))?.kalan };
      const m2 = await mahsup(s, pb, ids.S1, 200, "2027-01-06");
      const son = { alis: await durum(s, pb), s1: await karsi(s, pb, ids.S1), s2: (await karsi(s, pb, ids.S2))?.kalan };
      const fazla = await s.api.post(`/api/workspace/invoices/${pb}/offsets`, { counterType: ad === "devirli" ? "entry" : "invoice", counterId: ad === "devirli" ? KALEM(ids.S1) : ids.S1, amount: "100", date: "2027-01-06" });
      return { m1: [m1.status, m1.code, Boolean(m1.offsetId)], ara, m2: [m2.status, m2.code], son, fazla: [fazla.status, fazla.data?.code || ""], bakiye: await bakiye(s, ids.X) };
    });
    out.B = r;
    for (const [ad, v] of Object.entries(r)) {
      assert.deepEqual(v.m1, [200, "", true], `${ad} m1`);
      assert.deepEqual([v.ara.alis.acik, v.ara.alis.odenen, v.ara.s1], [560, 400, 200], `${ad} kısmi: ${JSON.stringify(v.ara)}`);
      assert.deepEqual(v.m2, [200, ""], `${ad} m2`);
      assert.deepEqual([v.son.alis.acik, v.son.alis.odenen], [360, 600], `${ad} ikinci: ${JSON.stringify(v.son.alis)}`);
      assert.equal(v.son.s1, null, `${ad}: S1 tükendi — aday kaybolur`);
      assert.equal(v.son.s2, 300, `${ad}: S2 (ikinci devir kalemi) değişmez`);
      assert.deepEqual(v.fazla, [409, "offset-counter-not-open"], `${ad}: tükenen karşı belgeyle mahsup`);
      assert.equal(v.bakiye, -60, `${ad}: bakiye 1.500 − 600 − 960`);
    }
    assert.deepEqual(r.devirli, r.devirsiz);
  });

  it("C — Mahsup satırı silinince alış faturası yeniden açılır: 400'lük satır silinir → 760 / 200; S1 kalanı 400 (aday geri gelir)", async () => {
    const r = await ikisi(async (s, ad) => {
      const pb = ids[`PB_${ad}`];
      const del = await s.api.del(`/api/workspace/invoices/${pb}/offsets/${ids[`PB_off_${ad}`]}`);
      return { sil: del.status, alis: await durum(s, pb), s1: (await karsi(s, pb, ids.S1))?.kalan, bakiye: await bakiye(s, ids.X) };
    });
    out.C = r;
    for (const [ad, v] of Object.entries(r)) {
      assert.equal(v.sil, 200, `${ad} sil`);
      assert.deepEqual([v.alis.acik, v.alis.odenen, v.s1], [760, 200, 400], `${ad}: ${JSON.stringify(v)}`);
      assert.equal(v.bakiye, -60, `${ad}: bakiye değişmez`);
    }
    assert.deepEqual(r.devirli, r.devirsiz);
  });

  it("D — ters yön: ≤K açık ALIŞ (Alacak Yaz kalemi 960) ↔ 07.01 satış 360, Mahsup satış sayfasından → satış 0 / 360; alış kalemi kalanı 600", async () => {
    const r = await ikisi(async (s, ad) => {
      const sy = (ids[`SY_${ad}`] = await fatura(s, "sale", ids.Y, "2027-01-07", 300));
      const m = await mahsup(s, sy, ids.P0, 360, "2027-01-07");
      return { kayit: [m.status, m.code], etiket: m.etiket, satis: await durum(s, sy), p0: (await karsi(s, sy, ids.P0))?.kalan, bakiye: await bakiye(s, ids.Y) };
    });
    out.D = r;
    assert.match(r.devirli.etiket, /^Alış Faturası \S+$/); // 2.5.8 ET-47 (S-258-13 = A): önceden "Alacak Yaz"
    for (const [ad, v] of Object.entries(r)) {
      assert.deepEqual(v.kayit, [200, ""], `${ad} kayıt`);
      assert.deepEqual([v.satis.acik, v.satis.odenen, v.p0], [0, 360, 600], `${ad}: ${JSON.stringify(v)}`);
    }
    assert.deepEqual({ ...r.devirli, etiket: "" }, { ...r.devirsiz, etiket: "" });
  });

  it("E — karşı belgenin sayfası: devirsizde Mahsup ≤K satışın (S2) sayfasından; devirlide S2 arşivde (404) → yeni alışın sayfasından; ikisinde alış 0 / 120, S2 kalanı 180", async () => {
    const r = await ikisi(async (s, ad) => {
      const pc = (ids[`PC_${ad}`] = await fatura(s, "purchase", ids.X, "2027-01-08", 100, "A-PC"));
      let kayit;
      if (ad === "devirsiz") {
        const x = await s.api.post(`/api/workspace/invoices/${ids.S2}/offsets`, { counterType: "invoice", counterId: pc, amount: "120", date: "2027-01-08" });
        kayit = [x.status, x.data?.code || ""];
      } else {
        assert.equal((await s.api.get(`/api/workspace/invoices/${ids.S2}/offsets`)).status, 404, "≤K satış arşivde");
        const m = await mahsup(s, pc, ids.S2, 120, "2027-01-08");
        kayit = [m.status, m.code];
      }
      return { kayit, alis: await durum(s, pc), s2: (await karsi(s, pc, ids.S2))?.kalan };
    });
    out.E = r;
    for (const [ad, v] of Object.entries(r)) {
      assert.deepEqual(v.kayit, [200, ""], `${ad}`);
      assert.deepEqual([v.alis.acik, v.alis.odenen, v.s2], [0, 120, 180], `${ad}: ${JSON.stringify(v)}`);
    }
    assert.deepEqual(r.devirli, r.devirsiz);
  });

  it("F — aynı adlı ikinci cari değişmez: bakiye 600, kalemi / faturası 600 açık, mahsubu yok", async () => {
    const r = await ikisi(async s => ({
      bakiye: await bakiye(s, ids.X2),
      mahsup: s.server.app.store.get("SELECT COUNT(*) AS n FROM invoice_offsets WHERE account_id = ?", ids.X2).n,
    }));
    for (const v of Object.values(r)) assert.deepEqual(v, { bakiye: 600, mahsup: 0 });
  });

  it("G — K+1'de kilit (10.01.2027; KİLİT 4b-3 devir dalı): faturaların durumu değişmez; kilitli Mahsup silinemez", async () => {
    const r = await ikisi(async (s, ad) => {
      const lock = await s.api.put("/api/admin/period-lock", { lockedUntil: "2027-01-10", force: true });
      const pa = ids[`PA_${ad === "devirli" ? "l" : "s"}`];
      const offs = s.server.app.store.get("SELECT id FROM invoice_offsets WHERE invoice_id = ?", pa);
      const del = await s.api.del(`/api/workspace/invoices/${pa}/offsets/${offs.id}`);
      return {
        kilit: lock.status,
        sil: del.status,
        pa: await durum(s, pa),
        pb: await durum(s, ids[`PB_${ad}`]),
        sy: await durum(s, ids[`SY_${ad}`]),
        pc: await durum(s, ids[`PC_${ad}`]),
      };
    });
    out.G = r;
    for (const [ad, v] of Object.entries(r)) {
      assert.equal(v.kilit, 200, `${ad} kilit`);
      assert.equal(v.sil, 409, `${ad}: kilitli dönemdeki Mahsup silinmez`);
      assert.deepEqual([v.pa.acik, v.pa.odenen, v.pb.acik, v.pb.odenen, v.sy.acik, v.sy.odenen, v.pc.acik, v.pc.odenen], [0, 600, 760, 200, 0, 360, 0, 120], `${ad}: ${JSON.stringify(v)}`);
    }
    assert.deepEqual(r.devirli, r.devirsiz);
  });

  it("H — bütünlük (invoice:offset) temiz; Açık Faturalar / Alacak Yaşlandırma özetleri, cari kartı ve 120 devirli = devirsiz (120 = 420)", async () => {
    const r = await ikisi(async (s, ad) => {
      const integrity = await must("Mutabakat Testi", s.api.get("/api/workspace/ledger/integrity"));
      const off = (integrity.checks || []).find(check => check.code === "invoice:offset");
      const acik = await must("Açık Faturalar", s.api.get("/api/workspace/report-center/acik-faturalar"));
      const yas = await must("Alacak Yaşlandırma", s.api.get("/api/workspace/report-center/alacak-yaslandirma"));
      const kart = await must("cari kartı", s.api.get(`/api/workspace/accounts/${ids.X}`));
      const no = row => String(row[1] || "");
      return {
        offsetDenetimi: off ? [off.ok, off.count] : null,
        mutabakat: Boolean(integrity.ok),
        acikOzet: acik.summary,
        acikAlislar: (acik.rows || []).filter(row => /^A-P/.test(no(row))).map(row => [no(row), row[6]]).sort(),
        yaslandirma: yas.summary,
        kart: { bakiye: kart.totals?.balance ?? kart.balance, gecikmis: kart.totals?.overdueDebt ?? null },
        h120: (await hesapMizani(s.api, "2027-01-01", "2027-12-31")).rows["120"]?.balance,
        ad,
      };
    });
    out.H = r;
    for (const [ad, v] of Object.entries(r)) {
      assert.deepEqual(v.offsetDenetimi, [true, 0], `${ad}: invoice:offset`);
      assert.equal(v.mutabakat, true, `${ad}: Mutabakat Testi`);
      assert.deepEqual(v.acikAlislar, [["A-PB", "760,00 TL"]], `${ad}: Açık Faturalar'da yalnız kısmi alış (PA ve PC kapalı)`);
      assert.equal(v.h120, 420, `${ad}: 120`);
    }
    // 2.5.2 KTA-IADE (a) — S-KTAH-1 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula"): devirli Açık Faturalar'da devir satış kalemi, aynı carinin yeni
    // yıldaki açık alış faturasıyla (Mahsup Et olmadan) DÜŞMEZ — devirsizdeki gibi belge bazında kapama. Devirsiz 1.180 (S1 400 + S2 180 + S3 600); taban devirlide 600 idi (kalem Kalan'ı
    // NET görünümden). Eşitlik geri alındı: Açık Faturalar özeti de devirli = devirsiz.
    assert.deepEqual(r.devirsiz.acikOzet, [["Açık Alacak", "1.180,00 TL"], ["Açık Borç", "1.360,00 TL"]], "devirsiz Açık Faturalar özeti");
    assert.deepEqual(r.devirli.acikOzet, r.devirsiz.acikOzet, "Açık Faturalar özeti devirli = devirsiz (S-KTAH-1 = A)");
    const esit = v => ({ ...v, ad: "" });
    assert.deepEqual(esit(r.devirli), esit(r.devirsiz), "devirli = devirsiz");
    console.log(`KTA-IS9 ${JSON.stringify({ tz: process.env.TZ || "", ...out })}`);
  });
});
