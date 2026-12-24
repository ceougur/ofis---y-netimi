# goz-turu-son.py'nin testleri. Kullanım: python3 -I goz-turu-son-t.py <ağaç>
import sys
K = sys.argv[1] + "/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:160])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("test/mutabakat-uyari-yazisi-255.test.mjs", [
    ("""(100,00 TL) aşıyor; ${satirYazisi} cariyi alacaklıya düşürüyor (bakiye -100,00 TL). Ne yapmalı: önce bu satırı silin""", """(100,00 TL) aşıyor. Ne yapmalı: önce bu satırı silin"""),
    ("""  it("satırı kaybolmuş başlık: carinin adı yazılır, iç kod yazılmaz", async () => {""", """  // Bağımsız göz (dk-son-6): satır hem kalanı hem carinin borcunu aşınca iki kez sayılıyor, beş caride "(ve 7 satır daha)" yazıyordu; ayrıca yazılan yol (tek tek silme) reddediliyordu.
  it("beş caride bozuk satır: üçü adıyla, kalanı cari sayısıyla; tek tek düzeltme kabul edilmediğinden destek yolu yazılır", async () => {
    const satirlar = [];
    const kayitlar = [];
    for (const ad of ["Beş Bir", "Beş İki", "Beş Üç", "Beş Dört", "Beş Beş"]) {
      const C = await cari(ad, 6000);
      const did = await supheli(C, 6000);
      await must("değersiz", api.post(`${W}/accounts/${C}/doubtful/${did}/write-off`, { amount: "50", date: "2026-10-25" }));
      const { id } = side.db.prepare("SELECT id FROM account_entries WHERE account_id = ? AND source = 'doubtful'").get(C);
      satirlar.push(["account_entries", "amount", 7000, id], ["fin_events", "try_minor", 700000, baslik("doubtful_writeoff", id)]);
      kayitlar.push({ C, did, id });
    }
    const geri = await boz(satirlar);
    const { ok, hint } = await denetim("doubtful:records");
    assert.equal(ok, false);
    assert.match(hint, /^(?:Beş (?:Bir|İki|Üç|Dört|Beş): 25\\.10\\.2026 tarihli 7\\.000,00 TL Değersiz Alacak satırı, o gün kayıtta kalan şüpheli tutarı \\(6\\.000,00 TL\\) aşıyor(?:; )?){3} \\(ve 2 cari daha\\)\\. Ne yapmalı: Birden çok caride olduğu için program tek tek düzeltmeyi kabul etmez; DestekOfis desteğine başvurun\\.$/);
    const { C, did, id } = kayitlar[0];
    assert.equal((await api.del(`${W}/accounts/${C}/doubtful/${did}/write-offs/${id}`)).status, 409, "tek carinin satırını silmek gerçekten reddediliyor");
    await geri();
    assert.equal((await denetim("doubtful:records")).ok, true, "satırlar yerine kondu");
  });

  it("satırı kaybolmuş başlık: carinin adı yazılır, iç kod yazılmaz", async () => {"""),
    (""" \\(ve 1 cari daha\\)\\. Ne yapmalı: /);""", """ \\(ve 1 cari daha\\)\\. Ne yapmalı: Birden çok caride olduğu için program tek tek düzeltmeyi kabul etmez; DestekOfis desteğine başvurun\\.$/);"""),
])
degis("test/devir-ikinci-yil-255.test.mjs", [
    ("""  H24: [["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)]],
""", """  // Mali müşavir 2026 kârını 2027'de kendisi Geçmiş Yıllar'a aldı (programdaki tek yol Açılış Eşleştirme): 590 B 100.000 + 519 B 5.000 / 570 A 105.000. Bağımsız göz dk-para2 B-1.
  H23b: [["2026-12-01", p => p.ok("kasa açılışı", p.api.post(p.w("cash/opening"), { amount: "5.000", date: "2026-12-01" }))], ["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)], ["2027-06-11", esle("2027-06-11", [{ account: "590", side: "debit", amount: "100.000" }, { account: "570", side: "credit", amount: "105.000" }])]],
  H24: [["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)]],
"""),
    ("""  it("(H26) 2026 sonucu 0: aktarım fişi yok""", """  it("(H23) 2027'de Açılış Eşleştirme'yle 570'e alınmış 2026 kârı ikinci devirde yeniden aktarılmaz: 570 105.000, 590 80.000; Bilanço'da 2027 kârı 80.000", async () => {
    const p = k.p("H23b");
    assert.deepEqual([acilisFisi(k.g.H23b.dosya(), "2028-01-01"), aktarimlar(arsivDosyasi(k.g.H23b, "2027"))], [{ 570: -105000, 590: -80000 }, []]);
    const tablo = await bilanco(p, "2028-01-31");
    assert.deepEqual([tablo.fark, tablo.ozkaynak, Object.values(tablo.kar).sort((a, b) => a - b)], [0, 185000, [80000, 105000]]);
  });
  it("(H26) 2026 sonucu 0: aktarım fişi yok"""),
    ("bütün 590'ı aktaran: H23 ·", "bütün 590'ı aktaran: H23 · müşavirin aldığı kârı yeniden aktaran: H23b (570.2026 100.000 + 570 105.000, 590 −20.000) ·"),
])
degis("test/kart-kalan-sinir-255.test.mjs", [
    ("""import { boot } from "./banka-210-ortak.mjs";
""", """import { boot, pdfText } from "./banka-210-ortak.mjs";
"""),
    ("""  it("L4 Alacak Yaz, bağsız tahsilat ve alış ayrı göstergelerde", async () => {""", """  // Bağımsız gözler (dk-para3-hesap, dk-para3-ekran): müşteriye verilen kâğıtta toplam 900, tahsil edilen 200, kalan 550 yazıyor, 150'nin nedeni hiçbir yerde yazmıyordu.
  it("Taksit Ekstresi ve makbuz Alacak Yaz / alışla kapananı kendi adıyla yazar; yoksa satır da yoktur", async () => {
    const pdf = async url => {
      const { status, buffer } = await p.api.raw("GET", p.w(url));
      assert.equal(status, 200, url);
      return pdfText(buffer).replace(/\\s+/g, " ");
    };
    const oku = async id => {
      const { entries } = await kartOku(id);
      return [await pdf(`plans/${id}/ekstre.pdf`), await pdf(`plans/${id}/entries/${entries.find(row => row.kind === "in").id}/makbuz.pdf`)];
    };
    const C = await cari("Kâğıt");
    const id = await yeniBorc(C);
    await alacakYaz(C, 100);
    await alis(C, 50);
    await p.karttan(C, 200, ileri(), id);
    await bekle(id, [900, 200, 0, 100, 50, 550], "kâğıt");
    const [ekstre, makbuz] = await oku(id);
    for (const metin of ["Alacak Yaz ile kapanan: 100,00 TL (tahsilat sayılmaz)", "Alış ile kapanan: 50,00 TL (tahsilat sayılmaz)"]) assert.ok(ekstre.includes(metin), `ekstre: ${metin}`);
    for (const metin of ["Alacak Yaz ile kapanan", "Alış ile kapanan", "550,00 TL"]) assert.ok(makbuz.includes(metin), `makbuz: ${metin} — ${makbuz.slice(0, 600)}`);
    const D = await cari("Kâğıt düz");
    const duz = await yeniBorc(D);
    await p.karttan(D, 200, ileri(), duz);
    for (const metin of await oku(duz)) assert.doesNotMatch(metin, /ile kapanan/);
  });
  it("L4 Alacak Yaz, bağsız tahsilat ve alış ayrı göstergelerde", async () => {"""),
])
