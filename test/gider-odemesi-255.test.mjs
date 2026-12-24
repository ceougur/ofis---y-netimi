// 2.5.5 go — GİDER ÖDEMESİ (S-PG-1…9, S-KS35-3/4/5; docs/devir/2.5.5-DEVAM/go-sunucu-girdi.md §5 hücre 1–16, 19–21, 29). Kutusu işaretli cari Ödeme'si açık borcu kapatır (A), kalanı kendi
// karşılığını (Alacak satırı, kaynağı 'expense') yazar (K = P − A); karşılık yalnız kendi ödemesini kapatır.
// DERS 59 — ayırt edilen yanlış yollar hücre başlıklarında (bölmeyen, bugünkü görüntüden ölçen, çifti sıradan çıkarmayan, A'yı P − K'den türeten, yalnız ödemeyi geri getiren, eski tutarla / eski
// caride ölçen kod başka sayı verir). Eski kodda (t255-zemin) kırmızı: kutu tanınmaz, ödeme avans kalır.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { unwrap } from "./banka-210-ortak.mjs";
import { ACC, AVANS, TODAY, bootGO, esit, must, red } from "./gider-odemesi-255-ortak.mjs";

const satir = (tutar, tarih) => ({ tutar, tarih });
const ozet = rows => rows.map(row => satir(row.amount, row.date));

