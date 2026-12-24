// 2.5.4 oh (a) — Ödeme Hatırlatma'nın TUTARI, VADESİ ve KİMİ: cari kartındaki Gecikmiş Borç (KULLANICI KARARI 22.11 ve 27.11.2026 "ÖNERİLERİNİ UYGULA"; kapsam OH-1 = TAM, 22.12.2026).
// Kararlar (metinleri docs/devir/C5C-ILKE-TASLAK.md): 1.1, 1.2, S-C5C-1/2/3 = A, S93, S7, S7-a, S17, S52, S72, S73, SK-56, S220, OH-3 = A. Hücre adları: docs/devir/2.5.4-DEVAM/oh-tasarim.md §4 ve
// oh-curutme.md §3.
// DERS 59 — veri, yanlış kodların HER BİRİNDE başka sonuç versin diye seçildi:
//   H1 fatura 900 / 20.09: yalnız taksite bakan (eski kod) → elenir. H2 kart 2×300 (05.09, 05.10) + fatura 500 (30.08) → 1.100 / 30.08: vadeyi karttan alan 05.09, tutarı karttan alan 600.
//   H3 900'ün 350'si ödenmiş → 550: belge tutarını yazan 900. H5 kapalı kart 600: kapalıyı atlayan elenir, iki kez sayan 1.200. H6 vade bugün → elenir: "<=" gider.
//   H7 dün 750 + bugün 120 (vadesiz) → 750 / 07.10: bugünkünü sayan 870. H8 tedarikçi avansı 1.000: yalnız tutarı değiştiren yama GÖNDERİR. H9 Diğer türü 300 gider: yalnız Müşteri diyen eler.
//   H10 300 (05.08, şüpheli) + 600 (05.09): şüpheliyi yazan 900, vadesini sayan 05.08. H11 söz günü bugün → elenir ("> gün" diyen gönderir), dün → gider. H12 sözlü 300 ödendi, 200 / 20.09 kaldı →
//   gider: sözü cari üzerinde saklayan eler. E5 şüphelisi kapanmış: kayıt SAYISINA bakan eler. E7 300 şüpheli + 600 − 400 → 200: sınırlamayan 600.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { OFFICE, SOZ, SUPHELI, TODAY, URLS, bootOH } from "./odeme-hatirlatma-254-ortak.mjs";

