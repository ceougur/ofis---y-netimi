// 2.5.5 S-255-12 = A ("Ödeme ilk faturada kalsın.") — Düzenle ile yeniden yazılan faturanın cari, Kasa ve stok satırları düzenlemeden ÖNCE durdukları yerde kalır.
//
// NASIL BOZULUR (hücreler bu listeden): aynı gün aynı vadeli iki faturadan ilki / ikincisi / üç faturanın ortadaki düzeltilir, tutarı değişir · aynı gün tahsilat, formda peşin, formda çek ·
//   Mevcut Borç kartı, kendi taksit kartı · alış yönü · carisi değişir · aynı gün alış + satış olan stok kartı · başkasının faturası düzeltilir · 2.5.4'te sırası kaymış fatura · şüpheli alacak.
// KÂHİN (ders 5): sayılar iş emrinin hücre tablosundan elle; programdan türetilmedi. DERS 59: her hücrenin yanında hangi yanlış kodun ne vereceği yazar.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { dosyaAc, hucre, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { createClient, createUser, removeTestDir } from "./helpers.mjs";

const ESKI = tagsAvailable(["v2.5.4"]) ? "v2.5.4" : "ace3aad17";
const VADE = "2026-12-02";
const acilan = [];
const ac = async (...args) => { const D = await dosyaAc(...args); acilan.push(D); return D; };
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });

/** Y: 02.11'de F1 1.200 ve F2 2.400 (vade 02.12); 10.11'de bağsız 900. */
async function Y(D, { kind = "sale", odeme = 900 } = {}) {
  const C = await D.cari("Yılmaz", kind === "purchase" ? "supplier" : "customer");
  const F1 = await D.fatura(C, "2026-11-02", { kind, net: 1200, vade: VADE });
  const F2 = await D.fatura(C, "2026-11-02", { kind, net: 2400, vade: VADE });
  D.gun("2026-11-10");
  if (odeme) await D.kayit(C, kind === "purchase" ? "out" : "in", odeme, "2026-11-10");
  return { C, F1, F2 };
}
/** 0r — her düzenlemeden sonra: bakiye, Kasa toplamı, stok miktarı aynı (tutar değişmediyse) ve Mutabakat Testi yeşil. */
const toplamlar = D => ({
  cari: D.satirlar("SELECT account_id AS c, ROUND(SUM(CASE WHEN kind IN ('debt','out') THEN amount ELSE -amount END), 2) AS n FROM account_entries GROUP BY 1 ORDER BY 1"),
  kasa: D.satirlar("SELECT ROUND(SUM(CASE WHEN kind = 'in' THEN amount ELSE -amount END), 2) AS n FROM account_entries WHERE kind IN ('in','out')"),
  stok: D.satirlar("SELECT item_id AS i, SUM(CASE WHEN kind = 'in' THEN qty ELSE -qty END) AS n FROM stock_moves GROUP BY 1 ORDER BY 1"),
});
async function ayni(D, ad, is) {
  const once = toplamlar(D);
  await is();
  assert.deepEqual(toplamlar(D), once, `${ad}: bakiye, kasa ve stok toplamı değişmez`);
  await D.mutabakat(ad);
}

