// 2.5.8 (15/3; S-258-34 = A ve 15/6; S-258-33 = A) — Silinenler'in yeni türleri: tek taksit, kaldırılan mahsup, banka hesabı, POS tanımı, boş taksit grubu, personel kartı. Carisi silinmiş stok satışı yarım dönmez.
// ESKİ KODDA (4f43716fd) KIRMIZI: bu silmelerin hiçbiri Silinenler'de görünmez; stok satışı carisi silinmişken "yalnız miktar" olarak döner (borç kaybolur).
// NASIL BOZULUR? Taksitler arada yeniden düzenlendi · kart silindi · bağlı tahsilat başka taksite geçti · mahsubun faturası silindi / açığı kalmadı / dönemi kilitlendi · hesap kodu ve IBAN yeniden verildi · açılış günü kilitli ·
// POS'un hesabı silindi · aynı adlı grup açıldı · personel kartı yetkisize adıyla, sayısıyla, geçmişte ya da Destek Dosyası'nda göründü · 30 gün doldu · yetkisiz kişi geri yükledi · iki kez üst üste.
// Ölçü: geri yüklemeden sonraki dosya silmeden önceki dosyadır (bütün satırlar, sırasıyla). Tarihler sahte saatle sabit (ders 13).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { programInfo } from "../server/lib/support-file.mjs";
import { dosya, farklar, hizmet, ret, W } from "./fixtures/kurtarma-258-ortak.mjs";

const TRASH = "/api/admin/trash";
/** Sil → Silinenler'de görünür → geri yükle → dosya eski hâlinde; iki kez üst üste. */
async function ikiKez(P, ad, sil, id, satir) {
  const once = P.dokum();
  for (const kez of [1, 2]) {
    await sil();
    const row = await P.cop(id);
    assert.ok(row, `${ad} (${kez}): Silinenler'de yok`);
    for (const [alan, deger] of Object.entries(satir)) deger instanceof RegExp ? assert.match(row[alan], deger, ad) : assert.equal(row[alan], deger, ad);
    assert.notDeepEqual(farklar(once, P.dokum()), [], `${ad}: silme bir şey değiştirmiş olmalı`);
    const res = await P.geri(id);
    assert.equal(res.status, 200, `${ad} (${kez}): ${JSON.stringify(res)}`);
    assert.deepEqual(farklar(once, P.dokum()), [], `${ad} (${kez})`);
    assert.equal(await P.cop(id), undefined, `${ad}: geri gelen Silinenler'den kalkar`);
  }
  await P.mutabakat(ad);
}