const tl = value => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} TL`;
const gun = iso => iso.split("-").reverse().join(".");

describe("2.5.4 oh (a) — tutar, vade ve eleme sırası", () => {
  let oh;
  let ctx;
  const c = {};
  // anahtar → [tutar, vade] (gider) ya da eleme nedeni; bakiye ayrıca.
  const BEKLENEN = {
    H1: [900, "2026-09-20", 900],
    H2: [1100, "2026-08-30", 1100],
    H3: [550, "2026-09-20", 550],
    H4: [500, "2026-10-01", 500],
    H5: [600, "2026-09-05", 600],
    H6: "Gecikmiş Borç Yok",
    H7: [750, "2026-10-07", 870],
    H8: "Tedarikçi",
    H9: [300, "2026-09-20", 300],
    H10: SUPHELI,
    H11bugun: SOZ,
    H11dun: [700, "2026-09-20", 700],
    H12: [200, "2026-09-20", 200],
    E5cikar: [900, "2026-08-05", 900],
    E5degersiz: [600, "2026-09-05", 600],
    E8: SUPHELI,
    alacakli: "Gecikmiş Borç Yok",
    borcsuz: "Gecikmiş Borç Yok",
    sozluTedarikci: "Tedarikçi",
  };
  before(async () => {
    oh = await bootOH();
    ctx = oh.ctx;
    c.H1 = await oh.cari("H1 Yalnız Fatura");
    await oh.fatura(c.H1, 900, { vade: "2026-09-20" });
    c.H2 = await oh.cari("H2 Kart ve Fatura");
    await oh.fatura(c.H2, 600, { taksit: { count: 2, firstDue: "2026-09-05" } });
    await oh.fatura(c.H2, 500, { vade: "2026-08-30" });
    c.H3 = await oh.cari("H3 Kısmen Ödenmiş");
    await oh.fatura(c.H3, 900, { vade: "2026-09-20" });
    await oh.odeme(c.H3, 350);
    c.H4 = await oh.cari("H4 Borç Yaz");
    await oh.borc(c.H4, 500, { vade: "2026-10-01" });
    c.H5 = await oh.cari("H5 Borçta Kalsın");
    const f5 = await oh.fatura(c.H5, 600, { taksit: { count: 2, firstDue: "2026-09-05" } });
    await oh.must("Kartı Kapat", ctx.api.put(`/api/workspace/plans/${f5.planId || f5.plan?.id}`, { status: "closed", closeRemaining: 600 }));
    c.H6 = await oh.cari("H6 Vadesi Bugün");
    await oh.fatura(c.H6, 600, { vade: TODAY });
    c.H8 = await oh.cari("H8 Tedarikçi Avansı", { type: "supplier" });
    await oh.entry(c.H8, { kind: "out", amount: 1000, date: "2026-10-07", method: "cash" });
    c.H9 = await oh.cari("H9 Diğer Türü", { type: "other" });
    await oh.borc(c.H9, 300, { vade: "2026-09-20" });
    for (const [key, name] of [["H10", "H10 Şüpheli"], ["E5cikar", "E5 Şüpheliden Çıkarılmış"], ["E5degersiz", "E5 Değersiz Yazılmış"]]) {
      c[key] = await oh.cari(name);
      await oh.borc(c[key], 300, { vade: "2026-08-05" });
      await oh.borc(c[key], 600, { vade: "2026-09-05" });
      await oh.supheli(c[key], 300);
    }
    await oh.supheliCikar(c.E5cikar);
    await oh.degersiz(c.E5degersiz, 300);
    c.H11bugun = await oh.cari("H11 Söz Günü Bugün");
    await oh.borc(c.H11bugun, 700, { vade: "2026-09-20", soz: TODAY });
    c.H11dun = await oh.cari("H11 Söz Dün Geçti");
    await oh.borc(c.H11dun, 700, { vade: "2026-09-20", soz: "2026-10-07" });
    c.H12 = await oh.cari("H12 Sözlü Kalem Ödendi");
    await oh.borc(c.H12, 300, { vade: "2026-09-10", soz: "2026-10-20" });
    await oh.borc(c.H12, 200, { vade: "2026-09-20" });
    await oh.odeme(c.H12, 300);
    c.E8 = await oh.cari("E8 Şüpheli ve Sözlü");
    await oh.borc(c.E8, 300, { vade: "2026-08-05" });
    await oh.borc(c.E8, 600, { vade: "2026-09-05", soz: "2026-10-20" });
    await oh.supheli(c.E8, 300);
    c.alacakli = await oh.cari("Bize Alacaklı");
    await oh.borc(c.alacakli, 600, { vade: "2026-09-05" });
    await oh.odeme(c.alacakli, 700);
    c.borcsuz = await oh.cari("Borçsuz");
    c.sozluTedarikci = await oh.cari("Sözlü Tedarikçi", { type: "supplier" });
    await oh.borc(c.sozluTedarikci, 400, { vade: "2026-09-05", soz: "2026-10-20" });
    // Fatura serisi tarih sırası ister: en yeni belgeler en sonda.
    c.H7 = await oh.cari("H7 Vadesiz Dün ve Bugün");
    await oh.fatura(c.H7, 750, { date: "2026-10-07" });
    await oh.fatura(c.H7, 120, { date: TODAY });
  });
  after(async () => ctx?.close());

  it("önizleme: gidecek kişiler ve TEK eleme nedeni (sıra: Tedarikçi → Şüpheli → Söz → Gecikmiş Borç Yok); Elenenler sayıları", async () => {
    const p = await oh.onizle(Object.values(c));
    const skip = Object.fromEntries(Object.entries(c).map(([key, item]) => [key, p.people.find(row => row.id === item.id).skip]));
    assert.deepEqual(skip, Object.fromEntries(Object.entries(BEKLENEN).map(([key, value]) => [key, Array.isArray(value) ? "" : value])));
    assert.deepEqual(p.skipped, { "Tedarikçi": 2, [SUPHELI]: 2, [SOZ]: 1, "Gecikmiş Borç Yok": 3 });
    assert.equal(p.sendable, 11);
    const etiket = key => p.people.find(row => row.id === c[key].id).labels;
    assert.deepEqual([etiket("H10"), etiket("H11bugun"), etiket("E8"), etiket("H1"), etiket("E5degersiz")], [[SUPHELI], [SOZ], [SUPHELI, SOZ], undefined, undefined], "o an geçerli bütün etiketler");
  });

  it("gönderim: {{3}} en eski gecikmiş vade, {{4}} Gecikmiş Borç, {{5}} bütün bakiye; elenene ileti yok; ileti = cari kartı (değişmez kural)", async () => {
    const opened = await oh.ac(Object.values(c));
    await ctx.drain();
    for (const [key, expected] of Object.entries(BEKLENEN)) {
      const job = await oh.is(opened.batch.id, c[key]);
      if (!Array.isArray(expected)) {
        assert.deepEqual([job.state, job.reason, oh.giden(c[key])], ["skipped", expected, []], key);
        continue;
      }
      const [amount, due, balance] = expected;
      assert.deepEqual(oh.giden(c[key]), [[gun(due), tl(amount), `${tl(balance)} (Borçlu)`]], key);
      const { totals } = await oh.kart(c[key]);
      assert.deepEqual([totals.overdueDebt, totals.overdueSince, totals.balance], [amount, due, balance], `${key}: cari kartının Gecikmiş Borç'u, en eski vadesi, bakiyesi`);
      assert.deepEqual(job.params.slice(0, 2), [c[key].name, OFFICE], `${key}: değişkenler`);
    }
  });

  it("E7 / S17 — şüphesiz gecikmiş, şüpheli hariç net borçla sınırlı: 300 şüpheli + 600 gecikmiş − 400 normal cariye işlenen tahsilat → 200", async () => {
    const x = await oh.cari("E7 Net Borç Sınırı");
    await oh.borc(x, 300, { vade: "2026-08-05" });
    await oh.borc(x, 600, { vade: "2026-09-05" });
    await oh.supheli(x, 300);
    await oh.odeme(x, 400, TODAY, { doubtfulSkip: true }); // "Normal Cari Hesaba İşle": şüpheli kayıt 300 olarak açık kalır
    const row = await oh.kisi(x, { manual: [{ id: x.id, labels: [SUPHELI] }] });
    assert.deepEqual([row.skip, row.manual], ["", true]);
    await oh.ac([x], { manual: [{ id: x.id, labels: [SUPHELI] }] });
    await ctx.drain();
    assert.deepEqual(oh.giden(x), [["05.09.2026", "200,00 TL", "500,00 TL (Borçlu)"]]);
  });

  it("E11 — aynı telefonlu iki cari ayrı ileti alır (ilke 9.1, bugünkü kural)", async () => {
    const a = await oh.cari("E11 Birinci", { phone: "0500 199 00 01" });
    const b = await oh.cari("E11 İkinci", { phone: "0500 199 00 01" });
    await oh.borc(a, 110, { vade: "2026-09-20" });
    await oh.borc(b, 220, { vade: "2026-09-21" });
    await oh.ac([a, b]);
    await ctx.drain();
    assert.deepEqual(oh.giden(a), [["20.09.2026", "110,00 TL", "110,00 TL (Borçlu)"], ["21.09.2026", "220,00 TL", "220,00 TL (Borçlu)"]]);
  });

  it("okunamayan Gecikmiş Borç 'borç yok' sayılmaz: yalnız o kişi 'Gecikmiş Borç Okunamadı'; öbürleri etkilenmez (önizleme ve gönderim anı)", async () => {
    const a = await oh.cari("Okunamayan");
    const b = await oh.cari("Okunan");
    for (const x of [a, b]) await oh.borc(x, 250, { vade: "2026-09-20" });
    const service = ctx.server.app.context.accounts;
    const { waFacts, detail } = service;
    const strip = (id, value) => (id === a.id ? { ...value, totals: Object.fromEntries(Object.entries(value.totals).filter(([key]) => !/^(overdue|reminder)/.test(key))) } : value);
    service.waFacts = (id, user) => strip(id, waFacts(id, user));
    try {
      const p = await oh.onizle([a, b]);
      assert.deepEqual([p.people.map(row => row.skip), p.skipped], [["Gecikmiş Borç Okunamadı", ""], { "Gecikmiş Borç Okunamadı": 1 }]);
      service.waFacts = waFacts;
      const opened = await oh.ac([a, b]);
      service.detail = (id, user, options) => strip(id, detail(id, user, options));
      await ctx.drain();
      assert.deepEqual((await oh.isler(opened.batch.id)).map(job => [job.state, job.reason]), [["skipped", "Gecikmiş Borç Okunamadı"], ["accepted", ""]]);
    } finally {
      Object.assign(service, { waFacts, detail });
    }
  });

  it("elle (wa.me) metin: 'Vadesi geçen: N kalem, X TL' aynı kaynaktan; tedarikçide satır yok (OH-3 = A), icradaki ve söz vermiş müşteride var", async () => {
    const list = [c.H2, c.H10, c.H11bugun, c.H8, c.H6];
    const r = await oh.must("kişi listesi", ctx.api.post("/api/workspace/whatsapp/targets", { ids: list.map(x => x.id), kind: "statement", preset: "all" }));
    const satir = x => r.recipients.find(row => row.id === x.id).statement.split("\n").filter(line => line.startsWith("Vadesi geçen"));
    assert.deepEqual(list.map(satir), [["Vadesi geçen: 3 kalem, 1.100,00 TL"], ["Vadesi geçen: 1 kalem, 600,00 TL"], ["Vadesi geçen: 1 kalem, 700,00 TL"], [], []]);
    assert.deepEqual(list.map(x => r.recipients.find(row => row.id === x.id).overdue), [{ count: 3, amount: 1100 }, { count: 1, amount: 600 }, { count: 1, amount: 700 }, { count: 0, amount: 0 }, { count: 0, amount: 0 }]);
  });
});