describe("Düzenlenen fatura yerinde kalır (S-255-12)", () => {
  it("0a, 0b: ilk faturanın açıklaması iki kez, sonra tutarı düzeltilir — ödeme ilk faturada kalır", async () => {
    const D = await ac("2026-11-02");
    const { F1, F2 } = await Y(D);
    assert.deepEqual(await D.acik(F1, F2), [300, 2400], "düzenlemeden önce");
    await ayni(D, "0a", () => D.duzenle(F1, { note: "bir" }));
    assert.deepEqual(await D.acik(F1, F2), [300, 2400], "0a birinci kayıt (bugünkü: 1.200 / 1.500)");
    D.gun("2026-11-11");
    await ayni(D, "0a", () => D.duzenle(F1, { note: "iki" }));
    assert.deepEqual(await D.acik(F1, F2), [300, 2400], "0a ikinci kayıt");
    await D.fiyat(F1, 1300);
    assert.deepEqual(await D.acik(F1, F2), [400, 2400], "0b (bugünkü: 1.300 / 1.500)");
    await D.mutabakat("0b");
  });

  it("0c: ikinci faturanın açıklaması", async () => {
    const D = await ac("2026-11-02");
    const { F1, F2 } = await Y(D);
    await ayni(D, "0c", () => D.duzenle(F2, { note: "ikinci" }));
    assert.deepEqual(await D.acik(F1, F2), [300, 2400], "0c (satırı başa alan: 1.200 / 1.500)");
  });

  it("0d: üç faturanın ortadakinin tutarı", async () => {
    const D = await ac("2026-11-02");
    const B = await D.cari("Üç Faturalı");
    const uc = [];
    for (const net of [1200, 2400, 600]) uc.push(await D.fatura(B, "2026-11-02", { net, vade: VADE }));
    D.gun("2026-11-10");
    await D.kayit(B, "in", 1500, "2026-11-10");
    await D.fiyat(uc[1], 2000);
    assert.deepEqual(await D.acik(...uc), [0, 1700, 600], "0d (bugünkü: 0 / 2.000 / 300; başa alan: 1.200 / 500 / 600)");
    await D.mutabakat("0d");
  });

  it("0e, 0f, 0g: aynı günün cari ekstresi — borç satırı, formdaki peşin ve formdaki çek birlikte yerinde", async () => {
    const D = await ac("2026-11-02");
    const A = await D.cari("Peşinsiz");
    const a = await D.fatura(A, "2026-11-02", { net: 1200, vade: VADE });
    await D.kayit(A, "in", 500, "2026-11-02");
    await ayni(D, "0e", () => D.duzenle(a, { note: "x" }));
    assert.deepEqual(await D.ekstre(A), ["+1200 → 1200", "-500 → 700"], "0e (bugünkü: −500 → −500, +1.200 → 700)");
    const B = await D.cari("Peşinli");
    const b = await D.fatura(B, "2026-11-02", { net: 1200, vade: VADE, payment: { cash: [{ amount: 200, method: "cash" }] } });
    await D.kayit(B, "in", 500, "2026-11-02");
    await ayni(D, "0f", () => D.duzenle(b, { note: "x" }));
    assert.deepEqual(await D.ekstre(B), ["+1200 → 1200", "-200 → 1000", "-500 → 500"], "0f (yalnız borç satırını taşıyan: −500 araya girer)");
    const C = await D.cari("Çekli");
    const c = await D.fatura(C, "2026-11-02", { net: 1200, vade: VADE, payment: { cheques: [{ instrument: "cheque", amount: 500, dueDate: "2026-12-20", serialNo: "77", bank: "Ziraat" }] } });
    await D.kayit(C, "in", 300, "2026-11-02");
    await ayni(D, "0g", () => D.duzenle(c, { note: "x" }));
    assert.deepEqual(await D.ekstre(C), ["+1200 → 1200", "-500 → 700", "-300 → 400"], "0g (çeki unutan: −300 → 900, −500 → 400)");
    // Kasa listesi de aynı satırları okur: günün sırası düzenlemeden önceki gibi.
    assert.deepEqual(D.satirlar("SELECT amount FROM account_entries WHERE kind = 'in' ORDER BY date, created_at, rowid").map(row => row.amount), [500, 200, 500, 300], "Kasa sırası");
  });

  it("0g ciro: alışta portföyden ciro edilen çek de alışın yerinde kalır", async () => {
    const D = await ac("2026-11-02");
    const M = await D.cari("Çeki Veren");
    const cek = (await D.yaz("çek al", "cheques", { direction: "in", instrument: "cheque", amount: 500, issueDate: "2026-11-02", dueDate: "2026-12-20", accountId: M, serialNo: "88", bank: "Ziraat" })).id;
    const S = await D.cari("Satıcı", "supplier");
    const f = await D.fatura(S, "2026-11-02", { kind: "purchase", net: 1200, vade: VADE, payment: { endorse: [cek] } });
    await D.kayit(S, "out", 300, "2026-11-02");
    const once = await D.ekstre(S);
    assert.deepEqual(once, ["-1200 → -1200", "+500 → -700", "+300 → -400"]);
    await ayni(D, "ciro", () => D.duzenle(f, { note: "x" }));
    assert.deepEqual(await D.ekstre(S), once, "ciroyu unutan: +300 → −900, +500 → −400");
  });

  it("0h: Mevcut Borç kartı kurulduktan sonra ilk fatura düzeltilir — kart ilk faturayı kapsamayı sürdürür", async () => {
    const D = await ac("2026-11-02");
    const { C, F1, F2 } = await Y(D, { odeme: 0 });
    D.gun("2026-11-03");
    await D.kart(C, "2026-11-03", 1200, 2, "2027-01-15");
    assert.deepEqual(await D.acik(F1, F2), [0, 2400], "düzenlemeden önce");
    await ayni(D, "0h", () => D.duzenle(F1, { note: "x" }));
    assert.deepEqual(await D.acik(F1, F2), [0, 2400], "0h (bugünkü: 1.200 / 1.200)");
  });

  // Son inceleme (s10-para1 3): sonradan eklenen YENİ çek de faturanın ilk anını ve yazanını alıyor, karttan önce verilmiş sayılıyordu: kart Tahsil Edilen 0, Kalan 900 (2.5.4: 120 / 780).
  // Sayılar elle: 900 − 120 = 780; ikinci çek 80 → 700. Karttan ÖNCE faturada olan çek (C2) kartın tahsilatı değildir: kart 780 ile açılır, Kalan 780 kalır.
  it("0h2: Mevcut Borç kartından sonra faturaya eklenen çek karta tahsilat sayılır; yeniden kaydedince de öyle kalır; karttan önceki çek sayılmaz", async () => {
    const D = await ac("2026-11-02");
    const cek = (serialNo, amount, id = "") => ({ instrument: "cheque", amount, dueDate: "2026-12-30", serialNo, bank: "Ziraat", ...(id ? { id } : {}) });
    const formdaki = async f => (await D.oku(`invoices/${f}`)).payment.cheques.map(row => cek(row.serialNo, row.amount, row.id));
    const kart = async C => { const [p] = (await D.oku(`accounts/${C}`)).plans; const { totals, items } = await D.oku(`plans/${p.id}`); return [totals.paid, totals.remaining, items.reduce((sum, item) => sum + item.remaining, 0)]; };
    const bakiye = async C => (await D.oku(`accounts/${C}`)).totals.balance;
    const C1 = await D.cari("Çek Sonradan");
    const f1 = await D.fatura(C1, "2026-11-02", { net: 900, vade: VADE });
    D.gun("2026-11-03");
    await D.kart(C1, "2026-11-03", 900, 3, "2026-12-05");
    D.gun("2026-11-26");
    await D.duzenle(f1, { payment: { cheques: [cek("901", 120)] } });
    assert.deepEqual([await bakiye(C1), ...(await kart(C1))], [780, 120, 780, 780], "çek eklendi (eski anı taşıyan kod: 0 / 900 / 780)");
    for (const tur of ["1. kayıt", "2. kayıt"]) {
      D.gun("2026-11-27");
      await D.duzenle(f1, { note: tur, payment: { cheques: await formdaki(f1) } });
      assert.deepEqual([await bakiye(C1), ...(await kart(C1))], [780, 120, 780, 780], `${tur}: yalnız not`);
    }
    await D.duzenle(f1, { payment: { cheques: [...(await formdaki(f1)), cek("902", 80)] } });
    assert.deepEqual([await bakiye(C1), ...(await kart(C1))], [700, 200, 700, 700], "ikinci çek");
    const C2 = await D.cari("Çek Önceden");
    D.gun("2026-11-02");
    const f2 = await D.fatura(C2, "2026-11-02", { net: 900, vade: VADE, payment: { cheques: [cek("903", 120)] } });
    D.gun("2026-11-03");
    await D.kart(C2, "2026-11-03", 780, 3, "2026-12-05");
    assert.deepEqual([await bakiye(C2), ...(await kart(C2))], [780, 0, 780, 780], "çekli faturanın kartı");
    D.gun("2026-11-27");
    await D.duzenle(f2, { note: "x", payment: { cheques: await formdaki(f2) } });
    assert.deepEqual([await bakiye(C2), ...(await kart(C2))], [780, 0, 780, 780], "yalnız not: önceki çek tahsilat olmaz (çeki 'şimdi' yazan: 120 / 660)");
    await D.mutabakat("0h2");
  });

  // Dar kontrol (dk-inceleme-1 Ç-1, Ç-2). Elle: 900 − 100 − 100 = 700 (yeni senedi eskisi sanan kod: kart 0 / 800); 900 − 300 = 600, karttan sonra eklenen 180 kartın tahsilatıdır (2.5.4: 180 / 600; eski anı
  // koruyan kod: 0 / 780); 300 → 120: borç 780'e çıkar, 600'lük kartın kendisi değişmez (küçülen çeki "şimdi" yazan kod: 120 / 480).
  it("0h3: karttan önceki senetle aynı tutarlı, numarasız yeni senet; karttan önceki çekin tutarı büyür ya da küçülür", async () => {
    const D = await ac("2026-11-02");
    const evrak = (instrument, serialNo, amount, id = "") => ({ instrument, amount, dueDate: "2026-12-30", serialNo, bank: instrument === "cheque" ? "Ziraat" : "", ...(id ? { id } : {}) });
    const idler = async f => (await D.oku(`invoices/${f}`)).payment.cheques.map(row => row.id);
    const kart = async C => { const [p] = (await D.oku(`accounts/${C}`)).plans; const { totals, items } = await D.oku(`plans/${p.id}`); return [(await D.oku(`accounts/${C}`)).totals.balance, totals.paid, totals.remaining, items.reduce((sum, item) => sum + item.remaining, 0)]; };
    const ac1 = async (ad, ilk, kartTutari) => {
      D.gun("2026-11-02");
      const C = await D.cari(ad);
      const f = await D.fatura(C, "2026-11-02", { net: 900, vade: VADE, payment: { cheques: [ilk] } });
      D.gun("2026-11-03");
      await D.kart(C, "2026-11-03", kartTutari, 2, "2026-12-05");
      assert.deepEqual(await kart(C), [kartTutari, 0, kartTutari, kartTutari], `${ad}: kart açılınca`);
      D.gun("2026-11-26");
      return { C, f };
    };
    const ayniTutar = await ac1("Aynı Senet", evrak("note", "", 100), 800);
    const [eskiSenet] = await idler(ayniTutar.f);
    await D.duzenle(ayniTutar.f, { payment: { cheques: [evrak("note", "", 100, eskiSenet), evrak("note", "", 100)] } });
    assert.deepEqual(await kart(ayniTutar.C), [700, 100, 700, 700], "ikinci senet");
    const buyuyen = await ac1("Çek Büyür", evrak("cheque", "911", 120), 780);
    await D.duzenle(buyuyen.f, { payment: { cheques: [evrak("cheque", "911", 300, (await idler(buyuyen.f))[0])] } });
    assert.deepEqual(await kart(buyuyen.C), [600, 180, 600, 600], "120 → 300");
    const kuculen = await ac1("Çek Küçülür", evrak("cheque", "912", 300), 600);
    await D.duzenle(kuculen.f, { payment: { cheques: [evrak("cheque", "912", 120, (await idler(kuculen.f))[0])] } });
    assert.deepEqual(await kart(kuculen.C), [780, 0, 600, 600], "300 → 120");
    await D.mutabakat("0h3");
  });

  it("0i: alış yönü", async () => {
    const D = await ac("2026-11-02");
    const { F1, F2 } = await Y(D, { kind: "purchase" });
    assert.deepEqual(await D.acik(F1, F2), [300, 2400], "düzenlemeden önce");
    await ayni(D, "0i", () => D.duzenle(F1, { note: "x" }));
    assert.deepEqual(await D.acik(F1, F2), [300, 2400], "0i (yalnız satışı taşıyan: 1.200 / 1.500)");
  });

  it("0j: taksitli faturanın tutarı artar, planı aynı kalır — bağsız tahsilat kendi kartında", async () => {
    const D = await ac("2026-11-02");
    const C = await D.cari("Taksitli");
    const F1 = await D.fatura(C, "2026-11-02", { net: 1200, payment: { rest: "installments", installments: { count: 2, firstDue: VADE, everyMonths: 1 } } });
    const F2 = await D.fatura(C, "2026-11-02", { net: 2400, vade: VADE });
    D.gun("2026-11-10");
    await D.kayit(C, "in", 900, "2026-11-10");
    await D.fiyat(F1, 1300);
    const kart = (await D.oku(`accounts/${C}`)).plans[0].id;
    const { items } = await D.oku(`plans/${kart}`);
    assert.deepEqual(items.map(item => item.remaining), [0, 650], "0j kart (bugünkü: 650 + 650)");
    assert.deepEqual(await D.acik(F2), [2150], "0j F2 (bugünkü: 1.500)");
    await D.mutabakat("0j");
  });

  it("0k: carisi değişen fatura yeni caride sona yazılır (bugünkü gibi)", async () => {
    const D = await ac("2026-11-02");
    const A = await D.cari("Eski Cari");
    const B = await D.cari("Yeni Cari");
    const tasinan = await D.fatura(A, "2026-11-02", { net: 1200, vade: VADE });
    const F3 = await D.fatura(B, "2026-11-02", { net: 1000, vade: VADE });
    D.gun("2026-11-10");
    await D.kayit(B, "in", 900, "2026-11-10");
    await D.duzenle(tasinan, { accountId: B });
    assert.deepEqual(await D.acik(F3, tasinan), [100, 1200], "0k (cari koşulunu unutan: 1.000 / 300)");
    await D.mutabakat("0k");
  });

  it("0l, 0m, 0n: aynı gün alış + satış olan stok kartı — alış düzeltilince satışın altına inmez, satıcı değişse de", async () => {
    const D = await ac("2026-11-02");
    const S = await D.cari("Satıcı", "supplier");
    const S2 = await D.cari("Öbür Satıcı", "supplier");
    const M = await D.cari("Müşteri");
    const urun = await D.urun("Defter");
    const kalem = (qty, unitPrice) => [{ itemId: urun, name: "Defter", unit: "Adet", qty, unitPrice, discountRate: 0, vatRate: 0 }];
    const alis = await D.fatura(S, "2026-11-02", { kind: "purchase", scenario: "goods_purchase", lines: kalem(10, 50), vade: VADE });
    await D.fatura(M, "2026-11-02", { lines: kalem(3, 80), vade: VADE });
    assert.deepEqual(await D.stok(urun), ["+10 → 10", "-3 → 7"], "düzenlemeden önce");
    const kartFiyati = async () => (await D.oku(`stock/${urun}`)).unitPrice;
    assert.equal(await kartFiyati(), 50);
    await ayni(D, "0l", () => D.duzenle(alis, { note: "x" }));
    assert.deepEqual(await D.stok(urun), ["+10 → 10", "-3 → 7"], "0l (bugünkü: −3 → −3, +10 → 7)");
    await D.duzenle(alis, { lines: kalem(12, 50) });
    assert.deepEqual(await D.stok(urun), ["+12 → 12", "-3 → 9"], "0m (bugünkü: −3 → −3, +12 → 9)");
    await D.duzenle(alis, { accountId: S2, lines: kalem(10, 50) });
    assert.deepEqual(await D.stok(urun), ["+10 → 10", "-3 → 7"], "0n (stokta da cari koşulu arayan: −3 → −3, +10 → 7)");
    assert.equal(await kartFiyati(), 50, "kartın Alış Fiyatı Düzenle'den etkilenmez");
    await D.mutabakat("0n");
  });

  it("0o: başkasının düzelttiği faturada ilk yazan ve an kalır; düzelten ve an ayrı yazılır, Cari Listesi yeni tutarı hemen gösterir", async () => {
    const D = await ac("2026-11-02");
    const { C, F1 } = await Y(D, { odeme: 0 });
    const satir = () => D.satirlar("SELECT created_by AS cb, created_at AS ca, updated_by AS ub, updated_at AS ua FROM account_entries WHERE source = 'invoice' AND source_id = ?", F1)[0];
    const liste = async () => (await D.oku("accounts?limit=50")).accounts.find(row => row.id === C).balance;
    const once = satir();
    assert.deepEqual([once.ub, once.ua], [null, null], "ilk kayıtta düzenleyen yok");
    assert.equal(await liste(), 3600);
    const admin = D.srv.app.db.prepare("SELECT id FROM users WHERE username = 'admin'").get().id;
    const ikinci = await createUser({ client: () => createClient(D.srv.base) }, D.api.client, { username: "ikinci", role: "admin" });
    const id2 = D.srv.app.db.prepare("SELECT id FROM users WHERE username = 'ikinci'").get().id;
    D.tik();
    const an = D.saat().toISOString();
    const eski = D.bodies.get(F1);
    const res = await ikinci.post(`/api/workspace/invoices/${F1}/edit`, { ...eski, lines: [{ ...eski.lines[0], unitPrice: 1300 }] });
    assert.equal(res.status, 200, JSON.stringify(res.data).slice(0, 300));
    assert.deepEqual({ ...satir() }, { cb: admin, ca: once.ca, ub: id2, ua: an }, "updated_at yazmayan: iz aynı kalır, eski sayı ekranda kalır");
    assert.equal(await liste(), 3700, "Cari Listesi");
  });

  it("0o2: parayı ve malı kim aldıysa onda kalır — değişmeyen peşin ve kalem ilk yazanda, eklenen ya da tutarı değişen düzenleyende (işleyiş süzgeci İS-2)", async () => {
    // Ayşe (admin) 1.000 + 100 peşin keser; Mehmet 400 peşin ve bir kalem ekler; Zeynep yalnız açıklamayı, sonra tarihi, sonra cariyi, en son 400'ü 450 yapar.
    const D = await ac("2026-11-02");
    const [C, C2] = [await D.cari("Kim Aldı"), await D.cari("Doğru Cari")];
    const [masa, sandalye] = [await D.urun("Masa", { openingQty: "10", unitPrice: "100" }), await D.urun("Sandalye", { openingQty: "10", unitPrice: "20" })];
    const kalem = (itemId, name, qty, unitPrice) => ({ itemId, name, unit: "Adet", qty, unitPrice, discountRate: 0, vatRate: 0 });
    const F = await D.fatura(C, "2026-11-02", { lines: [kalem(masa, "Masa", 2, 500)], payment: { cash: [{ amount: 100, method: "cash" }] } });
    const kisi = async username => {
      const client = await createUser({ client: () => createClient(D.srv.base) }, D.api.client, { username, name: username, role: "admin" });
      return degisen => {
        D.tik();
        const body = { ...D.bodies.get(F), ...degisen, payment: { ...D.bodies.get(F).payment, ...(degisen.payment || {}) } };
        D.bodies.set(F, body);
        return client.post(`/api/workspace/invoices/${F}/edit`, body).then(res => assert.equal(res.status, 200, JSON.stringify(res.data).slice(0, 300)));
      };
    };
    const [mehmet, zeynep] = [await kisi("mehmet"), await kisi("zeynep")];
    const ad = "(SELECT username FROM users WHERE id = created_by)";
    const kim = () => [
      D.satirlar(`SELECT amount || ' ' || ${ad} AS s FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind = 'in' ORDER BY rowid`, F).map(row => row.s),
      D.satirlar(`SELECT qty || ' ' || ${ad} AS s FROM stock_moves WHERE invoice_id = ? ORDER BY rowid`, F).map(row => row.s),
    ];
    const kasa = async () => (await D.rapor("kasa-hareketleri", "from=2026-11-01&to=2026-11-30")).rows.filter(row => hucre(row[3])).map(row => `${hucre(row[3]) / 100} ${row[6]}`);
    assert.deepEqual(kim(), [["100.0 admin"], ["2.0 admin"]]);
    await mehmet({ lines: [kalem(masa, "Masa", 2, 500), kalem(sandalye, "Sandalye", 1, 50)], payment: { cash: [{ amount: 100, method: "cash" }, { amount: 400, method: "cash" }] } });
    const beklenen = [["100.0 admin", "400.0 mehmet"], ["2.0 admin", "1.0 mehmet"]];
    assert.deepEqual(kim(), beklenen, "hepsini ilk yazana veren: 400 admin; hepsini düzenleyene veren (2.5.4): 100 mehmet");
    assert.deepEqual((await kasa()).map(row => row.split(" ")[0]), ["100", "400"]);
    assert.ok((await kasa())[1].endsWith("mehmet"), `Kasa Hareketleri: ${await kasa()}`);
    await zeynep({ note: "yalnız açıklama" });
    assert.deepEqual(kim(), beklenen, "açıklama");
    await zeynep({ issueDate: "2026-11-01" });
    assert.deepEqual(kim(), beklenen, "tarih");
    await zeynep({ accountId: C2 });
    assert.deepEqual(kim(), beklenen, "cari");
    await zeynep({ payment: { cash: [{ amount: 100, method: "cash" }, { amount: 450, method: "cash" }] } });
    assert.deepEqual(kim(), [["100.0 admin", "450.0 zeynep"], ["2.0 admin", "1.0 mehmet"]], "tutarı değişen satır düzenleyenin");
    await zeynep({ payment: { cash: [{ amount: 100, method: "cash" }, { amount: 100, method: "cash" }] } });
    assert.deepEqual(kim()[0], ["100.0 admin", "100.0 zeynep"], "aynı tutardan ikinci satır: eski satır bir kez sayılır");
    await D.mutabakat("0o2");
  });

  it("0s: şüpheli alacak — bağlı tahsilatlı fatura dokunmadan kaydedilir, 128 ve 120 yerinde", async () => {
    const D = await ac("2026-11-02");
    const { C, F1 } = await Y(D, { odeme: 0 });
    D.gun("2026-11-05");
    await D.supheli(C, 1200, "2026-11-05");
    D.gun("2026-11-10");
    await D.kayit(C, "in", 900, "2026-11-10", { invoiceId: F1 });
    const once = await D.mizan();
    assert.deepEqual([once["128"], once["120"]], [300, 2400], "düzenlemeden önce");
    await ayni(D, "0s", () => D.duzenle(F1));
    const sonra = await D.mizan();
    assert.deepEqual([sonra["128"], sonra["120"]], [300, 2400], "0s (bugünkü: 128 = 1.200, 120 = 1.500)");
  });

  it("0p: 2.5.4'ün gerçek koduyla düzeltilip sırası kaymış fatura kendiliğinden yer değiştirmez", async () => {
    const yer = klasor();
    const E = await ac("2026-11-02", { surum: ESKI, yer });
    const { F1, F2 } = await Y(E);
    await E.duzenle(F1, { note: "eski düzeltme" });
    assert.deepEqual(await E.acik(F1, F2), [1200, 1500], "2.5.4'te kaymış hâli");
    await E.close();
    const D = await ac("2026-11-12", { yer });
    D.bodies.set(F1, E.bodies.get(F1));
    assert.deepEqual(await D.acik(F1, F2), [1200, 1500], "açılışta");
    await D.duzenle(F1);
    assert.deepEqual(await D.acik(F1, F2), [1200, 1500], "dokunmadan kayıttan sonra (issued_at kullanan: 300 / 2.400)");
    await D.mutabakat("0p");
  });
});
