// 2.5.8 (S-258-35 ve S-258-136 = A) — Gider Ödemesi kutularının sırası sonucu değiştirmez: kutu konunca, kalkınca, geriye tarihli işaretli ödeme eklenince, silinince ve geri yüklenince aynı carinin
// öbür işaretli ödemelerinin gideri de yeniden ölçülür; ekran bunu kaydetmeden önce yazar. Kural değişmez: ödeme önce açık borcu kapatır (S-PG-3 = A), cariden alınan para borç olarak kalır
// (S-255-37 = A), sonradan işaretlenen ödemede yalnız kalan kısım giderdir (S-PG-6 = A). Beklenen sayılar ELLE; rastgele bölümde ölçü işaretleme sırasının kendisidir.
// DERS 59: öbür ödemeyi ölçmeyen kod "önce yenisi"nde (bakiye −6.000), yalnız kutuda çalışan kod "unutulan eski ödeme"de, eski ödemenin borca giden payına alınan parayı kapattıran kod "mal arada"da (0),
// silmede her ödemeyi yeniden ölçen kod "eskisi silinir"in ikinci yarısında, iadeli kişide de ölçen kod "iadesi olan kişi"de, kaydedilen sayıdan başka sayı söyleyen ön izleme her hücrede düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { ACC, bootGO, esit, must, red } from "./gider-odemesi-255-ortak.mjs";

