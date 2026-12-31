// 2.5.8 S-258-59 = A (kullanıcı, 31.12.2026): S-258-11'in kuralı ("şüpheliye almadan önce aynı gün alınan ödeme o tutardan düşmez") faturaya bağlı ödemede ve bir kısmı daha eski bir şüpheli kaydı
// kapatan ödemenin artanında da geçerlidir.
// Nasıl bozulur? tutarı alınma anında saklamak → sonradan araya giren ödeme, silinen / geri gelen kayıt · kuralı bütün şüphelilere uygulamak → eski kayıt yeniden açılır · bağı görünce kuralı kaldırmak ·
// kutunun gösterdiğiyle saklananı karıştırmak → dokunmadan kaydet · 2.5.7'den kalan kaydı değiştirmek (S-258-63 = A).
// BEKLENEN SAYILAR elle hesaplandı; en alttaki rastgele dizi ölçüyü programdan almaz: aynı işlemler tek günde ve ayrı günlerde aynı sonucu vermelidir.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, rawRun } from "./banka-210-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { ROOT } from "./fixtures/devir-d4b2-ortak.mjs";

const GUN = "2026-11-08";
const DUN = "2026-11-07";

describe("Aynı gün önce ödeme, sonra şüpheli: faturaya bağlı ödeme ve eski kaydı kapatan ödemenin artanı (S-258-59)", () => {
  const clock = saat(GUN);
  let side;
  let p;
  before(async () => {
    side = await boot({ now: clock.now });
    p = islemler(side.api, ROOT);
  });
  after(() => side.server.close());

  const kart = C => p.ok("cari", p.api.get(p.w(`accounts/${C}`)));
  /** [bakiye, gecikmiş, [kayıtların kalanı, alınış sırasıyla], [ödemenin normal caride kalan kısmı]] (TL). */
  const hal = async C => {
    const { totals, ledger, entries } = await kart(C);
    const { records } = await p.ok("şüpheli", p.api.get(p.w(`accounts/${C}/doubtful`)));
    await p.mutabakat("S-258-59");
    const normal = ledger.filter(row => row.kind === "in").map(row => (row.doubtfulNormal ? row.credit : entries.find(entry => entry.id === row.id).doubtfulNormalPart || 0));
    return [totals.balance, totals.overdueDebt, records.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)).map(row => row.remainingMinor / 100), normal];
  };
  const odeme = async (C, tutar) => (await kart(C)).entries.find(row => row.kind === "in" && row.amount === tutar);
  /** Ekrandaki Düzenle: formdaki her alan, kutunun açıldığı andaki hâliyle birlikte gider. */
  const duzelt = async (C, tutar, ek = {}) => {
    const row = await odeme(C, tutar);
    return p.api.put(p.w(`accounts/${C}/entries/${row.id}`), { kind: "in", amount: String(row.amount), date: row.date, note: row.note, method: row.method, finRef: row.finRef || "", invoiceId: row.invoiceId || "", doubtfulSkip: row.doubtfulSkip, cashForce: true, ...ek });
  };
  const sil = (C, tutar) => odeme(C, tutar).then(row => p.ok("ödeme silinir", p.api.del(p.w(`accounts/${C}/entries/${row.id}?cashForce=1`))));
  const kayitSil = (C, id) => p.ok("kayıt silinir", p.api.del(p.w(`accounts/${C}/doubtful/${id}`)));
  /** Silinenler'deki en son satırı (tur verilirse o türün en son satırını) geri yükler. */
  const geriYukle = async (ad, tur) => {
    const { rows } = await p.ok("Silinenler", p.api.get(`/api/admin/trash?q=${encodeURIComponent(ad)}`));
    await p.ok("geri yükle", p.api.post("/api/admin/trash/restore", { id: rows.find(row => !tur || row.kind === tur).id, force: true }));
  };
  const faturali = async (ad, tutar) => {
    const C = await p.cari(ad);
    return [C, await p.fatura(C, "2026-11-01", 1, { rest: "open" }, { fiyat: tutar })];
  };
  const borclu = async (ad, tutar) => {
    const C = await p.cari(ad);
    await p.kayit(C, "debt", tutar, "2026-11-01");
    return C;
  };
  const supheli = async (C, tutar, gun) => (await p.supheli(C, tutar, gun)).record.id;
  /** 800 borç, 5 Kasım'da 100 şüpheli, bugün önce 300 ödeme, sonra kalan 500 şüpheliye. */
  const artanli = async ad => {
    const C = await borclu(ad, 800);
    const eski = await supheli(C, 100, "2026-11-05");
    await p.kayit(C, "in", 300, GUN);
    return { C, eski, yeni: await supheli(C, 500, GUN) };
  };

  it("faturaya bağlı sabah ödemesi (100) öğleden sonra alınan 400'den düşmez: Şüpheli 400, Gecikmiş 0; sonradan yazılan ödeme düşer", async () => {
    const [C, f] = await faturali("Bağlı", 500);
    await p.kayit(C, "in", 100, GUN, { invoiceId: f.id });
    await p.supheli(C, 400, GUN);
    assert.deepEqual(await hal(C), [400, 0, [400], [100]]);
    await p.kayit(C, "in", 50, GUN, { invoiceId: f.id });
    assert.deepEqual(await hal(C), [350, 0, [350], [100, 0]], "sonradan yazılan bağlı ödeme");
  });

  it("300 ödemenin 100'ü eski kaydı kapatır, artan 200 yeni kayıttan düşmez: Şüpheli 500, Gecikmiş 0; izi Değişiklik Geçmişi'nde", async () => {
    const { C } = await artanli("Artan");
    assert.deepEqual(await hal(C), [500, 0, [0, 500], [200]]);
    const { rows } = await p.ok("geçmiş", p.api.get("/api/admin/audit?page=1&size=5"));
    assert.match(rows.find(row => row.type === "doubtful.take").detail, /Aynı gün önce girilen tahsilat \(₺200,00\) Normal Cari Hesaba İşlendi/);
  });

  it("bağlı ödeme eski kayıttan yalnız kendi faturasının payı kadar düşer", async () => {
    // Tek fatura: eski kaydın 100'ü o faturadadır.
    const [C, f] = await faturali("Bağlı Artan", 800);
    await p.supheli(C, 100, "2026-11-05");
    await p.kayit(C, "in", 300, GUN, { invoiceId: f.id });
    await p.supheli(C, 500, GUN);
    assert.deepEqual(await hal(C), [500, 0, [0, 500], [200]]);
    // İki fatura: eski kayıt ilk faturayı tutar, ödeme ikincisine bağlıdır → eski kayıt açık kalır.
    const [D] = await faturali("Öbür Fatura", 400);
    const ikinci = await p.fatura(D, "2026-11-01", 1, { rest: "open" }, { fiyat: 600 });
    await p.supheli(D, 100, "2026-11-05");
    await p.kayit(D, "in", 300, GUN, { invoiceId: ikinci.id });
    await p.supheli(D, 600, GUN);
    assert.deepEqual(await hal(D), [700, 0, [100, 600], [300]]);
  });

  it("geçmiş günle alınan kayıt kuralın dışındadır: ödeme ondan düşer, o gün alınandan düşmez", async () => {
    const C = await borclu("Geçmiş Günle", 800);
    await p.kayit(C, "in", 300, GUN);
    await p.supheli(C, 400, GUN);
    assert.deepEqual(await hal(C), [500, 100, [400], [300]]);
    await p.supheli(C, 100, DUN);
    assert.deepEqual(await hal(C), [500, 100, [400, 0], [200]]);
  });

  it("bilgisayarın saati iki işlem arasında geri alınsa da sıra doğru okunur", async () => {
    const C = await borclu("Saat", 500);
    const { entryId } = await p.kayit(C, "in", 100, GUN);
    clock.gun(GUN); // saat 10.00'a döner
    const { record } = await p.supheli(C, 400, GUN);
    assert.ok(record.createdAt >= (await odeme(C, 100)).createdAt && clock.now().toISOString() < record.createdAt, `ön koşul: saat ${entryId} ödemesinden önceye alındı`);
    assert.deepEqual(await hal(C), [400, 0, [400], [100]]);
  });

  it("sonradan araya giren ve silinen eski ödeme: eski kaydın kalanı değişir, yeni kayıt değişmez", async () => {
    const C = await borclu("Araya Giren", 800);
    await p.supheli(C, 100, "2026-11-05");
    await p.kayit(C, "in", 300, GUN);
    await p.supheli(C, 400, GUN);
    assert.deepEqual(await hal(C), [500, 100, [0, 400], [200]]);
    await p.kayit(C, "in", 40, "2026-11-06");
    assert.deepEqual(await hal(C), [460, 60, [0, 400], [0, 240]], "40'ı eski kayıttan düşer, 300'ün 60'ı da; artan 240 normal caride");
    await sil(C, 40);
    assert.deepEqual(await hal(C), [500, 100, [0, 400], [200]], "silinince ilk hâli");
  });

  it("kayıt ya da ödeme silinip geri yüklenince hiç silinmemiş gibi", async () => {
    const { C, eski, yeni } = await artanli("Silinen");
    const ilk = [500, 0, [0, 500], [200]];
    await kayitSil(C, yeni);
    assert.deepEqual(await hal(C), [500, 500, [0], [0]], "yeni kayıt silindi");
    await geriYukle("Silinen");
    assert.deepEqual(await hal(C), ilk);
    await kayitSil(C, eski);
    assert.deepEqual(await hal(C), [500, 0, [500], [300]], "eski kayıt silindi: ödemenin tamamı normal caride");
    await geriYukle("Silinen");
    assert.deepEqual(await hal(C), ilk);
    await sil(C, 300);
    assert.deepEqual(await hal(C), [800, 200, [100, 500], []], "ödeme silindi");
    await geriYukle("Silinen");
    assert.deepEqual(await hal(C), ilk);
  });

  it("ödeme silinmişken şüpheliye alındıysa geri yüklenen ödeme ondan da düşmez; kutusu kaldırılmış ödeme kaldırılmış döner", async () => {
    const C = await borclu("Arada Alınan", 500);
    await p.kayit(C, "in", 100, GUN);
    await sil(C, 100);
    await p.supheli(C, 300, GUN);
    await geriYukle("Arada Alınan");
    assert.deepEqual(await hal(C), [400, 100, [300], [100]]);
    const D = await borclu("Kutusu Kaldırılan", 500);
    await p.kayit(D, "in", 100, GUN);
    await p.supheli(D, 200, GUN);
    await p.ok("kutu kaldırılır", duzelt(D, 100, { doubtfulSkip: false }));
    await sil(D, 100);
    await p.supheli(D, 50, GUN);
    await geriYukle("Kutusu Kaldırılan");
    assert.deepEqual(await hal(D), [400, 250, [100, 50], [0]]);
  });

  it("ödeme silinmişken borcun tamamı şüpheliye alındıysa geri yüklenen ödeme reddedilmez, şüpheliden düşer", async () => {
    const [C, f] = await faturali("Dönen", 500);
    await p.kayit(C, "in", 100, GUN, { invoiceId: f.id });
    await p.supheli(C, 400, GUN);
    await sil(C, 100);
    await p.supheli(C, 100, GUN);
    await geriYukle("Dönen");
    assert.deepEqual(await hal(C), [400, 0, [300, 100], [0]]);
  });

  it("ödemenin tutarı düzeltilince: normal borca sığıyorsa kural sürer, sığmıyorsa ödeme şüpheliden düşer (ret yok)", async () => {
    const C = await borclu("Tutar", 800);
    await p.supheli(C, 100, "2026-11-05");
    await p.kayit(C, "in", 300, GUN);
    await p.supheli(C, 400, GUN);
    await p.ok("300'den 350'ye", duzelt(C, 300, { amount: "350" }));
    assert.deepEqual(await hal(C), [450, 50, [0, 400], [250]]);
    await p.ok("350'den 450'ye", duzelt(C, 350, { amount: "450" }));
    assert.deepEqual(await hal(C), [350, 300, [0, 50], [0]]);
  });

  it("yanlış yazılan tutar düzeltilince kural geri gelir (hiç yanlış yazılmamış gibi); kutuyu kullanıcı kaldırdıysa kaldırılmış kalır", async () => {
    const C = await borclu("Yanlış tutar", 800);
    await p.supheli(C, 100, "2026-11-05");
    await p.kayit(C, "in", 300, GUN);
    await p.supheli(C, 400, GUN);
    const ilk = [500, 100, [0, 400], [200]];
    assert.deepEqual(await hal(C), ilk);
    await p.ok("300 → 3.000", duzelt(C, 300, { amount: "3000" }));
    await p.ok("not", duzelt(C, 3000, { note: "elden" }));
    await p.ok("3.000 → 450", duzelt(C, 3000, { amount: "450" }));
    assert.deepEqual(await hal(C), [350, 300, [0, 50], [0]], "450 de sığmaz");
    await p.ok("450 → 300", duzelt(C, 450, { amount: "300" }));
    assert.deepEqual(await hal(C), ilk);
    await p.ok("kutu kaldırılır", duzelt(C, 300, { doubtfulSkip: false }));
    await p.ok("300 → 450", duzelt(C, 300, { amount: "450" }));
    await p.ok("450 → 300", duzelt(C, 450, { amount: "300" }));
    assert.deepEqual(await hal(C), [500, 300, [0, 200], [0]]);

    // Yanlış yazılmadan önce ödemenin tamamı eski şüpheli kaydını kapatıyorsa da: normal caride tutulan kısmı 0'dır, kural yine de geri gelir.
    for (const [ad, ...yol] of [["Tamamı eski kayda", 100, 3000, 300], ["Arada küçültülür", 300, 50, 3000, 300], ["Eski tutara döner", 100, 3000, 100, 300]]) {
      const E = await borclu(ad, 800);
      await p.supheli(E, 100, "2026-11-05");
      await p.kayit(E, "in", yol[0], GUN);
      await p.supheli(E, 400, GUN);
      for (const [i, yeni] of yol.slice(1).entries()) await p.ok(`${yol[i]} → ${yeni}`, duzelt(E, yol[i], { amount: String(yeni) }));
      assert.deepEqual(await hal(E), ilk, ad);
    }
    // Silinmişken alınan 300 yüzünden geri yüklenince sığmayan ödeme: o kayıt silinip tutar düzeltilince kural geri gelir.
    const G = await borclu("Geri yüklenen", 800);
    await p.supheli(G, 100, "2026-11-05");
    await p.kayit(G, "in", 300, GUN);
    await p.supheli(G, 400, GUN);
    await sil(G, 300);
    const fazla = await supheli(G, 300, GUN);
    await geriYukle("Geri yüklenen", "account-entry");
    assert.deepEqual((await hal(G)).slice(0, 2), [500, 0], "kalan borcun tamamı şüpheli");
    await kayitSil(G, fazla);
    await p.ok("300 → 290", duzelt(G, 300, { amount: "290" }));
    assert.deepEqual(await hal(G), [510, 110, [0, 400], [190]]);

    const [B, f] = await faturali("Yanlış tutar, bağlı", 500);
    await p.kayit(B, "in", 100, GUN, { invoiceId: f.id });
    await p.supheli(B, 400, GUN);
    await p.ok("100 → 150", duzelt(B, 100, { amount: "150" }));
    assert.deepEqual(await hal(B), [350, 100, [250], [0]]);
    await p.ok("150 → 100", duzelt(B, 150, { amount: "100" }));
    assert.deepEqual(await hal(B), [400, 0, [400], [100]]);
  });

  it("kaydın tamamı Değersiz yazıldıysa sabah ödemesinin tutarı artırılır, silinip geri yüklenir: fazlası avanstır (ret yok)", async () => {
    for (const bagli of [true, false]) {
      const ad = `Değersizden Sonra ${bagli ? "Bağlı" : "Bağsız"}`;
      const [C, f] = await faturali(ad, 500);
      const tutar = async () => (await hal(C)).slice(0, 3);
      await p.kayit(C, "in", 100, GUN, bagli ? { invoiceId: f.id } : {});
      const id = await supheli(C, 400, GUN);
      await p.ok("değersiz", p.api.post(p.w(`accounts/${C}/doubtful/${id}/write-off`), { amount: "400", date: GUN }));
      assert.deepEqual(await tutar(), [0, 0, [0]]);
      await p.ok("düzelt", duzelt(C, 100, { amount: "130" }));
      assert.deepEqual(await tutar(), [-30, 0, [0]]);
      await sil(C, 130);
      await p.kayit(C, "in", 90, GUN);
      assert.deepEqual(await tutar(), [10, 10, [0]]);
      await geriYukle(ad, "account-entry");
      assert.deepEqual(await tutar(), [-120, 0, [0]]);
    }
  });

  it("kayıt sonraki ödemeyle kapanmış, müşteri 100 alacaklıyken: sabah ödemesi silinip geri yüklenince hiç silinmemiş gibi", async () => {
    const [C, f] = await faturali("Avanslı Müşteri", 500);
    await p.kayit(C, "in", 100, DUN, { invoiceId: f.id });
    await supheli(C, 400, DUN);
    await p.kayit(C, "in", 500, GUN);
    const once = await hal(C);
    assert.deepEqual(once, [-100, 0, [0], [100, 0]]);
    await sil(C, 100);
    await geriYukle("Avanslı Müşteri", "account-entry");
    assert.deepEqual(await hal(C), once);
  });

  it("ödeme de ardından alınan kayıt da silinip geri yüklenince hiç silinmemiş gibi", async () => {
    const [C, f] = await faturali("İkisi Silinen", 500);
    await p.kayit(C, "in", 100, GUN, { invoiceId: f.id });
    await sil(C, 100);
    await kayitSil(C, await supheli(C, 400, GUN));
    await geriYukle("İkisi Silinen", "account-entry");
    assert.deepEqual(await hal(C), [400, 400, [], [0]]);
    await geriYukle("İkisi Silinen", "doubtful");
    assert.deepEqual(await hal(C), [400, 0, [400], [100]]);
  });

  it("bağlı ödeme ne normal borca ne kendi faturasının şüpheli payına sığıyorsa açık nedenle reddedilir, hiçbir şey değişmez", async () => {
    // 200 fatura + 300 Borç Yaz; sabah 100 faturaya, kalan 400 şüpheliye. 450'nin en çok 200'ü faturanın payından düşer, 250'si normal caride kalırdı; normal borç 100.
    const [C, f] = await faturali("Sığmayan Bağlı", 200);
    await p.kayit(C, "debt", 300, "2026-11-02");
    await p.kayit(C, "in", 100, GUN, { invoiceId: f.id });
    await supheli(C, 400, GUN);
    const once = await hal(C);
    assert.deepEqual(once, [400, 0, [400], [100]]);
    const r = await duzelt(C, 100, { amount: "450" });
    assert.deepEqual([r.status, r.code], [409, "doubtful-normal-exceeds"], r.error);
    assert.deepEqual(await hal(C), once);
  });

  it("bağlı ödemenin günü düzeltilince baştan o günde yazılmış gibi", async () => {
    const [C, f] = await faturali("Gün", 500);
    await p.kayit(C, "in", 100, DUN, { invoiceId: f.id });
    await p.supheli(C, 400, DUN);
    assert.deepEqual(await hal(C), [400, 0, [400], [100]]);
    await p.ok("ertesi gün", duzelt(C, 100, { date: GUN }));
    assert.deepEqual(await hal(C), [400, 100, [300], [0]], "şüpheliden sonraki günün ödemesi düşer");
    await p.ok("geri", duzelt(C, 100, { date: DUN }));
    assert.deepEqual(await hal(C), [400, 0, [400], [100]]);
  });

  it("Düzenle: dokunmadan kaydetmek hiçbir şeyi değiştirmez; kutu kaldırılınca tamamı düşer, işaretlenince tamamı normal caride kalır", async () => {
    const C = await borclu("Kutu", 800);
    await p.supheli(C, 100, "2026-11-05");
    await p.kayit(C, "in", 300, GUN);
    await p.supheli(C, 400, GUN);
    const { id } = await odeme(C, 300);
    const satir = () => {
      const { updated_at: _at, updated_by: _by, ...row } = side.store.get("SELECT * FROM account_entries WHERE id = ?", id);
      return row;
    };
    const once = satir();
    assert.equal((await odeme(C, 300)).doubtfulSkip, true, "kutu işaretli açılır");
    await p.ok("dokunmadan", duzelt(C, 300));
    assert.deepEqual(satir(), once);
    assert.deepEqual(await hal(C), [500, 100, [0, 400], [200]]);
    await p.ok("kutu kaldırılır", duzelt(C, 300, { doubtfulSkip: false }));
    assert.deepEqual(await hal(C), [500, 300, [0, 200], [0]]);
    await p.ok("kutu işaretlenir", duzelt(C, 300, { doubtfulSkip: true }));
    assert.deepEqual(await hal(C), [500, 0, [100, 400], [300]]);
  });

  it("kutusu kaldırılan ilk ödeme kaydı kapatırsa ikinci ödemenin kutusu da işaretsiz görünür", async () => {
    const C = await borclu("İki Sabah Ödemesi", 900);
    await p.kayit(C, "in", 400, GUN);
    await p.kayit(C, "in", 100, GUN);
    await p.supheli(C, 400, GUN);
    assert.deepEqual(await hal(C), [400, 0, [400], [400, 100]]);
    await p.ok("düzelt", duzelt(C, 400, { doubtfulSkip: false }));
    assert.deepEqual(await hal(C), [400, 400, [0], [0, 0]]);
  });

  it("fatura iptal edilmeden önceki bildirim: önceki ödeme bağı kalkınca da şüpheliden düşmez, yanlış söylenmez", async () => {
    const [C, f] = await faturali("İptal", 200);
    await p.kayit(C, "debt", 600, "2026-11-01");
    await p.kayit(C, "in", 100, GUN, { invoiceId: f.id });
    await p.supheli(C, 400, GUN);
    assert.doesNotMatch((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).cancelNotice || "", /şüpheli/);
    await p.iptal(f.id);
    assert.deepEqual(await hal(C), [500, 100, [400], [100]]);
    // Sonradan yazılan bağlı ödemede bildirim sürer: bağı kalkınca düşer.
    const [D, g] = await faturali("İptal, Sonra", 200);
    await p.kayit(D, "debt", 600, "2026-10-01");
    await p.supheli(D, 400, GUN);
    await p.kayit(D, "in", 100, GUN, { invoiceId: g.id });
    assert.match((await p.ok("fatura", p.api.get(p.w(`invoices/${g.id}`)))).cancelNotice || "", /tahsilat şüpheli alacaktan düşer/);
  });

  it("güncellemeden önce yazılmış kayıt değişmez (S-258-63 = A); aynı gün yeni kayıt alınınca da", async () => {
    const [C, f] = await faturali("Eski Sürüm", 500);
    await p.kayit(C, "in", 100, GUN, { invoiceId: f.id });
    await p.supheli(C, 300, GUN);
    rawRun(side.db, "UPDATE account_entries SET doubtful_skip = 0 WHERE account_id = ?", C); // 2.5.7 bağlı ödemeye işaret koymuyordu
    assert.deepEqual(await hal(C), [400, 200, [200], [0]], "2.5.7'nin sonucu");
    await p.supheli(C, 200, GUN);
    assert.deepEqual(await hal(C), [400, 0, [200, 200], [0]]);
    await p.ok("yalnız açıklama", duzelt(C, 100, { note: "elden" }));
    assert.deepEqual(await hal(C), [400, 0, [200, 200], [0]]);
  });
});