describe("2.5.5 go — Gider Ödemesi: kaydet, düzelt, sil, geri al", () => {
  let go;
  before(async () => {
    go = await bootGO();
  });
  after(() => go?.server.close());
  const temel = async ad => {
    const id = await go.cari(ad, "supplier");
    await go.alacak(id, 3000, "2026-10-01");
    const p = await go.gider(id, 12000, "2026-10-16", "rent", { note: "Ekim kirası" });
    return { id, p: p.entryId, yanit: p };
  };

  it("1 — borcu olmayan caride 9.000 Kira: bakiye 0, Kasa −9.000, 770 = 9.000, Vade Takip'te kalem yok", async () => {
    const kasa = await go.kasa();
    const [g770, g90] = [go.hesap("770"), go.hesap("770.90")];
    const id = await go.cari("H1 Ahmet Yılmaz");
    const yanit = await go.gider(id, 9000, "2026-10-16", "rent", { note: "Ekim kirası" });
    esit(yanit.expenseWritten, { amount: 9000, open: 0 });
    esit(await go.bakiye(id), 0);
    esit(await go.kasa(), kasa - 9000);
    esit([go.hesap("770") - g770, go.hesap("770.90") - g90], [9000, 0]);
    esit(await go.vade(id), []);
    esit(go.karsilik(yanit.entryId).map(row => [row.kind, row.amount, row.date, row.note, row.tur]), [["credit", 9000, "2026-10-16", "Ekim kirası", "rent"]]);
    // Ekstre önce karşılığı gösterir; adı türüyle.
    const kart = await go.kart(id);
    esit(kart.ledger.map(line => [line.origin, line.label, line.debit, line.credit]), [["expense", "Gider Karşılığı · Kira", 0, 9000], ["account", "Ödeme", 9000, 0]]);
    const [karsilik, odeme] = kart.entries;
    esit([karsilik.source, karsilik.sourceId, karsilik.editable, karsilik.glReason], ["expense", yanit.entryId, false, "rent"]);
    esit([odeme.id, odeme.glReason, odeme.expense, odeme.editable, odeme.avansLeft], [yanit.entryId, "rent", { code: "rent", label: "Kira", amount: 9000, open: 0 }, true, undefined]);
    esit(kart.totals.overdueDebt, 0);
    await go.mutabakat("H1");
  });

  it("2 — açık borç 3.000, ödeme 12.000: A 3.000, K 9.000; Mizan 770 = 12.000 (bölmeyen 15.000)", async () => {
    const [ana, g770, g90] = [await go.mizan("770"), go.hesap("770"), go.hesap("770.90")];
    const { id, yanit } = await temel("H2 Tedarikçi");
    esit(yanit.expenseWritten, { amount: 9000, open: 3000 });
    esit(await go.bakiye(id), 0);
    esit([go.hesap("770") - g770, go.hesap("770.90") - g90, (await go.mizan("770")) - ana], [9000, 3000, 12000]);
    esit(await go.vade(id), []);
    await go.mutabakat("H2");
  });

  it("3 — geriye tarihli ödeme o günün sonundaki açık borçla ölçülür: K 2.000 (bugünkü görüntüden ölçen 5.000)", async () => {
    const id = await go.cari("H3 Geriye Tarihli");
    await go.alacak(id, 3000, "2026-10-01");
    const sonraki = await go.odeme(id, 3000, "2026-10-20");
    const olcum = await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`));
    esit(olcum, { date: "2026-10-16", open: 3000, received: 0 });
    const yanit = await go.gider(id, 5000, "2026-10-16");
    esit(yanit.expenseWritten, { amount: 2000, open: 3000 });
    esit(await go.bakiye(id), 3000);
    const kart = await go.kart(id);
    esit(kart.entries.filter(row => row.avansLeft).map(row => [row.id, row.avansLeft]), [[sonraki.entryId, 3000]]);
    esit((await go.vade(id)).map(row => [row.entryId, row.amount, row.label, row.avans]), [[sonraki.entryId, 3000, AVANS, true]]);
  });

  it("4 — çift ile aynı gün Borç Yaz 2.000: açık kalem Borç Yaz'dır, avans yok", async () => {
    const id = await go.cari("H4 Aynı Gün");
    await go.gider(id, 9000, "2026-10-16");
    const borc = await go.borc(id, 2000, "2026-10-16");
    esit(await go.bakiye(id), 2000);
    esit((await go.vade(id)).map(row => [row.entryId, row.amount, row.label, row.avans]), [[borc.entryId, 2000, "Tahsil Edilecek Borç", undefined]]);
    esit((await go.kart(id)).entries.some(row => row.avansLeft), false);
  });

  it("5 — sonradan girilen alış faturası 4.000 açık kalır (çift onu kapatmaz)", async () => {
    const id = await go.cari("H5 Alış", "supplier");
    await go.gider(id, 9000, "2026-10-16");
    const fatura = await go.alis(id, 4000, "2026-10-10");
    esit(await go.bakiye(id), -4000);
    esit(await go.faturaKalan(fatura.id), 4000);
  });

  it("6 ve 9 — tutar 12.000 → 10.000 → 2.000 → 12.000: K 7.000 → yok → 9.000; K 0 iken sil + geri al işareti korur", async () => {
    const { id, p } = await temel("H6 Tutar");
    esit((await go.duzelt(id, p, { amount: 10000 })).expenseWritten, { amount: 7000, open: 3000 });
    esit([go.tutar(p), await go.bakiye(id)], [7000, 0]);
    const az = await go.duzelt(id, p, { amount: 2000 });
    esit([go.karsilik(p).length, await go.bakiye(id), az.expenseWritten.amount], [0, -1000, 0]);
    // Karşılık yokken de ödeme işaretli; kayıtta duran A değişmez.
    esit(az.entries.find(row => row.id === p).expense, { code: "rent", label: "Kira", amount: 0, open: 3000 });
    // 9: K 0 iken sil → geri al → 12.000.
    await go.sil(id, p);
    esit(await go.bakiye(id), -3000);
    await go.geriAl(p);
    esit((await go.kart(id)).entries.find(row => row.id === p).expense, { code: "rent", label: "Kira", amount: 0, open: 3000 });
    esit((await go.duzelt(id, p, { amount: 12000 })).expenseWritten, { amount: 9000, open: 3000 });
    esit([go.tutar(p), await go.bakiye(id)], [9000, 0]);
    // Tarih, açıklama ve tür karşılığa da yazılır; sıra (karşılık önce) korunur.
    const son = await go.duzelt(id, p, { date: "2026-10-18", note: "Kasım kirası", expenseCode: "marketing" });
    esit(go.karsilik(p).map(row => [row.amount, row.date, row.note, row.tur]), [[9000, "2026-10-18", "Kasım kirası", "marketing"]]);
    esit(son.ledger.map(line => line.label), ["Alacak", "Gider Karşılığı · Reklam ve Pazarlama", "Ödeme"]);
    await go.mutabakat("H6");
  });

  it("7 — ödeme boş cariye taşınır: açık borca giden kısım YENİ caride ölçülür (T2'de 0 → K 12.000)", async () => {
    const ana = await go.mizan("770");
    const { id: t1, p } = await temel("H7 T1");
    const t2 = await go.cari("H7 T2", "supplier");
    esit((await go.duzelt(t1, p, { accountId: t2 })).expenseWritten, { amount: 12000, open: 0 });
    esit([await go.bakiye(t1), await go.bakiye(t2)], [-3000, 0]);
    esit(go.karsilik(p).map(row => [row.accountId, row.amount]), [[t2, 12000]]);
    esit((await go.mizan("770")) - ana, 15000);
    await go.mutabakat("H7");
  });

  it("8 — ödeme silinir (Silinenler'de TEK öğe) ve geri alınır: çift birlikte gider, birlikte döner", async () => {
    const { id, p } = await temel("H8 Sil");
    const once = go.karsilik(p)[0];
    const kayit = go.store.get("SELECT created_at AS an FROM account_entries WHERE id = ?", once.id).an;
    const copBefore = (await go.copler()).length;
    await go.sil(id, p);
    esit([await go.bakiye(id), go.karsilik(p).length, (await go.copler()).length - copBefore], [-3000, 0, 1]);
    await go.geriAl(p);
    esit(await go.bakiye(id), 0);
    esit(go.karsilik(p), [once]);
    esit(go.store.get("SELECT created_at AS an FROM account_entries WHERE id = ?", once.id).an, kayit);
    await go.mutabakat("H8");
    // Açıklaması boş ödemenin Silinenler ayrıntısı.
    const bos = await go.cari("H8 Açıklamasız");
    const q = await go.gider(bos, 100, "2026-10-16");
    await go.sil(bos, q.entryId);
    assert.match((await go.copler()).find(row => row.ref === q.entryId).detail, /Gider Ödemesi/);
  });

  it("10 — karşılık tek başına silinmez / düzeltilmez: 409 expense-linked", async () => {
    const id = await go.cari("H10 Tek Başına");
    const { entryId: p } = await go.gider(id, 9000, "2026-10-16");
    const k = go.karsilik(p)[0].id;
    const cumle = "Bu satır bir gider ödemesinin karşılığı; ödemeyi açıp Gider Ödemesi kutusundan değiştirin.";
    const sil = await go.api.del(`${ACC}/${id}/entries/${k}?cashForce=1`);
    red(sil, 409, "expense-linked", cumle);
    esit(sil.data.paymentId, p);
    red(await go.duzeltIste(id, k, { amount: 100 }), 409, "expense-linked", cumle);
    esit([await go.bakiye(id), go.tutar(p)], [0, 9000]);
  });

  it("11 — kutu sonradan işaretlenir: K kalemin KALANI kadar (7.000), tarihi ödemenin günü", async () => {
    const id = await go.cari("H11 Sonradan");
    const { entryId: p } = await go.odeme(id, 9000, "2026-10-16");
    await go.alacak(id, 2000, "2026-10-20");
    esit((await go.duzelt(id, p, { expense: true, expenseCode: "rent" })).expenseWritten, { amount: 7000, open: 2000 });
    esit(ozet(go.karsilik(p)), [satir(7000, "2026-10-16")]);
    esit(await go.bakiye(id), 0);
  });

  it("14 — tek istekte tutar 6.000 + işaret: K 5.000 (eski tutarla ölçen 4.000)", async () => {
    const id = await go.cari("H14 Tutar ve İşaret");
    await go.alacak(id, 1000, "2026-10-01");
    const { entryId: p } = await go.odeme(id, 5000, "2026-10-16");
    esit((await go.duzelt(id, p, { amount: 6000, expense: true, expenseCode: "rent" })).expenseWritten, { amount: 5000, open: 1000 });
    esit(await go.bakiye(id), 0);
  });

  it("15 — tek istekte cari T2 + işaret: T2'de A 3.000, K 2.000", async () => {
    const t1 = await go.cari("H15 T1");
    const { entryId: p } = await go.odeme(t1, 5000, "2026-10-16");
    const t2 = await go.cari("H15 T2", "supplier");
    await go.alacak(t2, 3000, "2026-10-01");
    esit((await go.duzelt(t1, p, { accountId: t2, expense: true, expenseCode: "rent" })).expenseWritten, { amount: 2000, open: 3000 });
    esit([await go.bakiye(t1), await go.bakiye(t2), go.karsilik(p)[0].accountId], [0, 0, t2]);
  });

  it("16 — işaretli ödeme Müşteri carisine taşınmaz: 409, iki carinin sayısı aynı; türü sonradan Müşteri olan caride düzeltilir", async () => {
    const { id, p } = await temel("H16 Taşıma");
    const musteri = await go.cari("H16 Müşteri", "customer");
    red(await go.duzeltIste(id, p, { accountId: musteri }), 409, "expense-customer", "Gider Ödemesi yalnız Tedarikçi ve Diğer türlü caride işaretlenir.");
    esit([await go.bakiye(id), await go.bakiye(musteri), go.karsilik(p)[0].accountId, go.tutar(p)], [0, 0, id, 9000]);
    // expense: false ile taşınır (karşılık silinir).
    const { id: b, p: q } = await temel("H16 İşaretsiz Taşı");
    esit((await go.duzelt(b, q, { accountId: musteri, expense: false })).expenseWritten, undefined);
    esit([await go.bakiye(b), await go.bakiye(musteri), go.karsilik(q).length], [-3000, 12000, 0]);
    // Tür sonradan Müşteri: var olan işaret düzeltilebilir, yeni işaret konmaz.
    const kart = await go.kart(id);
    await must("tür", go.api.put(`${ACC}/${id}`, { name: kart.name, type: "customer", registeredOn: kart.registeredOn }));
    esit((await go.duzelt(id, p, { amount: 11000 })).expenseWritten, { amount: 8000, open: 3000 });
    esit(await go.bakiye(id), 0);
    red(await go.iste(id, { kind: "out", amount: 10, date: TODAY, expense: true, expenseCode: "rent" }), 409, "expense-customer");
    await go.mutabakat("H16");
  });

  it("işareti kaldırma: karşılık silinir, ödeme avans olur; hiçbir alan gönderilmezse değişmez (dokunmadan kaydet)", async () => {
    const { id, p } = await temel("Dokunma");
    const once = go.store.all("SELECT * FROM account_entries WHERE account_id = ? AND id <> ? ORDER BY rowid", id, p);
    const kayit = (await go.kart(id)).entries.find(row => row.id === p);
    await go.duzelt(id, p, { kind: "out", amount: kayit.amount, date: kayit.date, note: kayit.note, method: kayit.method, invoiceId: "", refundOf: "", expense: true, expenseCode: kayit.expense.code });
    esit(go.store.all("SELECT * FROM account_entries WHERE account_id = ? AND id <> ? ORDER BY rowid", id, p), once, "karşılık satırı bayt bayt aynı");
    await go.duzelt(id, p, { expense: false });
    esit([go.karsilik(p).length, await go.bakiye(id)], [0, 9000]);
    esit({ ...go.store.get("SELECT gl_reason AS r, expense_open_minor AS a FROM account_entries WHERE id = ?", p) }, { r: "", a: -1 });
  });

  it("varsayılan ('Bu caride hep işaretli gelsin') carinin bilgi alanıdır: updated_at değişmez; kapanınca '' olur", async () => {
    const id = await go.cari("Varsayılan");
    const damga = () => ({ ...go.store.get("SELECT updated_at AS u, expense_default AS e FROM accounts WHERE id = ?", id) });
    const once = damga().u;
    esit((await go.kart(id)).expenseDefault, "");
    esit((await go.gider(id, 100, "2026-10-16", "salary", { expenseDefault: true })).expenseDefault, "salary");
    esit(damga(), { u: once, e: "salary" });
    esit((await go.odeme(id, 50, "2026-10-17", { expense: false, expenseDefault: false })).expenseDefault, "");
    const turler = (await go.kart(id)).expenseTypes;
    esit([turler.length, turler[0], turler[11], turler.at(-2), turler.at(-1)], [16, { code: "rent", label: "Kira" }, { code: "salary", label: "Maaş ve Personel" }, { code: "finance", label: "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)" }, { code: "other", label: "Diğer Giderler" }]);
    esit(turler.some(item => ["asset", "bank", "commission"].includes(item.code)), false);
    const musteri = await go.cari("Varsayılan Müşteri", "customer");
    esit((await go.kart(musteri)).expenseTypes, []);
  });

  it("girdi denetimi: listede olmayan tür 400, Müşteri 409, faturaya bağlı 409, POS İadesi 409; hiçbiri satır yazmaz", async () => {
    const id = await go.cari("Girdi", "supplier");
    const fatura = await go.alis(id, 100, "2026-10-10");
    const say = () => go.satirlar(id).length;
    const once = say();
    red(await go.iste(id, { kind: "out", amount: 10, date: TODAY, expense: true, expenseCode: "asset" }), 400, "expense-code-invalid", "Gider Türü listede yok; listeden seçin.");
    red(await go.iste(id, { kind: "out", amount: 10, date: TODAY, expense: true, expenseCode: "constructor" }), 400, "expense-code-invalid");
    red(await go.iste(id, { kind: "out", amount: 10, date: TODAY, expense: true, expenseCode: "rent", invoiceId: fatura.id }), 409, "expense-linked-doc", "Faturaya ya da iadeye bağlı ödeme gider ödemesi olarak işaretlenmez; gider faturada yazılıdır.");
    red(await go.iste(id, { kind: "out", amount: 10, date: TODAY, method: "card", posRefund: true, expense: true, expenseCode: "rent" }), 409, "expense-method", "POS İadesi gider ödemesi olarak işaretlenmez.");
    esit(say(), once);
    // İşaretsiz istekteki tür kodu yok sayılır; boş tür Diğer Giderler'dir (770.90).
    esit((await go.odeme(id, 10, TODAY, { expenseCode: "yok" })).expenseWritten, undefined);
    const g90 = go.hesap("770.90");
    const p = await go.gider(await go.cari("Boş Tür"), 40, TODAY, "");
    esit([go.karsilik(p.entryId)[0].tur, go.hesap("770.90") - g90], ["other", 40]);
    // İşaretli ödemeye fatura bağlanmaz; expense: false ile bağlanır.
    const q = await go.gider(id, 500, TODAY);
    red(await go.duzeltIste(id, q.entryId, { invoiceId: fatura.id }), 409, "expense-linked-doc");
    esit((await go.duzelt(id, q.entryId, { invoiceId: fatura.id, expense: false })).expenseWritten, undefined);
    esit(go.karsilik(q.entryId).length, 0);
  });

  it("yinelenen istek: ikinci satır ve ikinci karşılık yok; expenseWritten yok", async () => {
    const id = await go.cari("Yineleme");
    const govde = { kind: "out", amount: 9000, date: "2026-10-16", expense: true, expenseCode: "rent", requestId: "go-yineleme-0000000001" };
    const ilk = await go.yaz(id, govde);
    const ikinci = await go.yaz(id, govde);
    esit([ikinci.replayed, ikinci.entryId, ikinci.expenseWritten, go.satirlar(id).length], [true, ilk.entryId, undefined, 2]);
  });

  it("19 — şüpheli kayıt karşılıktan etkilenmez: şüpheli kalan 1.000, bakiye 1.000", async () => {
    const id = await go.cari("H19 Şüpheli");
    await go.borc(id, 1000, "2026-09-01");
    const { entryId: p } = await go.gider(id, 9000, "2026-09-20");
    // S-KS35-5 = B: açık borcumuz yok → A 0.
    esit(go.tutar(p), 9000);
    const kart = await go.kart(id);
    await must("tür", go.api.put(`${ACC}/${id}`, { name: kart.name, type: "customer", registeredOn: kart.registeredOn }));
    await must("Şüpheliye Al", go.api.post(`${ACC}/${id}/doubtful`, { amount: 1000, date: "2026-09-10", reason: "other", note: "icra" }));
    const son = await go.kart(id);
    esit([son.doubtful.openMinor, son.doubtful.collectedMinor, son.totals.balance], [100000, 0, 1000]);
    await go.mutabakat("H19");
  });

  it("20 — Alacak Yaşlandırma: 2.000 kendi gününden (65 gün), ödeme gününden değil; Nakit Akış'ta avans sayılmaz", async () => {
    const id = await go.cari("H20 Yaşlandırma");
    await go.borc(id, 2000, "2026-09-01");
    await go.gider(id, 9000, "2026-10-16");
    const rapor = await go.rapor("alacak-yaslandirma");
    const satirim = rapor.rows.filter(row => String(row[0]).includes("H20 Yaşlandırma") || String(row[1]).includes("H20 Yaşlandırma"));
    esit(satirim.length, 1, JSON.stringify(rapor.rows).slice(0, 600));
    const kolon = rapor.headers.findIndex(header => /61.90/.test(header));
    assert.ok(kolon > 0, JSON.stringify(rapor.headers));
    assert.match(String(satirim[0][kolon]), /2\.000,00/, JSON.stringify([rapor.headers, satirim]));
    const akis = await must("Nakit Akış", go.api.get("/api/workspace/overview/nakit-akisi"));
    const kalem = [...akis.rows, ...akis.overdue].filter(row => String(row.party || "").includes("H20 Yaşlandırma"));
    esit(kalem.map(row => [row.date, row.amount]), [["2026-09-01", 2000]]);
    esit([...akis.rows, ...akis.overdue].filter(row => String(row.party || "").includes("H1 Ahmet Yılmaz")), []);
  });
});

describe("2.5.5 go — Gider Raporu, Kasa 'Engelle'", () => {
  it("21 — Gider Raporu: Kira 10.000, KDV 200, Belge 1, Gider Ödemesi 1; toplam = satırlar", async () => {
    const go = await bootGO();
    try {
      const id = await go.cari("H21 Ahmet", "supplier");
      await go.gider(id, 9000, "2026-10-16");
      await go.alis(id, 1000, "2026-10-20", { vatRate: 20 });
      const m = await go.cari("H21 Personel");
      await go.gider(m, 500, "2026-10-31", "salary");
      const rapor = await go.rapor("gider-raporu");
      esit(rapor.headers, ["Ay", "Gider Türü", "Hesap", "Belge", "Gider Ödemesi", "Tutar (KDV Hariç)", "KDV", "Pay"]);
      const sade = rapor.rows.map(row => row.slice(1, 7).map(cell => String(cell).replace(/\s?(₺|TL)$/, "")));
      esit(sade, [["Kira", "770", "1", "1", "10.000,00", "200,00"], ["Maaş ve Personel", "770", "0", "1", "500,00", "0,00"]]);
      assert.match(JSON.stringify(rapor.summary), /10\.500,00/);
      // Dönem süzgeci ödemenin tarihiyle.
      esit((await go.rapor("gider-raporu", "?preset=&from=2026-10-17&to=2026-10-30")).rows.map(row => [row[1], row[3], row[4]]), [["Kira", "1", "0"]]);
      await go.mutabakat("H21");
    } finally {
      await go.server.close();
    }
  });

  it("mobil ödeme: Gider Ödemesi masaüstüyle aynı ucu kullanır (A 3.000, K 6.000); varsayılan mobilden gönderilmez", async () => {
    const go = await bootGO();
    try {
      const id = await go.cari("Mobil Gider", "supplier");
      await go.alacak(id, 3000, "2026-10-01");
      const company = (await must("şirketler", go.api.get("/api/companies"))).companies[0].id;
      let istek = 0;
      const mobil = async body => unwrap(await go.api.client.post(`/api/mobil/accounts/${id}/odeme?company=${encodeURIComponent(company)}`, { method: "cash", cashForce: true, similarOk: true, ...body }, { "x-hof-request": `go255-mobil-istek-${(istek += 1)}` }));
      red(await mobil({ amount: "9000", expense: true, expenseCode: "rent", expenseDefault: true }), 400, "mobile-field");
      red(await mobil({ amount: "9000", expense: "evet", expenseCode: "rent" }), 400, "mobile-field");
      esit(go.satirlar(id).length, 1, "reddedilen istek satır yazmadı");
      await must("mobil ödeme", mobil({ amount: "9000", expense: true, expenseCode: "rent" }));
      const p = go.satirlar(id).find(row => row.kind === "out").id;
      esit([go.tutar(p), await go.bakiye(id), go.hesap("770")], [6000, 0, 6000]);
      await must("işaretsiz mobil ödeme", mobil({ amount: "50", expense: false }));
      esit([go.satirlar(id).length, await go.bakiye(id)], [4, 50]);
    } finally {
      await go.server.close();
    }
  });

  it("29 — Kasa eksiye düşmeyi 'Engelle': 409, caride hiç satır yok (karşılık da geri alınır)", async () => {
    const go = await bootGO();
    try {
      await must("kasa girişi", go.api.post("/api/workspace/cash", { kind: "in", amount: "100", date: "2026-10-01", description: "Açılış" }));
      await must("Engelle", go.api.put("/api/admin/negative-policy", { cash: "block" }));
      const id = await go.cari("H29 Engelle");
      const res = await go.iste(id, { kind: "out", amount: 9000, date: TODAY, expense: true, expenseCode: "rent", expenseDefault: true });
      red(res, 409, "cash-blocked");
      esit([go.satirlar(id).length, await go.bakiye(id), await go.kasa(), (await go.kart(id)).expenseDefault], [0, 0, 100, ""]);
    } finally {
      await go.server.close();
    }
  });
});
