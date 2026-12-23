#!/usr/bin/env python3
# test-duzelt-3.py <ağaç> — kalıcı teste Ocak'ta şüpheliye alınan cari (C) ve devirden sonra şüpheliye alınan cari (D) hücreleri; yenileme testinin R2'si; ikinci devirde bilinen eski gün farkı.
import io,sys
kok=sys.argv[1].rstrip('/')
def degis(yol, ciftler):
    p=f'{kok}/{yol}'; s=io.open(p,encoding='utf-8').read()
    for eski,yeni in ciftler:
        assert s.count(eski)==1,(yol,s.count(eski),eski[:100]); s=s.replace(eski,yeni)
    io.open(p,'w',encoding='utf-8').write(s)
T='test/d1-ocak-tahsilati-devir-254.test.mjs'
degis(T,[
 ('''// 2.5.4 D1 tur 2 (dar kontrol dk-d1: YÜKSEK-1, ORTA-1). İki aile, ikisinde de devirli dosya = devirsiz dosya (S-KD3-3 = a):
''','''// 2.5.4 D1 tur 2 (dar kontrol dk-d1: YÜKSEK-1, ORTA-1; C ve D ana oturumun bulgusu, 23.12.2026). Dört aile, hepsinde devirli dosya = devirsiz dosya (S-KD3-3 = a):
'''),
 ('''// KÂHİN (ders 5): devredilmeyen''','''//   C) Devirden önce Ocak'ta şüpheliye alınmış cari + eski yılın faturasına bağlı Ocak tahsilatı. Yayımlanmış 2.5.3'te de devir "Devir Denetimi Tutmadı" diye duruyordu: devirli dosyada bağlı tahsilat 128'den hiç düşmüyordu.
//   D) Aynısı devirden SONRA: 2.5.3 tahsilatı "Normal cari hesaba işlenecek tahsilat … aşıyor" diye reddediyor (alacağın tamamı şüpheliyken) ya da 128'i hiç düşürmüyordu (bir kısmı şüpheliyken).
// KÂHİN (ders 5): devredilmeyen'''),
 ('''//   açığı bağların toplamıyla''','''//   C / D'yi yalnız anahtarı düzelten kod: C2, C3, C8, C9 (bağ açığa sığmıyor); sığmayan her bağı koparan: "bağın biçimi" C6; kart payını iki kez sayan: D5.
//   açığı bağların toplamıyla'''),
 ('''import { DEVIR, OKUMA, alis, bankaAc, borc, cariler, cek, devret, fatura, havale, iade, okunan, siraliAdimlar, supheli, tahsilat, yuru }''','''import { DEVIR, OKUMA, alis, bankaAc, borc, cariler, cek, devret, fatura, havale, iade, kart, okunan, siraliAdimlar, supheli, tahsilat, yuru }'''),
 ('''supheli(900), tahsilat(550, "2027-01-12"), supheliCikar("2027-01-13")], beklenen: { fatura: {}, bakiye: 350, supheli: 0 } },
};
''','''supheli(900), tahsilat(550, "2027-01-12"), supheliCikar("2027-01-13")], beklenen: { fatura: {}, bakiye: 350, supheli: 0 } },
  // C) Şüpheli kayıt devirden önce, Ocak'ta.
  C1: { ad: "03.01'de tamamı (1.000) şüpheli, 04.01'de X'e 300", adimlar: [...taban, supheli(1000, "2027-01-03"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 700 } },
  C2: { ad: "03.01'de tamamı şüpheli, 04.01'de X'e 500: 100'ü Y'ye kayar, 500'ün tamamı 128'den", adimlar: [...taban, supheli(1000, "2027-01-03"), tahsilat(500, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  C3: { ad: "02.01'de X'e 100, 03.01'de kalan 900 şüpheli, 04.01'de X'e 500", adimlar: [...taban, tahsilat(100, "2027-01-02", "X"), supheli(900, "2027-01-03"), tahsilat(500, "2027-01-04", "X")], beklenen: { fatura: { Y: 400 }, bakiye: 400, supheli: 400 } },
  C4: { ad: "tek fatura, bağsız para yok: 03.01'de tamamı şüpheli, 04.01'de X'e 300", adimlar: [X, supheli(900, "2027-01-03"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { X: 600 }, bakiye: 600, supheli: 600 } },
  C5: { ad: "03.01'de 400'ü şüpheli (tam X), 04.01'de X'e 300", adimlar: [...taban, supheli(400, "2027-01-03"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 100 } },
  C6: { ad: "03.01'de 400'ü şüpheli, 04.01'de X'e 500: 400'ü 128'den, 100'ü 120'den; bağ kalemde durur", adimlar: [...taban, supheli(400, "2027-01-03"), tahsilat(500, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 0 } },
  C7: { ad: "aynı gün önce X'e 100, sonra 900 şüpheli: günün başında şüpheliye alınır, tahsilat 128'den düşer", adimlar: [...taban, tahsilat(100, "2027-01-03", "X"), supheli(900, "2027-01-03")], beklenen: { fatura: { X: 300, Y: 600 }, bakiye: 900, supheli: 800 } },
  C8: { ad: "03.01'de tamamı şüpheli; 04.01'de X'e 200 iade ve 300 tahsilat", adimlar: [...taban, supheli(1000, "2027-01-03"), iade("X", 200, "2027-01-04"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  C9: { ad: "03.01'de tamamı şüpheli; 04.01'de X'e bağlı 500'lük havale", adimlar: [...taban, supheli(1000, "2027-01-03"), havale(500, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  // D) Şüpheli kayıt ve bağlı tahsilat devirden sonra.
  D1: { ad: "08.01'de tamamı şüpheli, 12.01'de X'e 300", adimlar: [X, supheli(900, "2027-01-08"), tahsilat(300, "2027-01-12", "X")], beklenen: { fatura: { X: 600 }, bakiye: 600, supheli: 600 } },
  D2: { ad: "iki faturanın tamamı şüpheli, 12.01'de X'e 300", adimlar: [...taban, supheli(1000, "2027-01-08"), tahsilat(300, "2027-01-12", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 700 } },
  D3: { ad: "08.01'de 400'ü şüpheli (tam X), 12.01'de X'e 300", adimlar: [...taban, supheli(400, "2027-01-08"), tahsilat(300, "2027-01-12", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 100 } },
  D4: { ad: "08.01'de 500'ü şüpheli (X + Y'nin 100'ü), 12.01'de Y'ye 200: 100'ü 128'den", adimlar: [...taban, supheli(500, "2027-01-08"), tahsilat(200, "2027-01-12", "Y")], beklenen: { fatura: { X: 400, Y: 400 }, bakiye: 800, supheli: 400 } },
  D5: { ad: "devreden 600'lük taksit kartı + Ocak faturası 300; 600'ü şüpheli (fatura + karttan 300), faturaya 200: 200'ü 128'den", adimlar: [kart(600, "2026-08-10", "2027-02-10"), fatura("X", 300, "2027-01-07", "2027-01-20"), supheli(600, "2027-01-08"), tahsilat(200, "2027-01-12", "X")], beklenen: { fatura: { X: 100 }, bakiye: 700, supheli: 400 } },
  D6: { ad: "iki faturanın tamamı şüpheli, 12.01'de X'e bağlı 300'lük havale", adimlar: [...taban, supheli(1000, "2027-01-08"), havale(300, "2027-01-12", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 700 } },
};
'''),
 ('''["A1", "A13", "A15", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A10", "A11"].map(no => [no, bicim(no)])), {''','''["A1", "A13", "A15", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A10", "A11", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9"].map(no => [no, bicim(no)])), {'''),
 ('''A10: ["bağsız", "X arşivi"], A11: ["X kalemi"],
    });
    const [cekin, havalenin] = ["A13", "A15"].map(no => ({ bag: "", arsiv: devirli.O[no].X.id }));
    assert.deepEqual(devirli.yanBaglar, { cheques: [cekin], cheque_events: [cekin], fin_events: [havalenin] });''','''A10: ["bağsız", "X arşivi"], A11: ["X kalemi"],
      C1: ["X kalemi"], C2: ["X arşivi"], C3: ["X kalemi", "X arşivi"], C4: ["X kalemi"], C5: ["X kalemi"], C6: ["X kalemi"], C7: ["X kalemi"], C8: ["X arşivi"], C9: ["X arşivi"],
    });
    const [cekin, havalenin, havale2] = ["A13", "A15", "C9"].map(no => ({ bag: "", arsiv: devirli.O[no].X.id }));
    assert.deepEqual(devirli.yanBaglar, { cheques: [cekin], cheque_events: [cekin], fin_events: [havalenin, havale2] });'''),
 ('''  it("(ikinci devir) 2027 → 2028: açık tutarlar, bakiye, gecikmiş, şüpheli, vadeler ve yaşlandırma yine devirsizle aynı", () => {
    for (const no in HUCRELER) {
      const [a, b] = [devirli.ikinci[no], devirsiz.ikinci[no]].map(({ tutarlar, bakiye, supheli: s128, gecikmis, vadeler, yas }) => listesiz(no, { tutarlar, bakiye, s128, gecikmis, vadeler, yas }));
''','''  it("(ikinci devir) 2027 → 2028: açık tutarlar, bakiye, gecikmiş, şüpheli, vadeler ve yaşlandırma yine devirsizle aynı", () => {
    // B4, B6: şüpheliden çıkarılmış faturasız borç ikinci devirde düz borçtur; onun yaşlandırma günü ikinci devirde ilk devrin gününden başlar (2.5.3'te de aynı, bütün faturasız borçlarda) → 2.5.5; gün sayısı karşılaştırılmaz.
    const eskiGun = new Set(["B4", "B6"]);
    for (const no in HUCRELER) {
      const [a, b] = [devirli.ikinci[no], devirsiz.ikinci[no]].map(({ tutarlar, bakiye, supheli: s128, gecikmis, vadeler, yas }) => listesiz(no, { tutarlar, bakiye, s128, gecikmis, vadeler, ...(eskiGun.has(no) ? {} : { yas }) }));
'''),
 ('''  const son = await bitir(api, is);
  assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
};
''','''  const son = await bitir(api, is);
  assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
  return is;
};
'''),
])
s=io.open(f'{kok}/{T}',encoding='utf-8').read()
a=s.index('describe("2.5.4 D1 tur 2 — Devri Yenile"'); b=s.index('  it("2.5.3 ile devredilmiş dosyada Devri Yenile biter')
yeni='''describe("2.5.4 D1 tur 2 — Devri Yenile", () => {
  it("bugünkü sürümün devri iki kez yenilenir: Aralık düzeltmesi bağı açığa sığdırırsa bağ kaleme döner; sığdırmazsa program nedenini yazıp durur; kullanıcının devirden sonra kurduğu bağ korunur", { timeout: 900_000 }, async () => {
    const s = saat("2026-01-02");
    const side = await boot({ now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "D1 Ocak Yenile" })).data.company.id;
      const p = islemler(side.api, company);
      await bankaAc(p);
      const A1 = HUCRELER.A1.adimlar;
      // R4: Ocak'ta şüpheliye alınmış (C2); R5: devirden sonra şüpheliye alınmış ve X'e bağlı tahsilat yazılmış (D3).
      const isler = { R0: A1, R1: A1, R2: [...taban, supheli(500), tahsilat(400, "2027-01-03", "X")], R3: A1, R4: HUCRELER.C2.adimlar, R5: HUCRELER.D3.adimlar };
      const O = await cariler(p, isler, true);
      const hata = {};
      const sirali = siraliAdimlar(isler);
      await yuru(p, s, sirali.filter(is => is.gun < DEVIR), O, hata);
      const aralik = Object.fromEntries(["R1", "R2"].map(no => [no, satirNo(side, company, O[no].C, "2026-12-02")])); // devirden sonra arşiv dosyasındadır
      s.gun(DEVIR);
      await devret(side.api, company, "2026-12-31");
      await yuru(p, s, sirali.filter(is => is.gun >= DEVIR), O, hata);
      assert.deepEqual(hata, {}, "ön koşul: bütün adımlar yapıldı");
      const GUN = { R4: "2027-01-04", R5: "2027-01-12" };
      const bag = no => read(liveOf(side, company), "SELECT invoice_id AS bag FROM account_entries WHERE account_id = ? AND date = ? AND kind = 'in'", O[no].C, GUN[no] || "2027-01-03")[0].bag;
      const baglar = () => ["R0", "R1", "R2", "R3", "R4", "R5"].map(bag);
      const kalem = (no, ad) => `devir-2026-kalem-inv:${O[no][ad].id}`;
      assert.deepEqual(baglar(), ["", "", kalem("R2", "X"), "", "", kalem("R5", "X")], "ön koşul: R2 ile R5'in bağı açığa sığar, öbürleri sığmaz");
      s.gun("2027-01-13");
      await tahsilatDuzelt(p, O.R3.C, satirNo(side, company, O.R3.C, "2027-01-03"), 500, "2027-01-03", { invoiceId: kalem("R3", "Y") });
      const r3 = { fatura: { X: 400, Y: 100 }, bakiye: 500, supheli: 500 };
      assert.deepEqual(await hal(p, "R3", O.R3), r3, "ön koşul: kullanıcı tahsilatı Y'ye bağladı");
      // Oturum: R1'in Aralık tahsilatı 500 → 300 (X'in açığı 600: bağ sığar); R2'ninki 500 → 700 (X'in açığı 200: devirde kaleme kurulmuş 400'lük bağ artık sığmaz → S-YEN-1 = A: program durur ve söyler).
      const is = await yenileBaslat(side.api, company);
      const oturumda = islemler(side.api, company, url => oturum(url, company, is));
      await tahsilatDuzelt(oturumda, O.R1.C, aralik.R1, 300, "2026-12-02");
      await tahsilatDuzelt(oturumda, O.R2.C, aralik.R2, 700, "2026-12-02");
      const durdu = await bitir(side.api, is);
      assert.deepEqual([durdu.state, durdu.nedenler?.[0]?.kod], ["oturum", "yenile:cakisma"], JSON.stringify(durdu.nedenler || durdu).slice(0, 900));
      assert.match(JSON.stringify(durdu.nedenler), /Cari R2/, "iletide cari yazılı");
      await tahsilatDuzelt(oturumda, O.R2.C, aralik.R2, 500, "2026-12-02");
      const son = await bitir(side.api, is);
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
      const beklenen = { R0: HUCRELER.A1.beklenen, R1: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 500 }, R2: { fatura: { Y: 600 }, bakiye: 600, supheli: 100 }, R3: r3, R4: HUCRELER.C2.beklenen, R5: HUCRELER.D3.beklenen };
      for (const kez of ["yenilemeden sonra", "ikinci yenilemeden sonra"]) {
        if (kez.startsWith("ikinci")) await yenile(side.api, company);
        for (const no in beklenen) assert.deepEqual(await hal(p, no, O[no]), beklenen[no], `${no} ${kez}`);
        assert.deepEqual(baglar(), ["", kalem("R1", "X"), kalem("R2", "X"), kalem("R3", "Y"), "", kalem("R5", "X")], kez);
        await p.mutabakat(kez);
      }
    } finally {
      await side.server.close();
    }
  });
'''
s=s[:a]+yeni+s[b:]
io.open(f'{kok}/{T}','w',encoding='utf-8').write(s)
degis(T,[
 ('''  it("2.5.3 ile devredilmiş dosyada Devri Yenile biter; sayılar elle hesapla aynı"''','''  it("2.5.3 ile devredilmiş dosya: devirden sonra şüpheliye alınmış carinin sayıları açılışta düzelir, Devri Yenile biter; sayılar elle hesapla aynı"'''),
 ('''      const isler = Object.fromEntries(["A1", "A2", "A3", "A6", "B5"].map(no => [no, HUCRELER[no].adimlar]));''','''      const isler = Object.fromEntries(["A1", "A2", "A3", "A6", "B5", "D3", "D4"].map(no => [no, HUCRELER[no].adimlar]));
      const sirali = siraliAdimlar(isler);'''),
 ('''        await yuru(p, s, siraliAdimlar(isler), O, hata);
        assert.deepEqual(hata, {}, "ön koşul: bütün adımlar yapıldı");
        s.gun(DEVIR);
        await devret(api, company, "2026-12-31");
      } finally {''','''        await yuru(p, s, sirali.filter(is => is.gun < DEVIR), O, hata);
        s.gun(DEVIR);
        await devret(api, company, "2026-12-31");
        await yuru(p, s, sirali.filter(is => is.gun >= DEVIR), O, hata);
        assert.deepEqual(hata, {}, "ön koşul: bütün adımlar yapıldı");
        assert.deepEqual([(await hal(p, "D3", O.D3)).supheli, (await hal(p, "D4", O.D4)).supheli], [400, 500], "ön koşul: 2.5.3 bağlı tahsilatı 128'den düşmüyor");
      } finally {'''),
 ('''      const yeni = saat("2027-01-06");
      const side = await boot({ ...dizin, now: yeni.now });
      try {
        const p = islemler(side.api, company);
        await yenile(side.api, company);''','''      const yeni = saat("2027-01-14");
      const side = await boot({ ...dizin, now: yeni.now });
      try {
        const p = islemler(side.api, company);
        for (const no of ["D3", "D4"]) assert.deepEqual(await hal(p, no, O[no]), HUCRELER[no].beklenen, `${no}: yenilemeden önce, bugünkü sürümde`);
        await p.mutabakat("yenilemeden önce");
        await yenile(side.api, company);'''),
])
F='test/fixtures/supheli-devir-254-ortak.mjs'
degis(F,[
 ('''{ ...acik, cash: pesin ? [{ method: "cash", amount: pesin }] : [] }, { fiyat: 100, vade }); }];
''','''{ ...acik, cash: pesin ? [{ method: "cash", amount: pesin }] : [] }, { fiyat: 100, vade }); o[ad].yeni = gun > "2026-12-31"; }];
export const kart = (tutar, gun, ilkVade) => [gun, (p, o) => p.kart(o.C, gun, tutar, 2, ilkVade)];
'''),
 ('''hedef(ad, gun) { return devirli && gun >= DEVIR ? `devir-2026-kalem-inv:${this[ad].id}` : this[ad].id; }''','''hedef(ad, gun) { return devirli && gun >= DEVIR && !this[ad].yeni ? `devir-2026-kalem-inv:${this[ad].id}` : this[ad].id; }'''),
])
degis('test/d1-supheli-sinif-254.test.mjs',[
 ('import { DEVIR, OKUMA, borc, cariler, devret, fatura, okunan, siraliAdimlar, supheli, tahsilat, yuru }','import { DEVIR, OKUMA, borc, cariler, devret, fatura, kart, okunan, siraliAdimlar, supheli, tahsilat, yuru }'),
 ('''const kart = (tutar, gun, ilkVade) => [gun, (p, o) => p.kart(o.C, gun, tutar, 2, ilkVade)];
''',''),
])
print('uygulandı')
