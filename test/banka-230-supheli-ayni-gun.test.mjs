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

  // Dar kontrol (31.12.2026): işaret "aynı gün, önce yazılmış" bilgisidir; tahsilat düzeltilince baştan o hâliyle yazılmış gibi yeniden belirlenir. İKİZ her adımda baştan doğru yazılmış müşteridir.
  // DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? İşareti olduğu gibi bırakan (8'den 7'ye dönüş ve ters yön), her düzeltmede kaldıran (tutar düzeltmesi, kullanıcının işareti), yalnız güne bakan (fatura bağı, sonra alınmış kayıt).
  const ONCE = "2026-11-07";
  const tek = async C => (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).entries.find(row => row.kind === "in");
  /** Ekrandaki Düzenle: formdaki her alan, kutunun açıldığı andaki hâliyle birlikte gider. */
  const duzelt = async (C, ek) => {
    const row = await tek(C);
    return p.api.put(p.w(`accounts/${C}/entries/${row.id}`), { kind: "in", amount: String(row.amount), date: row.date, note: row.note, method: row.method, finRef: row.finRef || "", invoiceId: row.invoiceId || "", doubtfulSkip: row.doubtfulSkip, cashForce: true, ...ek });
  };
  const hal = async C => [await oku(C), await isaret(C)];

  it("tahsilatın günü düzeltilince işaret eskimez: ertesi güne alınan ödeme şüpheliden düşer, geri alınınca düşmez; kayıt silinince iz kalmaz", async () => {
    const [C, ikiz] = [await cari("Gün İleri"), await cari("Gün İleri İkizi")];
    await p.kayit(C, "in", 100, ONCE);
    const kayitlar = [];
    for (const id of [C, ikiz]) kayitlar.push((await p.supheli(id, 400, ONCE)).record.id);
    await p.kayit(ikiz, "in", 100, GUN);
    assert.deepEqual(await hal(C), [[400, 0, [400]], ["100:işaretli"]]);
    await p.ok("7'den 8'e", duzelt(C, { date: GUN }));
    assert.deepEqual([await hal(C), await hal(ikiz)], [[[400, 100, [300]], ["100:-"]], [[400, 100, [300]], ["100:-"]]]);
    const { rows } = await p.ok("geçmiş", p.api.get(at("/api/admin/audit?page=1&size=5", company)));
    assert.match(rows.find(row => row.type === "account.entry.updated").detail, /Şüpheli alacaktan düşüldü$/);
    await p.ok("8'den 7'ye", duzelt(C, { date: ONCE }));
    assert.deepEqual(await hal(C), [[400, 0, [400]], ["100:işaretli"]], "yanlış düzeltme geri alındı");
    await p.ok("yeniden 8'e", duzelt(C, { date: GUN }));
    for (const [i, id] of [C, ikiz].entries()) await p.ok("sil", p.api.del(p.w(`accounts/${id}/doubtful/${kayitlar[i]}`)));
    for (const id of [C, ikiz]) await p.supheli(id, 400, ONCE);
    assert.deepEqual([await hal(C), await hal(ikiz)], [[[400, 100, [300]], ["100:-"]], [[400, 100, [300]], ["100:-"]]], "kayıt silinip yeniden alındı");
  });

  it("ters yön: şüpheliye alınan güne düzeltilen, önce yazılmış ödeme düşmez; o kayıt silinince işareti kalkar, geri yüklenince döner", async () => {
    const [C, ikiz] = [await cari("Gün Geri"), await cari("Gün Geri İkizi")];
    await p.kayit(C, "in", 100, ONCE);
    await p.kayit(ikiz, "in", 100, GUN);
    const { record } = await p.supheli(C, 400, GUN);
    await p.supheli(ikiz, 400, GUN);
    await p.ok("7'den 8'e", duzelt(C, { date: GUN }));
    assert.deepEqual([await hal(C), await hal(ikiz)], [[[400, 0, [400]], ["100:işaretli"]], [[400, 0, [400]], ["100:işaretli"]]]);
    await p.ok("sil", p.api.del(p.w(`accounts/${C}/doubtful/${record.id}`)));
    assert.deepEqual(await hal(C), [[400, 400, []], ["100:-"]]);
    const list = await p.ok("Silinenler", p.api.get(at("/api/admin/trash", company)));
    await p.ok("geri yükle", p.api.post(at("/api/admin/trash/restore", company), { id: (list.items || list).find(row => row.kind === "doubtful" && row.title.includes("Gün Geri")).id }));
    assert.deepEqual(await hal(C), [[400, 0, [400]], ["100:işaretli"]]);
  });

  it("şüpheliden sonra yazılmış ödeme hangi güne düzeltilirse düzeltilsin düşer; kullanıcının kendi işareti ve kaldırdığı işaret kalır", async () => {
    const S = await cari("Sonra Yazılmış");
    await p.supheli(S, 400, ONCE);
    await p.kayit(S, "in", 100, GUN);
    await p.ok("8'den 7'ye", duzelt(S, { date: ONCE }));
    assert.deepEqual(await hal(S), [[400, 100, [300]], ["100:-"]]);
    const K = await cari("Kullanıcının İşareti");
    await p.supheli(K, 400, "2026-11-05");
    await p.kayit(K, "in", 100, ONCE, { doubtfulSkip: true });
    await p.ok("7'den 8'e", duzelt(K, { date: GUN }));
    assert.deepEqual(await hal(K), [[400, 0, [400]], ["100:işaretli"]]);
    const E = await cari("Elle Kaldırılan");
    await p.kayit(E, "in", 100, ONCE);
    await p.supheli(E, 400, ONCE);
    await p.ok("kutu kaldırılır", duzelt(E, { doubtfulSkip: false }));
    await p.ok("yalnız açıklama", duzelt(E, { note: "elden" }));
    assert.deepEqual(await hal(E), [[400, 100, [300]], ["100:-"]]);
  });

  it("tutar düzeltmesi: normal borca sığıyorsa işaret kalır, sığmıyorsa ödeme 2.5.7'deki gibi şüpheliden düşer (ret yok)", async () => {
    const C = await cari("Tutar");
    await p.kayit(C, "in", 100, GUN);
    await p.supheli(C, 350, GUN);
    await p.ok("100'den 120'ye", duzelt(C, { amount: "120" }));
    assert.deepEqual(await hal(C), [[380, 30, [350]], ["120:işaretli"]]);
    await p.ok("120'den 200'e", duzelt(C, { amount: "200" }));
    assert.deepEqual(await hal(C), [[300, 150, [150]], ["200:-"]]);
  });

  it("faturaya bağlanan ödemenin payı kuyruktan ölçülür, bağ kalkınca yeniden önce yazılmış ödemedir", async () => {
    const [C, ikiz] = [await p.cari("Bağ"), await p.cari("Bağ İkizi")];
    const f = {};
    for (const id of [C, ikiz]) f[id] = await p.fatura(id, "2026-11-01", 1, { rest: "open" }, { fiyat: 500 });
    await p.kayit(C, "in", 100, GUN);
    await p.kayit(ikiz, "in", 100, GUN, { invoiceId: f[ikiz].id });
    for (const id of [C, ikiz]) await p.supheli(id, 400, GUN);
    await p.ok("bağlanır", duzelt(C, { invoiceId: f[C].id }));
    assert.deepEqual([await hal(C), await hal(ikiz)], [[[400, 100, [300]], ["100:-"]], [[400, 100, [300]], ["100:-"]]]);
    await p.ok("bağ kalkar", duzelt(C, { invoiceId: "" }));
    assert.deepEqual(await hal(C), [[400, 0, [400]], ["100:işaretli"]]);
  });

  it("Silinenler'den dönen ödeme: dayandığı kayıt arada silindiyse işareti dönmez, duruyorsa döner", async () => {
    const [C, D] = [await cari("Dönen Ödeme"), await cari("Dönen Ödeme, Kaydı Duran")];
    const kayit = {};
    for (const id of [C, D]) {
      await p.kayit(id, "in", 100, GUN);
      kayit[id] = (await p.supheli(id, 400, GUN)).record.id;
      await p.ok("ödeme silinir", p.api.del(p.w(`accounts/${id}/entries/${(await tek(id)).id}?cashForce=1`)));
    }
    await p.ok("kayıt silinir", p.api.del(p.w(`accounts/${C}/doubtful/${kayit[C]}`)));
    const list = await p.ok("Silinenler", p.api.get(at("/api/admin/trash", company)));
    for (const item of (list.items || list).filter(row => row.kind !== "doubtful" && row.title.includes("Dönen Ödeme"))) await p.ok("geri yükle", p.api.post(at("/api/admin/trash/restore", company), { id: item.id, force: true }));
    await p.supheli(C, 400, ONCE);
    assert.deepEqual([await hal(C), await hal(D)], [[[400, 100, [300]], ["100:-"]], [[400, 0, [400]], ["100:işaretli"]]]);
  });

  it("eski kaydı kapatan ödeme o kaydındır: yeni kayıt alınınca eski kayıt yeniden açılmaz", async () => {
    const C = await cari("Eski Kayıt");
    await p.supheli(C, 100, "2026-11-03");
    await p.kayit(C, "in", 100, GUN);
    await p.supheli(C, 300, GUN);
    assert.deepEqual(await oku(C), [400, 100, [0, 300]]);
    assert.deepEqual(await normal(C), ["100:-"]);
  });

  it("yanlış alınmış eski kayıt silinince hiç alınmamış gibi: aynı gün önce ödenen para sonraki kayıttan düşmez; geri yüklenince eski hâline döner", async () => {
    const [C, ikiz, U] = [await cari("Yanlış Eski Kayıt"), await cari("Yanlış Eski Kayıt İkizi"), await cari("Kutusu Kaldırılmış")];
    const eski = (await p.supheli(C, 100, "2026-11-05")).record.id;
    for (const id of [C, ikiz]) {
      await p.kayit(id, "in", 60, GUN);
      await p.supheli(id, 300, GUN);
    }
    assert.deepEqual([await hal(C), await hal(ikiz)], [[[440, 100, [40, 300]], ["60:-"]], [[440, 140, [300]], ["60:işaretli"]]]);
    await p.ok("eski kayıt silinir", p.api.del(p.w(`accounts/${C}/doubtful/${eski}`)));
    assert.deepEqual(await hal(C), await hal(ikiz), "ikizi gibi");
    await p.ok("önceki güne", duzelt(C, { date: ONCE }));
    assert.deepEqual(await hal(C), [[440, 140, [300]], ["60:-"]], "işaret programındır, düzeltince yeniden belirlenir");
    await p.ok("geri", duzelt(C, { date: GUN }));
    assert.deepEqual(await hal(C), await hal(ikiz), "yine ikizi gibi");
    const list = await p.ok("Silinenler", p.api.get(at("/api/admin/trash", company)));
    await p.ok("geri yükle", p.api.post(at("/api/admin/trash/restore", company), { id: (list.items || list).find(row => row.kind === "doubtful" && row.title === "Yanlış Eski Kayıt").id, force: true }));
    assert.deepEqual(await hal(C), [[440, 100, [40, 300]], ["60:-"]], "geri yüklenince");
    // Kullanıcı kutuyu kendisi kaldırdıysa iki kayıttan biri silinince de kalkık kalır.
    await p.kayit(U, "in", 60, GUN);
    const ilk = (await p.supheli(U, 100, GUN)).record.id;
    await p.supheli(U, 300, GUN);
    await p.ok("kutu kaldırılır", duzelt(U, { doubtfulSkip: false }));
    await p.ok("ilki silinir", p.api.del(p.w(`accounts/${U}/doubtful/${ilk}`)));
    assert.deepEqual(await hal(U), [[440, 200, [240]], ["60:-"]]);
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
