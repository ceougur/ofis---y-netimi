// 2.3.0 — Kâhin sürüm 4 tohum 4 bulgusu (15.10.2026): aynı gün açılan iki şüpheli kayıtta tahsilat EN ESKİ (önce açılan) kayıttan düşmeli
// (KABUL K3 "en eski kayıt önce"; plan §3.11b/2). Program aynı tarihte kayıt kimliğine (rastgele UUID) göre sıralıyordu → sıra rastgele.
// Sekiz çift ile denenir: eski kodda her çift yazı tura (2⁻⁸ ≈ %0,4 yeşil kalma olasılığı), yeni kodda hepsi ilk açılan kayıttan düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { apiOf, boot, must } from "./banka-210-ortak.mjs";
import { bootBank } from "./banka-210-hesap-ortak.mjs";
import { createUser } from "./helpers.mjs";
import { collect, customer, debt, listOf, take } from "./banka-230-supheli-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";

describe("Şüpheli Alacaklar — aynı gün açılan kayıtlarda tahsilat önce açılandan düşer", () => {
  let ctx;
  before(async () => {
    ctx = await bootBank();
  });
  after(() => ctx.server.close());

  for (let pair = 1; pair <= 8; pair += 1) {
    it(`çift ${pair}: aynı gün 3.000 + 2.000 şüpheli → 1.500 tahsilat ilk kayıttan düşer`, async () => {
      const acc = await customer(ctx.api, `Aynı Gün ${pair}`);
      await debt(ctx.api, acc.id, 10000, "2026-10-01");
      const first = (await must("ilk kayıt", take(ctx.api, acc.id, { amount: 3000, date: "2026-10-05", reason: "lawsuit", note: "ilk" }))).record;
      const second = (await must("ikinci kayıt", take(ctx.api, acc.id, { amount: 2000, date: "2026-10-05", reason: "lawsuit", note: "ikinci" }))).record;
      await collect(ctx.api, acc.id, 1500, "2026-10-06");
      const rows = (await listOf(ctx.api, acc.id)).records;
      const of = id => rows.find(row => row.id === id);
      assert.equal(of(first.id).collectedMinor, 150000, `ilk açılan kayıt (${first.note}) tahsil edilen — gelen ${JSON.stringify(rows.map(r => [r.note, r.collectedMinor, r.remainingMinor]))}`);
      assert.equal(of(first.id).remainingMinor, 150000, "ilk kayıt kalan");
      assert.equal(of(second.id).collectedMinor, 0, "ikinci kayıt dokunulmaz");
      assert.equal(of(second.id).remainingMinor, 200000, "ikinci kayıt kalan");
    });
  }
});