describe("2.5.8 — Gider Ödemesi: kutuların işaretlenme sırası sonucu değiştirmez (S-258-136)", { timeout: 600_000 }, () => {
  let go;
  let n = 0;
  // Saat akar: yazım ile düzeltme anı ayrılsın (baştan mı sonradan mı işaretlendi).
  before(async () => { go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } }); });
  after(() => go?.server.close());

  const kisi = async (ad = "Ortak") => go.cari(`${ad} ${(n += 1)}`, "other");
  const al = (c, amount, date) => go.yaz(c, { kind: "in", amount, date });
  const ode = async (c, amount, date) => ({ id: (await go.odeme(c, amount, date)).entryId, amount, date });
  const giderYaz = async (c, amount, date) => ({ id: (await go.gider(c, amount, date)).entryId, amount, date });
  const kutu = (c, o, on = true) => go.duzelt(c, o.id, { kind: "out", amount: o.amount, date: o.date, expense: on, ...(on ? { expenseCode: "rent" } : {}) });
  const sor = (c, { id = "", amount, date }, ek = "") => must("ön okuma", go.api.get(`${ACC}/${c}/open-payable?date=${date}&amount=${amount}${id ? `&payment=${id}` : ""}${ek}`));
  const islemler = id => go.store.all("SELECT json_extract(payload_json, '$.op') AS op FROM audit_events WHERE entity_id = ? AND type = 'account.entry.expense' ORDER BY rowid", id).map(row => row.op);
  /** [bakiye, ödemelerin gideri…] */
  const hal = async (c, ...odemeler) => [await go.bakiye(c), ...odemeler.map(o => go.tutar(o.id))];
  /** 1 Ekim'de 10.000 alındı, 5 Ekim'de 6.000'lik mal. */
  const ortak = async () => { const c = await kisi(); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05"); return c; };
  const digeri = (from, to) => ({ others: [{ date: "2026-10-20", amount: 4000, from, to }] });

  for (const ters of [false, true]) it(`ikisi de sonradan işaretlendi, önce ${ters ? "yenisi" : "eskisi"}: gider 2.000 + 4.000, borcumuz 10.000; eskisinin kutusu kalkınca 4.000`, async () => {
    const c = await ortak();
    const [eski, yeni] = [await ode(c, 8000, "2026-10-10"), await ode(c, 4000, "2026-10-20")];
    esit(await hal(c, eski, yeni), [-4000, 0, 0], "işaretlenmeden");
    for (const o of ters ? [yeni, eski] : [eski, yeni]) {
      const soz = await sor(c, o);
      const yanit = await kutu(c, o);
      assert.equal(soz.expense, go.tutar(o.id), "cümledeki gider = yazılan");
      assert.equal(yanit.expenseWritten.amount, soz.expense, "yanıttaki gider");
      if (o === eski) esit({ others: soz.others }, ters ? digeri(0, 4000) : { others: undefined }, "öbür ödemenin cümlesi");
    }
    esit(await hal(c, eski, yeni), [-10000, 2000, 4000]);
    esit(await sor(c, eski, "&box=clear"), { date: "2026-10-10", ...digeri(4000, 0) }, "kutu kaldırılırken");
    await kutu(c, eski, false);
    esit(await hal(c, eski, yeni), [-4000, 0, 0], "kutu kalktı: 8.000 alınan paradan, 4.000 maldan düşer");
    await kutu(c, eski);
    esit(await hal(c, eski, yeni), [-10000, 2000, 4000], "yeniden konunca");
    await go.mutabakat("sıra");
  });

  it("unutulan eski ödeme sonradan işaretli yazılır, silinir, geri yüklenir", async () => {
    const c = await ortak();
    const yeni = await giderYaz(c, 4000, "2026-10-20");
    esit(await hal(c, yeni), [-12000, 0], "tek başına mal borcunu kapatır");
    esit(await sor(c, { amount: 8000, date: "2026-10-10" }), { date: "2026-10-10", open: 6000, received: 10000, ...digeri(0, 4000) });
    const eski = await giderYaz(c, 8000, "2026-10-10");
    esit(await hal(c, eski, yeni), [-10000, 2000, 4000]);
    esit(islemler(yeni.id), ["create", "resplit"]);
    await go.sil(c, eski.id);
    esit(await hal(c, yeni), [-12000, 0], "eklenen silinince eski hâl");
    await go.geriAl(eski.id);
    esit(await hal(c, eski, yeni), [-10000, 2000, 4000], "geri yüklenince");
    // Gideri bu kuralla değişmemiş ödeme silmede yerinde kalır (2.5.7'deki gibi).
    const d = await ortak();
    const [once, sonra] = [await giderYaz(d, 8000, "2026-10-10"), await giderYaz(d, 4000, "2026-10-20")];
    await go.sil(d, once.id);
    esit(await hal(d, sonra), [-16000, 4000], "tarih sırasıyla girilmişken eskisi silinir: 10.000 alınan + 6.000 mal, 4.000 gider");
    await go.mutabakat("unutulan ödeme");
  });

  // Sekizinci bağımsız kontrolün üç bulgusu: not düzeltmesi, kutusuz eklenen büyük ödeme, ikisi birden silinip geri yüklenen ödemeler.
  it("aynı gün iki işaretli ödeme yazılır: birincinin gideri değişmez, borcumuz 10.000", async () => {
    for (const [ilk, ikinci, giderler] of [[4000, 14000, [0, 12000]], [8000, 4000, [2000, 4000]], [6000, 3000, [0, 3000]]]) {
      const c = await ortak();
      const birinci = await giderYaz(c, ilk, "2026-10-10");
      esit((await sor(c, { amount: ikinci, date: "2026-10-10" })).others || [], [], "kaydetmeden önce");
      const sonraki = await giderYaz(c, ikinci, "2026-10-10");
      esit([await hal(c, birinci, sonraki), islemler(birinci.id)], [[-10000, ...giderler], ["create"]], `${ilk} + ${ikinci}`);
    }
  });
  it("rastgele: kayıtlar tarih sırasıyla yazılırken önceki işaretli ödemelerin gideri hiç değişmez", async () => {
    let t = 258008;
    const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
    let ayniGun = 0;
    for (let i = 0; i < 30; i += 1) {
      const c = await kisi("Sırayla");
      const odemeler = [];
      const gunler = Array.from({ length: 7 + Math.floor(r() * 4) }, () => 1 + Math.floor(r() * 5)).sort((x, y) => x - y);
      for (const [n, g] of gunler.entries()) {
        const [date, amount, tur] = [`2026-10-0${g}`, 500 * (1 + Math.floor(r() * 24)), r()];
        if (n === 0 || tur < 0.12) await al(c, amount, date);
        else if (n === 1 || tur < 0.35) await go.alis(c, amount, date);
        else if (tur < 0.42) await go.yaz(c, { kind: r() < 0.5 ? "credit" : "debt", amount, date });
        else {
          const once = odemeler.map(o => go.tutar(o.id));
          const o = await giderYaz(c, amount, date);
          esit(odemeler.map(x => go.tutar(x.id)), once, `${i}: ${date} ${amount}`);
          ayniGun += odemeler.some(x => x.date === date) ? 1 : 0;
          odemeler.push(o);
        }
      }
    }
    assert.ok(ayniGun > 20, `aynı gün ikinci ödeme ${ayniGun} kez`);
  });
  it("aynı kişide üçüncü bir işaretli ödeme varken de sıra sonucu değiştirmez: gider 20.000 + 20.000 + 1.000, borcumuz 10.000", async () => {
    for (const gun of ["2026-08-25", "2026-10-25"]) for (const bastan of [true, false]) for (const ters of [false, true]) {
      const c = await kisi();
      const ucuncu = async () => {
        if (bastan) return giderYaz(c, 1000, gun);
        const o = await ode(c, 1000, gun);
        await kutu(c, o);
        return o;
      };
      const once = gun < "2026-09" ? await ucuncu() : null;
      await al(c, 10000, "2026-09-01");
      const eski = await ode(c, 50000, "2026-09-10");
      await go.alis(c, 30000, "2026-09-15");
      const yeni = await ode(c, 20000, "2026-09-20");
      const ek = once || await ucuncu();
      for (const o of ters ? [yeni, eski] : [eski, yeni]) await kutu(c, o);
      esit(await hal(c, eski, yeni, ek), [-10000, 20000, 20000, 1000], `${gun} ${bastan ? "baştan" : "sonradan"} işaretli, önce ${ters ? "yenisi" : "eskisi"}`);
    }
  });
  it("yeninin notu düzeltilse de eskisi silinince eski hâline döner", async () => {
    const c = await ortak();
    const yeni = await giderYaz(c, 4000, "2026-10-20");
    const eski = await giderYaz(c, 8000, "2026-10-10");
    await go.duzelt(c, yeni.id, { kind: "out", amount: 4000, date: "2026-10-20", note: "ekim kirası", expense: true, expenseCode: "rent" });
    await go.sil(c, eski.id);
    esit(await hal(c, yeni), [-12000, 0]);
  });
  for (const tutar of [8000, 14000, 18000]) it(`unutulan eski ödeme (${tutar}) önce kutusuz yazılır, kutusu sonra konur: borcumuz 10.000`, async () => {
    const c = await ortak();
    const yeni = await giderYaz(c, 4000, "2026-10-20");
    const eski = await ode(c, tutar, "2026-10-10");
    const soz = await sor(c, eski);
    esit([soz.expense, soz.received, { others: soz.others }], [tutar - 6000, 10000, digeri(0, 4000)], "kaydetmeden önce");
    await kutu(c, eski);
    esit(await hal(c, eski, yeni), [-10000, tutar - 6000, 4000]);
  });
  for (const [ad, silme, geri] of [["eskisi önce silinir, önce döner", [0, 1], [0, 1]], ["eskisi önce silinir, sonra döner", [0, 1], [1, 0]], ["yenisi önce silinir, önce döner", [1, 0], [1, 0]], ["yenisi önce silinir, sonra döner", [1, 0], [0, 1]]]) {
    it(`ikisi birden silinip geri yüklenir (${ad}): ilk hâl`, async () => {
      for (const sirali of [false, true]) {
        const c = await ortak();
        const yaz = { eski: () => giderYaz(c, 8000, "2026-10-10"), yeni: () => giderYaz(c, 4000, "2026-10-20") };
        const o = {};
        for (const ad2 of sirali ? ["eski", "yeni"] : ["yeni", "eski"]) o[ad2] = await yaz[ad2]();
        const liste = [o.eski, o.yeni];
        for (const i of silme) await go.sil(c, liste[i].id);
        for (const i of geri) await go.geriAl(liste[i].id);
        esit(await hal(c, ...liste), [-10000, 2000, 4000], sirali ? "tarih sırasıyla yazılmış" : "önce yenisi yazılmış");
      }
    });
  }

  for (const ters of [false, true]) it(`mal iki ödemenin arasında alındı, önce ${ters ? "yenisi" : "eskisi"}: gider 20.000 + 20.000, borcumuz 10.000`, async () => {
    const c = await kisi();
    await al(c, 10000, "2026-09-01");
    const eski = await ode(c, 50000, "2026-09-10");
    await go.alis(c, 30000, "2026-09-15");
    const yeni = await ode(c, 20000, "2026-09-20");
    for (const o of ters ? [yeni, eski] : [eski, yeni]) {
      const soz = await sor(c, o);
      await kutu(c, o);
      assert.equal(soz.expense, go.tutar(o.id), "cümledeki gider = yazılan");
    }
    esit(await hal(c, eski, yeni), [-10000, 20000, 20000]);
  });

  it("işaretli ödeme başka cariye taşınır: iki caride de sıra uyar", async () => {
    const [yanlis, dogru] = [await ortak(), await ortak()];
    const [y1, d1] = [await giderYaz(yanlis, 4000, "2026-10-20"), await giderYaz(dogru, 4000, "2026-10-20")];
    const eski = await giderYaz(yanlis, 8000, "2026-10-10");
    esit(await hal(yanlis, eski, y1), [-10000, 2000, 4000]);
    await go.duzelt(yanlis, eski.id, { kind: "out", amount: 8000, date: "2026-10-10", accountId: dogru });
    esit([await hal(yanlis, y1), await hal(dogru, eski, d1)], [[-12000, 0], [-10000, 2000, 4000]]);
  });

  // S-258-137 = A (BİLİNEN SINIR): kapattığı borcun tarihi ya da kendisi sonradan değişen ödeme yerinde kalır, sonraki ödeme eklenince de; kılavuzdaki yol (kutuyu kaldırıp yeniden koymak) doğrusunu verir.
  // Dokuzuncu bağımsız kontrol: kutusu sonradan konmuş ödemenin kapattığı mal, ondan sonra yazılan işaretli ödemede bir daha açık sayılıyordu (borç 5.000, gider 9.000).
  it("kutusu sonradan konmuş ödemeden sonra işaretli yeni ödeme: 11.000'in tamamı gider, borcumuz 7.000; form da açık borç 0 der", async () => {
    const c = await kisi();
    await al(c, 7000, "2026-09-02");
    const eski = await ode(c, 9000, "2026-09-08");
    await go.alis(c, 2000, "2026-09-12");
    await kutu(c, eski);
    const soz = await sor(c, { amount: 11000, date: "2026-09-26" });
    esit([soz.open, soz.received], [0, 7000], "formun söylediği");
    const yeni = await giderYaz(c, 11000, "2026-09-26");
    esit(await hal(c, eski, yeni), [-7000, 7000, 11000], "yazılınca");
  });
  // 8.000 kutusuz kalınca alınan 10.000'in 8.000'ini geri verir; 4.000'lik mal bir kez kapanır: baştan işaretli son ödeme de yeniden ölçülmezse iki kez kapanıp +2.000 çıkar.
  it("eski ödemenin kutusu kalkınca arkadaki iki ödeme de sırayla ölçülür: gider 2.000 + 4.000, borcumuz 2.000", async () => {
    const c = await kisi();
    await al(c, 10000, "2026-09-01");
    const ilk = await giderYaz(c, 8000, "2026-09-05");
    const orta = await ode(c, 6000, "2026-09-10");
    await kutu(c, orta);
    await go.alis(c, 4000, "2026-09-15");
    const son = await giderYaz(c, 4000, "2026-09-20");
    esit(await hal(c, ilk, orta, son), [-10000, 8000, 6000, 0], "kutu kalkmadan");
    const soz = await sor(c, ilk, "&box=clear");
    esit(soz.others, [{ date: "2026-09-10", amount: 6000, from: 6000, to: 2000 }, { date: "2026-09-20", amount: 4000, from: 0, to: 4000 }], "ekranın cümlesi");
    await kutu(c, ilk, false);
    esit(await hal(c, ilk, orta, son), [-2000, 0, 2000, 4000], "kutu kalkınca");
  });
  // Onuncu bağımsız kontrolün üç örneği.
  it("tutarı küçültülmüş işaretli ödemeden sonra yeni işaretli ödeme: 4.000 + 5.000 malın 6.000'ini kapatır, 3.000 gider, borcumuz 10.000", async () => {
    const c = await kisi();
    await al(c, 10000, "2026-09-01");
    await go.alis(c, 6000, "2026-09-02");
    const eski = await giderYaz(c, 8000, "2026-09-05");
    await go.duzelt(c, eski.id, { kind: "out", amount: 4000, date: "2026-09-05", expense: true, expenseCode: "rent" });
    const yeni = await giderYaz(c, 5000, "2026-09-10");
    esit(await hal(c, eski, yeni), [-10000, 0, 3000]);
  });
  it("eski ödemenin kutusu kalkınca arkadaki TEK kutulu ödeme de ölçülür: gider 2.000, hesap kapalı", async () => {
    const c = await kisi();
    await al(c, 10000, "2026-09-01");
    const ilk = await giderYaz(c, 12000, "2026-09-05");
    await go.alis(c, 4000, "2026-09-15");
    const son = await giderYaz(c, 4000, "2026-09-20");
    esit(await hal(c, ilk, son), [-10000, 12000, 0], "kutu kalkmadan");
    esit((await sor(c, ilk, "&box=clear")).others, [{ date: "2026-09-20", amount: 4000, from: 0, to: 2000 }], "ekranın cümlesi");
    await kutu(c, ilk, false);
    esit(await hal(c, ilk, son), [0, 0, 2000], "kutu kalkınca");
  });
  for (const [ilkTutar, sonTutar, kutulu, kutusuz] of [[8000, 4000, [-10000, 2000, 4000], [-6000, 2000, 0]], [4000, 3000, [-10000, 0, 1000], [-9000, 0, 0]]]) it(`aynı gün iki kutulu ödeme (${ilkTutar} ve ${sonTutar}), ikincinin kutusu kalkar: birincinin gideri değişmez, baştan kutusuz yazılmış gibi`, async () => {
    const sayilar = [];
    for (const kaldir of [true, false]) {
      const c = await kisi();
      await go.alis(c, 6000, "2026-10-01");
      await al(c, 10000, "2026-10-05");
      const ilk = await giderYaz(c, ilkTutar, "2026-10-10");
      const son = await (kaldir ? giderYaz : ode)(c, sonTutar, "2026-10-10");
      if (kaldir) {
        esit(await hal(c, ilk, son), kutulu, "iki kutu");
        await kutu(c, son, false);
      }
      sayilar.push(await hal(c, ilk, son));
    }
    esit(sayilar, [kutusuz, kutusuz], "kutusu kalkan ve baştan kutusuz");
  });
  for (const ters of [false, true]) it(`kişide kutusuz duran ödeme varken unutulan iki ödeme, önce ${ters ? "yenisi" : "eskisi"}: gider 2.000 + 4.000, borcumuz 9.000`, async () => {
    const c = await kisi();
    await al(c, 10000, "2026-09-01");
    await go.alis(c, 6000, "2026-09-02");
    await ode(c, 1000, "2026-09-03");
    const yeni = await giderYaz(c, 4000, "2026-09-20");
    const unutulan = [await ode(c, 5000, "2026-09-08"), await ode(c, 3000, "2026-09-10")];
    for (const o of ters ? unutulan.slice().reverse() : unutulan) await kutu(c, o);
    esit(await hal(c, ...unutulan, yeni), [-9000, 0, 2000, 4000]);
  });
  for (const ters of [false, true]) it(`unutulan İKİ eski ödeme kutusuz yazılıp kutuları sonra konur, önce ${ters ? "yenisi" : "eskisi"}: borcumuz 10.000`, async () => {
    const c = await kisi();
    await go.alis(c, 6000, "2026-10-01");
    await al(c, 10000, "2026-10-05");
    const yeni = await giderYaz(c, 4000, "2026-10-20");
    const unutulan = [await ode(c, 5000, "2026-10-08"), await ode(c, 3000, "2026-10-10")];
    for (const o of ters ? unutulan.slice().reverse() : unutulan) await kutu(c, o);
    esit(await hal(c, ...unutulan, yeni), [-10000, 0, 2000, 4000], "iki kutudan sonra");
  });
  it("kapattığı borç ileri alınan ödeme yerinde kalır, sonra yazılanın gideri tamdır (50.000); borcu silinende 42.000, kutusu kaldırılıp konunca 50.000", async () => {
    const c = await kisi();
    await al(c, 50000, "2026-09-02");
    const borc = (await go.alacak(c, 8000, "2026-09-05")).entryId;
    const eski = await giderYaz(c, 20000, "2026-09-26");
    await go.duzelt(c, borc, { kind: "credit", amount: 8000, date: "2026-09-27", note: "x" });
    const yeni = await giderYaz(c, 20000, "2026-10-26");
    esit(await hal(c, eski, yeni), [-50000, 12000, 20000], "tarihi ileri alındı");
    await kutu(c, eski, false);
    await kutu(c, eski);
    esit(await hal(c, eski, yeni), [-50000, 20000, 12000], "kutu kaldırılıp konunca");
    const d = await kisi();
    await al(d, 50000, "2026-09-02");
    const silinen = (await go.alacak(d, 8000, "2026-09-05")).entryId;
    const tek = await giderYaz(d, 20000, "2026-09-26");
    await go.sil(d, silinen);
    esit(await hal(d, tek), [-42000, 12000], "borç silindi");
    await kutu(d, tek, false);
    await kutu(d, tek);
    esit(await hal(d, tek), [-50000, 20000], "kutu kaldırılıp konunca");
  });

  it("para alınmamışsa, iadesi varsa ve karşılığı ayrıca yazıldıysa öbür ödemeye dokunulmaz", async () => {
    const c = await kisi("Para Alınmamış");
    await go.alis(c, 6000, "2026-10-05");
    const [a1, a2] = [await ode(c, 8000, "2026-10-10"), await ode(c, 4000, "2026-10-20")];
    await kutu(c, a2);
    assert.equal((await sor(c, a1)).others, undefined);
    await kutu(c, a1);
    esit([await go.bakiye(c), go.tutar(a1.id) + go.tutar(a2.id), islemler(a2.id)], [0, 6000, ["mark"]], "para alınmamış");

    const d = await kisi("İadeli"); // kapalı konu 1.4: iadesi olan kişide ölçü bugünkü gibi
    await al(d, 10000, "2026-10-01");
    const f = await go.alis(d, 6000, "2026-10-05");
    const belge = await must("fatura", go.api.get(`/api/workspace/invoices/${f.id}`));
    await must("alış iadesi", go.api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: d, originalId: f.id, issueDate: "2026-10-06", lines: [{ originLineId: belge.lines[0].id, name: "Hizmet", qty: 0.5, unitPrice: 6000, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }));
    const d2 = await giderYaz(d, 2000, "2026-10-20");
    assert.equal((await sor(d, { amount: 8000, date: "2026-10-10" })).others, undefined);
    const d1 = await giderYaz(d, 8000, "2026-10-10");
    esit([go.tutar(d1.id), go.tutar(d2.id), islemler(d2.id)], [2000, 0, ["create"]], "iadesi olan kişi: 2.5.7'nin gerçek koduyla aynı");

    const e = await ortak();
    const e2 = await ode(e, 12000, "2026-10-20"); // 10.000 alınan para + 2.000 mal
    const e3 = await ode(e, 9000, "2026-10-25"); // 4.000 mal + 5.000 avans
    await must("Karşılığını Yaz", go.karsiliginiYaz([{ entryId: e3.id, amount: 5000, expenseCode: "rent" }]));
    await kutu(e, e2);
    esit([go.tutar(e3.id), islemler(e3.id)], [5000, ["offset"]], "Karşılığını Yaz ile yazılan yerinde");
    await go.mutabakat("dokunulmayanlar");
  });

  it("kutunun konuşu, gideri 0 çıksa da iz bırakır; notu düzeltilen ödeme 'yazılırken işaretlendi' sayılmayı sürdürür", async () => {
    const c = await kisi();
    await go.alis(c, 6000, "2026-10-05");
    const o = await giderYaz(c, 4000, "2026-10-20");
    await go.duzelt(c, o.id, { kind: "out", amount: 4000, date: "2026-10-20", note: "kira" });
    esit([go.tutar(o.id), islemler(o.id)], [0, ["create"]]);
  });

  it("rastgele: hangi sırayla işaretlenirse işaretlensin aynı bakiye, aynı gecikmiş, aynı giderler; ön okuma yazılanı söyler", async () => {
    let t = 258136;
    const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
    const gun = (en = 60) => new Date(Date.UTC(2026, 8, 1 + Math.floor(r() * en))).toISOString().slice(0, 10);
    const tutar = () => 500 * (1 + Math.floor(r() * 24));
    let degisen = 0;
    for (let i = 0; i < 24; i += 1) {
      const isler = [["al", tutar(), gun(25)], ...Array.from({ length: 1 + Math.floor(r() * 3) }, () => ["mal", tutar(), gun()]), ...Array.from({ length: 2 + Math.floor(r() * 3) }, () => ["ode", tutar(), gun(), r() < 0.25 ? gun() : ""])].sort((a, b) => (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0));
      const sonuc = [];
      for (const yon of ["eskiden yeniye", "yeniden eskiye", "karışık"]) {
        const c = await kisi("Rastgele");
        const odemeler = [];
        for (const [tur, amount, date, yeniGun] of isler) {
          if (tur === "al") await al(c, amount, date);
          else if (tur === "mal") await go.alis(c, amount, date);
          else {
            const o = await ode(c, amount, date);
            odemeler.push({ ...o, date: yeniGun || date }); // dörtte birinin tarihi kutusuyla birlikte değişir
          }
        }
        const sira = yon === "eskiden yeniye" ? odemeler : yon === "yeniden eskiye" ? [...odemeler].reverse() : [...odemeler].sort(() => r() - 0.5);
        for (const o of sira) {
          const once = new Map(odemeler.map(x => [x.id, go.tutar(x.id)]));
          const soz = await sor(c, o);
          await kutu(c, o);
          const oteki = odemeler.filter(x => x !== o && once.get(x.id) !== go.tutar(x.id)).map(x => ({ date: x.date, amount: x.amount, from: once.get(x.id), to: go.tutar(x.id) })).sort((x, y) => x.date.localeCompare(y.date));
          esit([soz.expense, soz.others || []], [go.tutar(o.id), oteki], `${i} ${yon}: ön okuma ${JSON.stringify(isler)}`);
          degisen += oteki.length;
        }
        const { totals } = await go.kart(c);
        const son = [totals.balance, totals.overdueDebt, odemeler.map(o => go.tutar(o.id)).join("/")];
        sonuc.push(son);
        // İkiz: birkaç ödeme karışık sırayla silinip karışık sırayla geri yüklenir; biri kutusundan çıkıp geri konur. Sonuç hiç yapılmamışla aynı.
        const secilen = odemeler.filter(() => r() < 0.6);
        for (const o of [...secilen].sort(() => r() - 0.5)) await go.sil(c, o.id);
        for (const o of [...secilen].sort(() => r() - 0.5)) await go.geriAl(o.id);
        const oku = async () => { const k = (await go.kart(c)).totals; return [k.balance, k.overdueDebt, odemeler.map(o => go.tutar(o.id)).join("/")]; };
        esit(await oku(), son, `${i} ${yon}: sil + geri yükle (${secilen.length}) ${JSON.stringify(isler)}`);
        const biri = odemeler[Math.floor(r() * odemeler.length)];
        await kutu(c, biri, false);
        await kutu(c, biri);
        esit(await oku(), son, `${i} ${yon}: kutuyu kaldır + koy ${JSON.stringify(isler)}`);
      }
      esit(sonuc.slice(1), [sonuc[0], sonuc[0]], `${i}: ${JSON.stringify(isler)}`);
    }
    assert.ok(degisen >= 5, `ön koşul: öbür ödemenin gideri en az beş kez değişti (${degisen})`);
    await go.mutabakat("rastgele");
  });

  it("başka carinin ödemesi sorulmaz (404), tutarsız istek eskisi gibi", async () => {
    const [c, d] = [await ortak(), await ortak()];
    const o = await ode(c, 4000, "2026-10-20");
    red(await go.api.get(`${ACC}/${d}/open-payable?date=2026-10-20&payment=${o.id}&amount=4000&box=clear`), 404, undefined);
    esit(await must("ön okuma", go.api.get(`${ACC}/${d}/open-payable?date=2026-10-20`)), { date: "2026-10-20", open: 6000, received: 10000 });
  });
});