describe("15/3 — tek taksit, mahsup, taksit grubu", () => {
  let P;
  let C;
  before(async () => {
    P = await dosya();
    C = await P.cari("Ali Yılmaz", "both");
  });
  after(() => P.kapat());
  const taksitler = async kart => (await P.ok("kart", P.api.get(`${W}plans/${kart}`))).items;

  it("tek taksit: aynı vade, tutar, açıklama ve bağlı tahsilatıyla döner; kartın taksitleri değiştiyse, kart silinmişse reddedilir", async () => {
    const kart = await P.kart(C, "2026-10-01", 900, 3, "2026-10-15");
    const [, iki, uc] = await taksitler(kart);
    await P.ok("bağlı tahsilat", P.api.post(`${W}plans/${kart}/entries`, { kind: "in", amount: "120", method: "cash", date: "2026-10-20", itemId: iki.id, similarOk: true }));
    const sil = id => P.ok("taksit sil", P.api.del(`${W}plans/${kart}/items/${id}`));
    await ikiKez(P, "tek taksit", () => sil(iki.id), iki.id, { title: "Kart", kindLabel: "Taksit", detail: "2. taksit · 300,00 TL · vade 15.11.2026" });
    // Bağlı tahsilat arada başka taksite geçirildi: taksit döner, o bağ kurulmaz ve söylenir.
    await sil(iki.id);
    const hareket = P.store.get("SELECT id FROM plan_entries WHERE plan_id = ? AND amount = 120", kart).id;
    await P.ok("başka taksite", P.api.put(`${W}plans/${kart}/entries/${hareket}`, { itemId: uc.id }));
    const res = await P.geri(iki.id);
    assert.match(res.data.message, /bağlı 1 tahsilat bu arada silinmiş ya da başka taksite sayılmış/);
    assert.equal(P.store.get("SELECT item_id AS item FROM plan_entries WHERE id = ?", hareket).item, uc.id);
    // Taksitler arada yeniden düzenlendi.
    await sil(iki.id);
    await P.ok("yeni taksit", P.api.post(`${W}plans/${kart}/items`, { dueDate: "2027-01-15", amount: "300" }));
    await ret(P, "düzenlenmiş", () => P.geri(iki.id), "plan-item-restore", [/taksitleri bu arada yeniden düzenlendi/, /elle düzeltin/]);
    await P.ok("kart sil", P.api.del(`${W}plans/${kart}?cashForce=1`));
    await ret(P, "kartı silinmiş", () => P.geri(iki.id), "plan-item-restore", [/“Kart” taksit kartı silinmiş\. Önce kartı geri yükleyin\./]);
    const kisi = await P.kisi("taksitsiz", ["records.delete"], ["plans.manage"]);
    assert.equal((await P.geri(iki.id, {}, kisi)).status, 403);
  });

  // Rastgele ikizde bulundu (tohum 21, dizi 95): iadenin kestiği kartın taksiti silinir, sonra iade silinir; kart eski taksitlerine kendiliğinden büyür.
  it("iade silinince kendiliğinden geri gelen taksit ikinci kez yazılmaz: nedeniyle reddedilir", async () => {
    const [D, I] = [await P.cari("Veli"), await P.urun("Vida")];
    await P.stok(I, 50, 1, "2026-09-01");
    await P.stok(I, 9, 100, "2026-10-01", { kind: "out", pay: "account", accountId: D, installments: { count: 3, firstDue: "2026-10-15" } });
    const kart = P.store.get("SELECT id FROM plans WHERE account_id = ?", D).id;
    const once = await taksitler(kart);
    const iade = await P.stok(I, 4, 100, "2026-10-05", { kind: "in", reason: "return", pay: "account", accountId: D });
    const kalan = await taksitler(kart);
    assert.notDeepEqual(kalan, once, "ön koşul: iade kartı kesti");
    const { id } = kalan[1];
    await P.ok("taksit sil", P.api.del(`${W}plans/${kart}/items/${id}`));
    await P.ok("iade sil", P.api.del(`${W}stock/${I}/moves/${iade}?cashForce=1&force=1`));
    assert.ok((await taksitler(kart)).some(item => item.id === id), "ön koşul: taksit kendiliğinden geldi");
    await ret(P, "zaten duruyor", () => P.geri(id), "plan-item-restore", [/“.+” kartında zaten duruyor/]);
  });

  // Rastgele ikizde bulundu (tohum 21, dizi 137): taksit Silinenler'deyken yazılan iade kartı küçültür; taksit küçülen karta sığmaz.
  it("taksit silinmişken yazılan iade kartı küçülttüyse taksit geri yüklenmez", async () => {
    const [D, I] = [await P.cari("Can"), await P.urun("Somun")];
    await P.stok(I, 50, 1, "2026-09-01");
    await P.stok(I, 9, 100, "2026-10-01", { kind: "out", pay: "account", accountId: D, installments: { count: 3, firstDue: "2026-10-15" } });
    const kart = P.store.get("SELECT id FROM plans WHERE account_id = ?", D).id;
    const { id } = (await taksitler(kart))[2];
    await P.ok("taksit sil", P.api.del(`${W}plans/${kart}/items/${id}`));
    await P.stok(I, 9, 100, "2026-10-05", { kind: "in", reason: "return", pay: "account", accountId: D });
    await ret(P, "kart küçüldü", () => P.geri(id), "plan-item-restore", [/taksitleri bu arada yeniden düzenlendi \(taksitler 0,00 TL, kart 0,00 TL; 300,00 TL sığmıyor\)/]);
  });

  // Rastgele ikizde bulundu (tohum 22, dizi 93): iade, taksit Silinenler'deyken yazılınca taksitlere eksik taksitle paylaştırılıyordu.
  it("taksit silinmişken yazılan iade: taksit dönünce iade, hiç silinmemiş gibi yeniden paylaştırılır", async () => {
    const I = await P.urun("Pul");
    await P.stok(I, 50, 1, "2026-09-01");
    const sonuc = [];
    for (const [ad, silip] of [["Taksiti Silinen", true], ["Hiç Silinmeyen", false]]) {
      const C = await P.cari(ad);
      await P.stok(I, 7, 100, "2026-10-01", { kind: "out", pay: "account", accountId: C, installments: { count: 3, firstDue: "2026-10-15" } });
      const kart = P.store.get("SELECT id FROM plans WHERE account_id = ?", C).id;
      const { id } = (await taksitler(kart))[1];
      if (silip) await P.ok("taksit sil", P.api.del(`${W}plans/${kart}/items/${id}`));
      await P.stok(I, 2, 100, "2026-10-05", { kind: "in", reason: "return", pay: "account", accountId: C });
      const arada = (await taksitler(kart)).map(t => t.amount);
      if (silip) await P.geri(id).then(res => assert.equal(res.status, 200, JSON.stringify(res)));
      sonuc.push({ arada, son: (await taksitler(kart)).map(t => t.amount) });
    }
    assert.equal(sonuc[0].arada.length, 2, "ön koşul: iade iki taksitli karta yazıldı");
    assert.notDeepEqual(sonuc[0].arada, [sonuc[1].son[0], sonuc[1].son[2]], "ön koşul: iade eksik kartta başka paylaştı");
    assert.deepEqual(sonuc[0].son, sonuc[1].son);
  });

  // Rastgele ikizde bulundu (tohum 21, dizi 53): iki iadenin kestiği taksit silinir, iadelerden biri geri alınır; kart öbür taksitlere büyür.
  it("taksit silinmişken iade geri alınıp kart büyüdüyse kesik taksit eklenmez: nedeniyle reddedilir", async () => {
    const [D, I] = [await P.cari("Büyüyen"), await P.urun("Rondela")];
    await P.stok(I, 50, 1, "2026-09-01");
    await P.stok(I, 10, 100, "2026-10-01", { kind: "out", pay: "account", accountId: D, installments: { count: 4, firstDue: "2026-10-15" } });
    const kart = P.store.get("SELECT id FROM plans WHERE account_id = ?", D).id;
    const iade = await P.stok(I, 6, 100, "2026-10-05", { kind: "in", reason: "return", pay: "account", accountId: D });
    await P.stok(I, 3, 100, "2026-10-06", { kind: "in", reason: "return", pay: "account", accountId: D });
    const { id } = (await taksitler(kart))[0];
    await P.ok("taksit sil", P.api.del(`${W}plans/${kart}/items/${id}`));
    await P.ok("iade sil", P.api.del(`${W}stock/${I}/moves/${iade}?cashForce=1&force=1`));
    const once = await taksitler(kart);
    assert.ok(!once.some(item => item.id === id), "ön koşul: taksit kendiliğinden gelmedi");
    await ret(P, "kart büyüdü", () => P.geri(id), "plan-item-restore", [/silindikten sonra bir iade geri alındı/]);
    assert.deepEqual(await taksitler(kart), once);
  });

  // Rastgele ikizde bulundu (tohum 23, dizi 255): silinip dönen taksit, kartı elle değiştirilmiş saydırıyordu; sonraki iadeler yeniden paylaştırılmıyordu.
  it("taksit silinip döndükten sonra iade silinirse öbür iadeler, taksit hiç silinmemiş gibi yeniden paylaştırılır", async () => {
    const I = await P.urun("Dübel");
    await P.stok(I, 90, 1, "2026-09-01");
    const sonuc = [];
    for (const [ad, silip] of [["Dönen", true], ["Dokunulmayan", false]]) {
      const C = await P.cari(ad);
      await P.stok(I, 9, 100, "2026-10-01", { kind: "out", pay: "account", accountId: C, installments: { count: 3, firstDue: "2026-10-15" } });
      const kart = P.store.get("SELECT id FROM plans WHERE account_id = ?", C).id;
      await P.hareket(C, "debt", 650, "2026-10-02");
      const ilk = await P.stok(I, 8, 100, "2026-10-05", { kind: "in", reason: "return", pay: "account", accountId: C });
      await P.stok(I, 3, 100, "2026-10-06", { kind: "in", reason: "return", pay: "account", accountId: C });
      const once = await taksitler(kart);
      if (silip) {
        await P.ok("taksit sil", P.api.del(`${W}plans/${kart}/items/${once[0].id}`));
        await P.geri(once[0].id).then(res => assert.equal(res.status, 200, JSON.stringify(res)));
        assert.deepEqual(await taksitler(kart), once);
      }
      await P.ok("iade sil", P.api.del(`${W}stock/${I}/moves/${ilk}?cashForce=1&force=1`));
      sonuc.push((await taksitler(kart)).map(t => t.amount));
    }
    assert.deepEqual(sonuc[0], sonuc[1]);
  });

  // Rastgele ikizde bulundu (tohum 24, dizi 215; tohum 21, dizi 293): taksit Silinenler'deyken tahsilat ya da fatura silinir; eksik taksitli kart elle değiştirilmiş sayılıp iadeler eski hâlinde kalıyordu.
  it("taksit silinmişken tahsilat silinir: taksit dönünce iade, taksit hiç silinmemiş gibi yeniden paylaştırılır", async () => {
    const I = await P.urun("Kanca");
    await P.stok(I, 90, 1, "2026-09-01");
    const sonuc = [];
    for (const [ad, silip] of [["Ara Tahsilat", true], ["Ara Tahsilat İkizi", false]]) {
      const C = await P.cari(ad);
      await P.hareket(C, "debt", 650, "2026-09-20");
      await P.stok(I, 9, 100, "2026-10-01", { kind: "out", pay: "account", accountId: C, installments: { count: 3, firstDue: "2026-10-15" } });
      const kart = P.store.get("SELECT id FROM plans WHERE account_id = ?", C).id;
      const tahsilat = await P.hareket(C, "in", 500, "2026-10-04");
      await P.stok(I, 3, 100, "2026-10-05", { kind: "in", reason: "return", pay: "account", accountId: C });
      const { id } = (await taksitler(kart))[0];
      if (silip) await P.ok("taksit sil", P.api.del(`${W}plans/${kart}/items/${id}`));
      await P.hareketSil(C, tahsilat);
      if (silip) await P.geri(id).then(res => assert.equal(res.status, 200, JSON.stringify(res)));
      sonuc.push((await taksitler(kart)).map(t => t.amount));
    }
    assert.deepEqual(sonuc[0], sonuc[1]);
  });
  it("taksit silinmişken fatura silinip öbür kart küçüldüyse taksit geri yüklenmez", async () => {
    const D = await dosya();
    try {
      const [C, I] = [await D.cari("Küçülen"), await D.urun("Menteşe")];
      await D.stok(I, 500, 1, "2026-09-01");
      const kartli = async (tutar, date, count, firstDue) => {
        await D.stok(I, tutar / 10, 10, date, { kind: "out", pay: "account", accountId: C, installments: { count, firstDue } });
        return D.store.get("SELECT id FROM plans ORDER BY rowid DESC LIMIT 1").id;
      };
      const iade = tutar => D.stok(I, tutar / 10, 10, "2026-11-10", { kind: "in", reason: "return", pay: "account", accountId: C });
      const kart = await kartli(290, "2026-09-02", 2, "2026-10-08");
      const f = await D.fatura(C, "2026-10-31", [{ itemId: I, name: "", qty: 122, unitPrice: 10, discountRate: 0, vatRate: 0 }]);
      await iade(1390);
      await D.hareket(C, "credit", 1160, "2026-09-10");
      await iade(160);
      await kartli(1240, "2026-09-18", 3, "2026-11-02");
      const { id } = D.store.get("SELECT id FROM plan_items WHERE plan_id = ? ORDER BY due_date LIMIT 1", kart);
      await D.ok("taksit sil", D.api.del(`${W}plans/${kart}/items/${id}`));
      await D.faturaSil(f.id);
      await ret(D, "öbür kart küçüldü", () => D.geri(id), "plan-item-restore", [/başka bir borç ya da fatura silindi/]);
    } finally {
      await D.kapat();
    }
  });

  it("kaldırılan mahsup: aynı gün, tutar ve belgelerle; iki belgenin ödenme durumu eski hâlinde", async () => {
    const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)]);
    const a = await P.fatura(C, "2026-10-02", [hizmet(1, 300)], {}, { kind: "purchase", number: "A2" });
    const mahsup = async () => (await P.ok("mahsup", P.api.post(`${W}invoices/${f.id}/offsets`, { counterType: "invoice", counterId: a.id, amount: "300", date: "2026-10-05" }))).offsetId;
    const durum = async () => (await P.ok("faturalar", P.api.get(`${W}invoices?account=${C}`))).invoices.map(({ id, updatedAt, ...row }) => [id, JSON.stringify(row)]);
    const id = await mahsup();
    const once = await durum();
    // İki belgenin kartından da kaldırılır.
    let kez = 0;
    await ikiKez(P, "mahsup", () => P.ok("kaldır", P.api.del(`${W}invoices/${(kez += 1) % 2 ? f.id : a.id}/offsets/${id}`)), id, { title: new RegExp(`^${f.number} ↔ .*A2`), kindLabel: "Mahsup", detail: "Ali Yılmaz · 300,00 TL · 05.10.2026" });
    assert.deepEqual(await durum(), once);
    await P.ok("kaldır", P.api.del(`${W}invoices/${f.id}/offsets/${id}`));
    await P.kilit("2026-10-06");
    await ret(P, "kilitli", () => P.geri(id), "period-locked", [/Bu mahsup/]);
    await P.kilit("");
    await mahsup();
    await ret(P, "açığı kalmadı", () => P.geri(id), "offset-counter-not-open", [/^Mahsup geri yüklenmedi: .*yeni mahsup yapın\.$/]);
    await P.faturaSil(a.id);
    await ret(P, "faturası silinmiş", () => P.geri(id), "offset-restore", [/Alış Faturası A2 silinmiş\. Önce faturayı geri yükleyin\./]);
    const kisi = await P.kisi("faturasiz", ["records.delete"], ["invoices.manage"]);
    assert.equal((await P.geri(id, {}, kisi)).status, 403);
  });

  it("boş taksit grubu alt gruplarıyla ve silinmiş kartının grup bağıyla döner; aynı ad varsa, üst grubu yoksa reddedilir", async () => {
    const grup = async (name, parentId = "") => (await P.ok("grup", P.api.post(`${W}plans/groups`, { name, parentId }))).id;
    const agac = async () => JSON.stringify((await P.ok("gruplar", P.api.get(`${W}plans/groups`))).map(g => [g.id, g.name, g.subgroups.map(s => [s.id, s.name])]));
    const sil = id => P.ok("grup sil", P.api.del(`${W}plans/groups/${id}`));
    const g = await grup("Yıldız Sitesi");
    const [a, b] = [await grup("A Blok", g), await grup("B Blok", g)];
    const kart = (await P.ok("kart", P.api.post(`${W}plans`, { name: "Gruplu", registeredOn: "2026-10-01", total: "100", groupId: g, subgroupId: a }))).id;
    await P.ok("kart sil", P.api.del(`${W}plans/${kart}?cashForce=1`));
    const once = await agac();
    await sil(g);
    const satir = await P.cop(g);
    assert.deepEqual([satir.title, satir.kindLabel, satir.detail], ["Yıldız Sitesi", "Taksit Grubu", "2 alt grubuyla"]);
    assert.equal((await P.geri(g)).status, 200);
    assert.equal(await agac(), once);
    await P.ok("kart geri", P.geri(kart));
    assert.deepEqual({ ...P.store.get("SELECT group_id AS g, subgroup_id AS a FROM plans WHERE id = ?", kart) }, { g, a });
    await P.ok("kart sil", P.api.del(`${W}plans/${kart}?cashForce=1`));
    await sil(b);
    await sil(g);
    await ret(P, "üst grubu yok", () => P.geri(b), "plan-group-restore", [/Önce o grubu geri yükleyin/]);
    await grup("YILDIZ Sitesi".replace("YILDIZ", "Yıldız"));
    await ret(P, "aynı ad", () => P.geri(g), "plan-group-restore", [/“Yıldız Sitesi” geri yüklenmedi: bu adda bir grup zaten var\./]);
  });
});