describe("2.5.4 oh (a) — bilgi satırları (ilke 1.3 eki ve 7.2)", () => {
  it("undated: yalnız vadesiz kalemle listeye giren; added: eski kuralla (taksit) gitmeyecek olan — ilk yeni hatırlatma gönderiminden sonra 0", async () => {
    const oh = await bootOH();
    try {
      const kartli = await oh.cari("Taksitli");
      await oh.fatura(kartli, 600, { taksit: { count: 2, firstDue: "2026-09-05" } });
      const vadeli = await oh.cari("Vadeli Fatura");
      await oh.fatura(vadeli, 900, { vade: "2026-09-20" });
      const karisik = await oh.cari("Vadeli ve Vadesiz");
      await oh.fatura(karisik, 100, { vade: "2026-09-20" });
      await oh.fatura(karisik, 200, { date: "2026-10-01" });
      const vadesiz = await oh.cari("Vadesiz Fatura");
      await oh.fatura(vadesiz, 750, { date: "2026-10-07" });
      const elenen = await oh.cari("Vadesiz ama Sözlü");
      await oh.borc(elenen, 300, { date: "2026-10-01", soz: "2026-10-20" });
      const hepsi = [kartli, vadeli, vadesiz, karisik, elenen];
      assert.deepEqual((await oh.onizle(hepsi)).notes, { undated: 1, added: 3 });
      assert.equal((await oh.must("ekstre önizlemesi", oh.ctx.api.post(URLS.preview, { kind: "statement", ids: hepsi.map(x => x.id), preset: "thisMonth" }))).notes, undefined, "Ekstre'de bilgi satırı yok");
      await oh.ac([kartli]);
      assert.ok(oh.ctx.store.setting("whatsapp.reminder.scopeSeen", ""), "ilk gönderim ayarı yazar");
      assert.deepEqual((await oh.onizle([vadeli, vadesiz, karisik, elenen])).notes, { undated: 1, added: 0 });
    } finally {
      await oh.ctx.close();
    }
  });
});