// 2.5.8 ET-19 (S-258-11 = A): 500 borç, aynı gün 100 ödeme ve kalan 400 şüpheliye. Ödeme ÖNCE girildiyse şüpheliden düşmez (Normal Cari Hesaba İşle işareti konur); SONRA girildiyse düşer.
// Nasıl bozulur? sıraya bakmadan işaretlemek → "önce şüpheli" · başka kaydın tahsilatını almak → "eski kaydı kapatan ödeme" · bağlı tahsilat, taksit ve çeke dokunmak · geriye tarihli alma · iki ödeme ·
// kaydı silip yeniden almak · izin Değişiklik Geçmişi'nde yazmaması.
const GUN = "2026-11-08";
describe("Şüpheliye almadan önce girilmiş aynı günkü tahsilat (ET-19)", () => {
  let side;
  let p;
  let company;
  before(async () => {
    side = await boot({ now: saat(GUN).now });
    company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
    p = islemler(side.api, company);
  });
  after(() => side.server.close());
  const cari = async ad => {
    const C = await p.cari(ad);
    await p.kayit(C, "debt", 500, "2026-11-01");
    return C;
  };
  /** [bakiye, gecikmiş, [her kaydın kalanı]] (TL). */
  const oku = async C => {
    const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${C}`)));
    const { records } = await p.ok("şüpheli", p.api.get(p.w(`accounts/${C}/doubtful`)));
    await p.mutabakat("ET-19");
    return [totals.balance, totals.overdueDebt, records.map(row => row.remainingMinor / 100).sort((a, b) => a - b)];
  };
  const normal = async C => (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).ledger.filter(row => row.kind === "in").map(row => `${row.credit}:${row.doubtfulNormal ? "normal" : "-"}`);
  /** Tahsilatların kayıtlı işareti ("Normal Cari Hesaba İşle"); etiketi yalnız şüpheli kaydı olan caride çıkar, işaret hep okunur. */
  const isaret = async C => (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).entries.filter(row => row.kind === "in").map(row => `${row.amount}:${row.doubtfulSkip ? "işaretli" : "-"}`).sort();

  it("önce ödeme: Şüpheli 400, Gecikmiş 0; tahsilat Normal Cariye İşlendi, izi Değişiklik Geçmişi'nde", async () => {
    const C = await cari("Önce Ödeme");
    await p.kayit(C, "in", 100, GUN);
    const { record } = await p.supheli(C, 400, GUN);
    assert.equal(record.remainingMinor, 40000, "yanıttaki kayıt");
    assert.deepEqual(await oku(C), [400, 0, [400]]);
    assert.deepEqual(await normal(C), ["100:normal"]);
    const { rows } = await p.ok("geçmiş", p.api.get(at("/api/admin/audit?page=1&size=50", company)));
    assert.equal(rows.find(row => row.type === "doubtful.take").detail, "Önce Ödeme · ₺400,00 · 08.11.2026 · Aynı gün önce girilen tahsilat (₺100,00) Normal Cari Hesaba İşlendi");
  });

  it("önce şüpheli: sonradan girilen ödeme şüpheliden düşer (300 / 100)", async () => {
    const C = await cari("Önce Şüpheli");
    await p.supheli(C, 400, GUN);
    await p.kayit(C, "in", 100, GUN);
    assert.deepEqual(await oku(C), [400, 100, [300]]);
    assert.deepEqual(await normal(C), ["100:-"]);
  });

  it("önce ödeme, sonra şüpheli, sonra ikinci ödeme: yalnız ikincisi düşer; kayıt silinip yeniden alınınca da öyle", async () => {
    const C = await cari("Arada");
    await p.kayit(C, "in", 100, GUN);
    const { record } = await p.supheli(C, 400, GUN);
    await p.kayit(C, "in", 50, GUN);
    assert.deepEqual(await oku(C), [350, 0, [350]]);
    await p.ok("sil", p.api.del(p.w(`accounts/${C}/doubtful/${record.id}`)));
    await p.supheli(C, 350, GUN);
    assert.deepEqual(await oku(C), [350, 0, [350]], "ikinci ödeme de artık önce girilmiştir");
  });

  it("aynı gün hesaba gelen havale varken banka yetkisi olmayan cari sorumlusu da şüpheliye alır ve siler (2.5.7'deki gibi); işareti elle değiştirmek yine banka yetkisi ister", async () => {
    const { api, server } = side;
    const yol = x => `/api/workspace/${x}`;
    const hesap = await p.ok("hesap", api.post(yol("bank/accounts"), { bankName: "Deneme Bankası", name: "Vadesiz", kind: "demand", opening: { date: "2026-10-01", amount: "0" } }));
    const rol = await p.ok("rol", api.post("/api/admin/roles", { name: "Cari Sorumlusu", permissions: ["accounts.view", "accounts.collect", "accounts.manage", "accounts.doubtful"] }));
    const sorumlu = apiOf(await createUser(server, api.client, { username: "cari-sorumlusu", role: rol.id }));
    const C = (await p.ok("cari", api.post(yol("accounts"), { name: "Havale Gelen", type: "customer", registeredOn: "2026-11-01" }))).id;
    await p.ok("borç", api.post(yol(`accounts/${C}/entries`), { kind: "debt", amount: "500", date: "2026-11-01", dueDate: "2026-11-05", note: "iş" }));
    const { entryId } = await p.ok("havale", api.post(yol(`accounts/${C}/entries`), { kind: "in", amount: "100", date: GUN, method: "bank", finRef: hesap.id, note: "havale" }));
    const satir = () => ({ ...side.store.get("SELECT amount, date, method, fin_ref AS hesap, doubtful_skip AS isaret FROM account_entries WHERE id = ?", entryId) });
    const once = satir();
    assert.deepEqual([once.hesap, once.isaret], [hesap.id, 0]);
    const { record } = await p.ok("sorumlu şüpheliye alır", sorumlu.post(yol(`accounts/${C}/doubtful`), { amount: "400", date: GUN, reason: "lawsuit", note: "" }));
    assert.equal(record.remainingMinor, 40000);
    assert.deepEqual(satir(), { ...once, isaret: 1 }, "yalnız işaret değişir; tutar, gün, yol ve hesap aynı");
    await p.ok("sorumlu siler", sorumlu.del(yol(`accounts/${C}/doubtful/${record.id}`)));
    assert.deepEqual(satir(), once, "hiç yapılmamış gibi");
    const elle = await sorumlu.put(yol(`accounts/${C}/entries/${entryId}`), { kind: "in", amount: "100", date: GUN, method: "bank", finRef: hesap.id, note: "havale", doubtfulSkip: true });
    assert.deepEqual([elle.status, elle.code], [403, "bank-permission"], "elle işaret: kural değişmedi");
    assert.deepEqual(satir(), once);
  });

  it("yanlış alınan kayıt silinince ve geri yüklenince hiç yapılmamış gibi: işaret kayıtla gider, gelir", async () => {
    const [C, ikiz] = [await cari("Yanlış Gün"), await cari("Yanlış Gün İkizi")];
    for (const id of [C, ikiz]) await p.kayit(id, "in", 100, GUN);
    const { record } = await p.supheli(C, 400, GUN);
    const sil = id => p.ok("sil", p.api.del(p.w(`accounts/${C}/doubtful/${id}`)));
    const geri = async () => {
      const list = await p.ok("Silinenler", p.api.get(at("/api/admin/trash", company)));
      const [item, ...rest] = (list.items || list).filter(row => row.kind === "doubtful" && row.title.includes("Yanlış Gün"));
      assert.ok(item && !rest.length, `Silinenler'de tek kaydı: ${JSON.stringify([item, rest])}`);
      await p.ok("geri yükle", p.api.post(at("/api/admin/trash/restore", company), { id: item.id }));
    };
    await sil(record.id);
    assert.deepEqual([await oku(C), await isaret(C)], [await oku(ikiz), await isaret(ikiz)], "silindi: ikiziyle aynı");
    await geri();
    assert.deepEqual([await oku(C), await normal(C), await isaret(C)], [[400, 0, [400]], ["100:normal"], ["100:işaretli"]], "geri geldi");
    // Doğru gün 5 Kasım'dı: kayıt silinip o günle yeniden alınır; 8 Kasım'ın ödemesi, hiç yanlış alınmamış ikizdeki gibi şüpheliden düşer.
    await sil(record.id);
    for (const id of [C, ikiz]) await p.supheli(id, 400, "2026-11-05");
    assert.deepEqual([await oku(C), await oku(ikiz)], [[400, 100, [300]], [400, 100, [300]]], "doğru günle yeniden");
  });

  it("aynı gün iki kayıt: birincisi silinince işaret ikincisi için kalır, o da silinince kalkar; kullanıcının kendi işaretine dokunulmaz", async () => {
    const C = await cari("İki Kayıt");
    await p.kayit(C, "in", 100, GUN);
    await p.kayit(C, "in", 30, GUN, { doubtfulSkip: true });
    const [a, b] = [await p.supheli(C, 200, GUN), await p.supheli(C, 100, GUN)].map(row => row.record.id);
    const sil = id => p.ok("sil", p.api.del(p.w(`accounts/${C}/doubtful/${id}`)));
    assert.deepEqual([await oku(C), await isaret(C)], [[370, 70, [100, 200]], ["100:işaretli", "30:işaretli"]]);
    await sil(a);
    assert.deepEqual([await oku(C), await isaret(C)], [[370, 270, [100]], ["100:işaretli", "30:işaretli"]], "birincisi silindi");
    await sil(b);
    assert.deepEqual([await oku(C), await isaret(C)], [[370, 370, []], ["100:-", "30:işaretli"]], "ikincisi de silindi");
  });

  it("eski kaydı kapatan ödeme o kaydındır: yeni kayıt alınınca eski kayıt yeniden açılmaz", async () => {
    const C = await cari("Eski Kayıt");
    await p.supheli(C, 100, "2026-11-03");
    await p.kayit(C, "in", 100, GUN);
    await p.supheli(C, 300, GUN);
    assert.deepEqual(await oku(C), [400, 100, [0, 300]]);
    assert.deepEqual(await normal(C), ["100:-"]);
  });

  it("geriye tarihli alma: o günkü ödeme düşmez, sonraki günkü düşer", async () => {
    const C = await cari("Geriye Tarihli");
    await p.kayit(C, "in", 100, "2026-11-05");
    await p.kayit(C, "in", 50, GUN);
    await p.supheli(C, 300, "2026-11-05");
    assert.deepEqual(await oku(C), [350, 100, [250]]);
  });

  it("önceki günün ödemesi zaten düşmez: ona işaret konmaz", async () => {
    const C = await cari("Önceki Gün");
    await p.kayit(C, "in", 100, "2026-11-05");
    await p.supheli(C, 400, GUN);
    assert.deepEqual(await oku(C), [400, 0, [400]]);
    assert.deepEqual(await normal(C), ["100:-"]);
  });

  it("kapsam dışı bugünkü gibi: karttan taksit, alınan çek, faturaya bağlı tahsilat", async () => {
    const T = await p.cari("Taksit");
    const kart = await p.kart(T, "2026-11-01", 500, 5, "2026-11-02");
    await p.karttan(T, 100, GUN, kart);
    await p.supheli(T, 400, GUN);
    const K = await cari("Çek");
    await p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: K, amount: "100", issueDate: GUN, dueDate: "2026-12-05", serialNo: "1", bank: "Ziraat" }));
    await p.supheli(K, 400, GUN);
    const F = await p.cari("Bağlı");
    const f = await p.fatura(F, "2026-11-01", 1, { rest: "open" }, { fiyat: 500 });
    await p.kayit(F, "in", 100, GUN, { invoiceId: f.id });
    await p.supheli(F, 400, GUN);
    assert.deepEqual({ taksit: await oku(T), cek: await oku(K), bagli: await oku(F) }, { taksit: [400, 0, [300]], cek: [400, 100, [300]], bagli: [400, 100, [300]] });
  });
});