describe("15/3 — banka hesabı ve POS tanımı", () => {
  let P;
  before(async () => {
    P = await dosya();
  });
  after(() => P.kapat());
  const IBAN = "TR330006100519786457841326";
  const ac = async (name, ek = {}) => {
    await P.ok("hesap", P.api.post(`${W}bank/accounts`, { bankName: "Örnek", name, kind: "demand", currency: "TRY", ...ek }));
    return P.store.get("SELECT id FROM bank_accounts WHERE name = ? AND deleted_at IS NULL", name).id;
  };
  const sil = id => P.ok("hesap sil", P.api.del(`${W}bank/accounts/${id}`));
  const bakiye = async id => (await P.ok("hesaplar", P.api.get(`${W}bank/accounts`))).accounts.find(row => row.id === id)?.balanceMinor;

  // Silme ters kayıtla, geri yükleme yeni açılış fişiyledir: hesabın iki yanı birlikte büyür, bakiyesi aynıdır.
  const net = async () => Object.fromEntries(Object.entries(await P.mizan()).map(([kod, yan]) => [kod, yan.split("/").reduce((d, c) => Number(d) - Number(c))]).filter(([, n]) => Math.abs(n) > 0.004));

  it("banka hesabı açılışıyla döner (aynı gün, aynı tutar; mizan aynı); açılışsız hesap da; iki kez üst üste", async () => {
    const id = await ac("Ana", { iban: IBAN, usePos: true, opening: { date: "2026-09-01", amount: "5000", confirmed: true } });
    const kredi = await ac("Kredi", { kind: "loan", opening: { date: "2026-09-02", amount: "1200", confirmed: true } });
    const mizan = await net();
    for (const kez of [1, 2]) {
      await sil(id);
      assert.notDeepEqual(await net(), mizan);
      const satir = await P.cop(id);
      assert.deepEqual([satir.title, satir.kindLabel], ["Örnek · Ana", "Banka Hesabı"]);
      const res = await P.geri(id);
      assert.equal(res.status, 200, JSON.stringify(res));
      assert.match(res.data.message, /açılış bakiyesi 01\.09\.2026 tarihiyle yeniden yazıldı/);
      assert.deepEqual(await net(), mizan, String(kez));
      assert.equal(await bakiye(id), 500000);
    }
    await sil(kredi);
    assert.equal((await P.geri(kredi)).status, 200);
    assert.deepEqual(await net(), mizan, "kredi hesabının borcu");
    await P.mutabakat("hesap döndü");
  });

  it("engeller: açılış günü kilitli, IBAN ve kod başka hesapta, bağlı hesabı silinmiş kart; açılışlı hesap ters kayıt yetkisi ister", async () => {
    const id = P.store.get("SELECT id FROM bank_accounts WHERE name = 'Ana'").id;
    const { code } = P.store.get("SELECT code FROM bank_accounts WHERE id = ?", id);
    await sil(id);
    await P.kilit("2026-09-05");
    await ret(P, "kilitli", () => P.geri(id), "period-locked", [/Bu hesabın açılışı/]);
    await P.kilit("");
    const yeni = await ac("Yeni", { iban: IBAN });
    await ret(P, "IBAN", () => P.geri(id), "bank-iban-exists", [/IBAN'ı bu arada açılan Örnek · Yeni hesabında kayıtlı/]);
    await sil(yeni);
    const kodlu = await ac("Kodlu", { code });
    await ret(P, "kod", () => P.geri(id), "bank-code-exists", [new RegExp(`${code} hesap kodu bu arada başka bir hesaba verilmiş`)]);
    await sil(kodlu);
    const kisi = await P.kisi("bankaci", ["records.delete", "bank.view", "bank.accounts"], ["bank.cancel"]);
    assert.equal((await P.geri(id, {}, kisi)).status, 403);
    assert.equal((await P.geri(id)).status, 200);
    const ust = await ac("Kartlı", { useCard: true });
    const kart = (await P.ok("kart", P.api.post(`${W}bank/accounts`, { parentId: ust, name: "Şirket Kartı", kind: "card", cardLast4: "1234" }))) && P.store.get("SELECT id FROM bank_accounts WHERE name = 'Şirket Kartı'").id;
    await sil(kart);
    await sil(ust);
    await ret(P, "üst hesap", () => P.geri(kart), "bank-parent-missing", [/Önce o hesabı geri yükleyin/]);
    assert.equal((await P.geri(ust)).status, 200);
    assert.equal((await P.geri(kart)).status, 200);
  });

  it("POS tanımı oranlarıyla döner; hesabı silinmişse önce hesap istenir; kod başka POS'ta ise reddedilir", async () => {
    const hesap = await ac("POS Hesabı", { usePos: true });
    const pos = (await P.ok("POS", P.api.post(`${W}bank/pos`, { name: "Mağaza POS", bankAccountId: hesap, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", rates: [{ installments: 1, rate: "2" }] }))).pos;
    const kart = async () => (await P.ok("POS", P.api.get(`${W}bank/pos/${pos.id}`))).rates;
    const once = await kart();
    const posSil = id => P.ok("POS sil", P.api.del(`${W}bank/pos/${id}`));
    await posSil(pos.id);
    assert.equal((await P.cop(pos.id)).kindLabel, "POS Tanımı");
    await sil(hesap);
    await ret(P, "hesabı silinmiş", () => P.geri(pos.id), "pos-bank-account", [/Önce hesabı geri yükleyin/]);
    assert.equal((await P.geri(hesap)).status, 200);
    const oteki = (await P.ok("POS", P.api.post(`${W}bank/pos`, { name: "Öteki", code: pos.code, bankAccountId: hesap, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 1, installmentPayout: "monthly" }))).pos;
    await ret(P, "kod", () => P.geri(pos.id), "pos-code-exists", [/başka bir POS'a verilmiş/]);
    await posSil(oteki.id);
    assert.equal((await P.geri(pos.id)).status, 200);
    assert.deepEqual(await kart(), once);
    await P.mutabakat("POS döndü");
  });
});

describe("15/3 — personel kartı (KVKK): 30 gün, yalnız personel yetkisi", () => {
  let P;
  const AD = "Zehra Özgizli";
  before(async () => {
    P = await dosya({ gun: "2026-11-20" });
  });
  after(() => P.kapat());
  const ekle = async (fullName, ek = {}) => (await P.ok("personel", P.api.post(`${W}staff`, { fullName, tcNo: "10000000146", salary: "45.000", position: "Muhasebe", ...ek }))).id;
  const sil = id => P.ok("personel sil", P.api.del(`${W}staff/${id}`));

  it("bütün bilgileriyle döner; Silinenler'deki kopyası kalmaz; aynı TC No ile yeni kart varsa reddedilir", async () => {
    const id = await ekle(AD);
    const once = { ...P.store.get("SELECT * FROM staff_members WHERE id = ?", id) };
    await sil(id);
    const satir = await P.cop(id);
    assert.deepEqual([satir.title, satir.kindLabel], [AD, "Personel Kartı"]);
    const ikinci = await ekle("Başka Ad");
    await ret(P, "aynı TC No", () => P.geri(id), "staff-duplicate-tc", [/bu TC No ile yeni bir personel kartı açılmış/]);
    await sil(ikinci);
    assert.equal((await P.geri(id)).status, 200);
    assert.deepEqual({ ...P.store.get("SELECT * FROM staff_members WHERE id = ?", id) }, once);
    assert.equal(P.store.get("SELECT COUNT(*) AS n FROM trash WHERE ref = ?", id).n, 0);
    await sil(id);
  });

  it("yetkisi olmayan satırı, adı ve sayıyı hiçbir yerde görmez, geri yükleyemez", async () => {
    const id = P.store.get("SELECT ref FROM trash WHERE kind = 'staff' AND payload_json LIKE ?", `%${AD}%`).ref;
    const gorunen = await P.cop(id);
    const izleyen = ["records.delete", "audit.view"];
    for (const [ad, ek] of [["hicbiri", []], ["yalnizgoren", ["staff.view"]]]) {
      const kisi = await P.kisi(ad, [...izleyen, ...ek], ["staff.manage"]);
      for (const url of [TRASH, `${TRASH}?page=1`, `${TRASH}?page=1&type=staff`, `${TRASH}?page=1&q=Zehra`, "/api/admin/audit?q=Zehra", `/api/admin/audit/where?q=${encodeURIComponent(AD)}`, `/api/admin/audit?type=silmeler`]) {
        const res = await kisi.get(url);
        assert.equal(res.status, 200, url);
        const govde = JSON.stringify(res.data);
        assert.ok(!govde.includes("Zehra") && !govde.includes("Özgizli") && !govde.includes(gorunen.id), `${ad} ${url}`);
      }
      assert.equal((await P.ok("sayfa", kisi.get(`${TRASH}?page=1`))).total, 0, "sayıya da girmez");
      const res = await kisi.post(`${TRASH}/restore`, { id: gorunen.id });
      assert.deepEqual([res.status, res.error], [404, "Bu öğe zaten geri yüklenmiş."]);
    }
    const yetkili = await P.kisi("ozlukcu", ["records.delete", "staff.view", "staff.manage"]);
    assert.equal((await P.ok("sayfa", yetkili.get(`${TRASH}?page=1&type=staff`))).rows.some(row => row.title === AD), true);
    // Geçmişte ve Destek Dosyası'nda ne adı ne sayısı.
    assert.equal(P.store.get("SELECT COUNT(*) AS n FROM audit_events WHERE payload_json LIKE '%Özgizli%'").n, 0);
    const satirlar = programInfo({ store: P.store, config: {}, now: P.s.now() });
    assert.deepEqual(satirlar.find(([ad]) => ad === "Silinenler"), ["Silinenler", 0]);
    assert.ok(P.store.get("SELECT COUNT(*) AS n FROM trash WHERE kind = 'staff'").n > 0, "ön koşul: silinmiş kart duruyor");
  });

  it("“Tüm Hareketleri Sil” silinmiş kartı kaldırmaz; 30. günde durur, sonra listeden kalkar ve temizlikte gerçekten silinir", async () => {
    const id = P.store.get("SELECT ref FROM trash WHERE kind = 'staff' AND payload_json LIKE ?", `%${AD}%`).ref;
    await P.hareket(await P.cari("Ali"), "in", 10, "2026-11-01");
    P.sunucu.app.resetData({ id: P.store.get("SELECT id FROM users WHERE role = 'admin'").id, display_name: "Yönetici" }, { mode: "movements" });
    assert.ok(await P.cop(id));
    P.s.gun("2026-12-20");
    assert.ok(await P.cop(id), "30. gün");
    P.s.gun("2026-12-21");
    assert.equal(await P.cop(id), undefined, "süresi doldu");
    const trashId = P.store.get("SELECT id FROM trash WHERE ref = ?", id).id;
    assert.equal((await P.api.post(`${TRASH}/restore`, { id: `trash:${trashId}` })).status, 404);
    assert.ok(P.sunucu.app.context.trash.purgeStaff() > 0);
    assert.equal(P.store.get("SELECT COUNT(*) AS n FROM trash WHERE kind = 'staff'").n, 0);
  });
});

describe("15/6 — carisi silinmiş stok satışı (S-258-33 = A)", () => {
  it("“Önce cariyi geri yükleyin” der, yarım dönmez; cari dönünce satış borcuyla döner", async () => {
    const P = await dosya();
    try {
      const [C, I] = [await P.cari("Veli Kaya"), await P.urun("Vida")];
      await P.stok(I, 10, 5, "2026-09-01");
      const satis = await P.stok(I, 4, 100, "2026-10-01", { kind: "out", pay: "account", accountId: C });
      const once = P.dokum();
      await P.ok("satış sil", P.api.del(`${W}stock/${I}/moves/${satis}?cashForce=1&force=1`));
      await P.ok("cari sil", P.api.del(`${W}accounts/${C}`));
      await ret(P, "carisi silinmiş", () => P.geri(satis), "stock-restore-account", [/^“Veli Kaya” carisi silinmiş\. Önce cariyi geri yükleyin\.$/]);
      assert.equal((await P.geri(C)).status, 200);
      const res = await P.geri(satis);
      assert.equal(res.status, 200, JSON.stringify(res));
      assert.ok(!/yalnız miktar/.test(res.data.message));
      // Hareketin cari satırı programın kuralıyla yeni kimlikle yazılır (önceden de böyleydi); öbür bütün satırlar aynıdır.
      assert.deepEqual(farklar(once, P.dokum()).filter(fark => !fark.startsWith("account_entries")), []);
      assert.equal(await P.bakiye(C), 40000);
      // Carisiz satış bugünkü gibi döner.
      const nakit = await P.stok(I, 1, 100, "2026-10-02", { kind: "out", pay: "cash" });
      await P.ok("satış sil", P.api.del(`${W}stock/${I}/moves/${nakit}?cashForce=1&force=1`));
      assert.equal((await P.geri(nakit)).status, 200);
      await P.mutabakat("stok satışı döndü");
    } finally {
      await P.kapat();
    }
  });
});
