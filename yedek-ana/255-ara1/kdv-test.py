p='/root/destek-ortam/ana-yk/kdv-255/test/degersiz-kdv-payi-255.test.mjs'
t=open(p,encoding='utf-8').read()
son='''  it("20: aynı adlı iki cari — pay yalnız yazılanın", async () => {'''
assert t.count(son)==1
yeni='''  // 21–27 (dk-son-4): pay, kaydın KENDİ borçlarından ve henüz değersiz yazılmamış kısımdan ayrılır. Yanlış kod: borç sırasının o anki hâlinden okuyan — silinen satırın ardından öbür fatura yeniden gelir
  // (pay 0, "bir kuruşun altında"); kayıtları yalnız sırayla atlayan — faturadan önce açılan kayda faturanın payı yazılır.
  const faturaPayi = (D, ...dids) => {
    const out = new Map();
    for (const did of dids) for (const [, , detay] of D.pay(did)) for (const row of JSON.parse(detay || "[]")) { const s = out.get(row.fatura) || [0, 0]; out.set(row.fatura, [s[0] + row.tutar, s[1] + row.pay]); }
    return [...out.values()].map(row => row.map(value => value / 100));
  };
  const sil = (D, C, did, sira) => D.sil2(C, did, D.satirlar("SELECT id FROM account_entries WHERE source = 'doubtful' AND source_id = ? ORDER BY rowid", did)[sira].id);

  it("21: iki fatura, tek kayıt — ilk satır silinip yeniden yazılınca pay aynı (3.360), her faturanınki kendi KDV'si", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    await D.fatura(C, FATURA, { net: 8400, kdv: 20 });
    D.gun("2026-08-04");
    await D.fatura(C, "2026-08-04", { net: 8400, kdv: 20 });
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, 20160, SUPHELI);
    D.gun(YAZIM);
    for (let i = 0; i < 2; i += 1) await D.degersiz(C, did, 10080, YAZIM, { vatShare: true });
    await sil(D, C, did, 0);
    const form = await D.form(C, did, YAZIM);
    assert.deepEqual([form.vatShareMinor, form.vatShareWhy], [168000, ""], "o anki sıradan okuyan: 0, 'bir kuruşun altında'");
    await D.degersiz(C, did, 10080, YAZIM, { vatShare: true });
    assert.deepEqual(faturaPayi(D, did), [[10080, 1680], [10080, 1680]]);
    const m = await D.mizan();
    assert.deepEqual([m["191"], m["659"], m["128"] || 0], [3360, 16800, 0]);
    await D.mutabakat("21");
  });

  it("22: iki fatura (%20 ve %10), iki kayıt — hangisi önce yazılırsa yazılsın 1.000 ve 500", async () => {
    for (const ters of [false, true]) {
      const D = await ac("2026-01-02");
      const C = await ikiFatura(D);
      const kayitlar = [[await D.supheliAl(C, 6000, "2026-03-02"), 6000, 100000], [await D.supheliAl(C, 5500, "2026-03-02"), 5500, 50000]];
      for (const [did, tutar] of ters ? [...kayitlar].reverse() : kayitlar) await D.degersiz(C, did, tutar, "2026-03-02", { vatShare: true });
      assert.deepEqual(kayitlar.map(([did]) => D.paylar(did)[0]), kayitlar.map(row => row[2]), `${ters ? "ikinci" : "birinci"} kayıt önce; sıradan okuyan: 83,33`);
      await D.mutabakat("22");
    }
  });

  it("23: ilk satır kutusuz, ikincisi kutulu; ilki silinip kutulu yazılınca kendi faturasının payı (1.000)", async () => {
    const D = await ac("2026-01-02");
    const C = await ikiFatura(D);
    const did = await D.supheliAl(C, 11500, "2026-03-02");
    await D.degersiz(C, did, 6000, "2026-03-02");
    await D.degersiz(C, did, 5500, "2026-03-02", { vatShare: true });
    assert.deepEqual(D.paylar(did), [0, 50000]);
    await sil(D, C, did, 0);
    await D.degersiz(C, did, 6000, "2026-03-02", { vatShare: true });
    assert.deepEqual(faturaPayi(D, did), [[5500, 500], [6000, 1000]]);
    await D.mutabakat("23");
  });

  it("24: eski borç faturadan ÖNCE şüpheliye alınmış — o kaydın payı yok, faturanın kaydında payın tamamı (1.680)", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    await D.kayit(C, "debt", 3000, FATURA, { dueDate: "2026-12-31" });
    D.gun(SUPHELI);
    const eski = await D.supheliAl(C, 3000, SUPHELI);
    D.gun("2026-09-15");
    await D.fatura(C, "2026-09-15", { net: 8400, kdv: 20, vade: "2026-09-20" });
    D.gun("2026-10-01");
    const yeni = await D.supheliAl(C, 10080, "2026-10-01");
    D.gun(YAZIM);
    await D.reddedilir(C, eski, 3000, YAZIM, /^Bu alacak faturadan doğmadığı için KDV payı yok\\.$/);
    await D.degersiz(C, yeni, 10080, YAZIM, { vatShare: true });
    assert.deepEqual(D.paylar(yeni), [168000], "kayıtları vade sırasıyla atlayan: 1.180");
    await D.degersiz(C, eski, 3000, YAZIM);
    await D.mutabakat("24");
  });

  it("25: iki ayrı kayıt, farklı KDV oranı, ilk faturanın vadesi sonra — ikinci kaydın payı kendi faturasından (500)", async () => {
    const D = await ac("2026-01-02");
    D.gun("2026-01-10");
    const C = await D.cari("Müşteri");
    await D.fatura(C, "2026-01-10", { net: 5000, kdv: 20, vade: "2026-06-30" });
    const ilk = await D.supheliAl(C, 6000, "2026-01-10");
    D.gun("2026-02-10");
    await D.fatura(C, "2026-02-10", { net: 5000, kdv: 10, vade: "2026-02-20" });
    const iki = await D.supheliAl(C, 5500, "2026-02-10");
    D.gun("2026-03-02");
    await D.degersiz(C, iki, 5500, "2026-03-02", { vatShare: true });
    assert.deepEqual(D.paylar(iki), [50000], "vade sırasıyla: 916,67");
    await D.degersiz(C, ilk, 6000, "2026-03-02", { vatShare: true });
    assert.deepEqual(D.paylar(ilk), [100000]);
    await D.mutabakat("25");
  });

  it("26: üç fatura; ilki değersiz yazıldıktan sonra gelen faturasız para sıradakini kapatır — pay üçüncüden (1.000)", async () => {
    const D = await ac("2026-01-02");
    D.gun("2026-01-10");
    const C = await D.cari("Müşteri");
    await D.fatura(C, "2026-01-10", { net: 5000, kdv: 20 });
    D.gun("2026-01-20");
    await D.fatura(C, "2026-01-20", { net: 5000, kdv: 10 });
    D.gun("2026-02-10");
    await D.fatura(C, "2026-02-10", { net: 5000, kdv: 20 });
    D.gun("2026-03-02");
    const did = await D.supheliAl(C, 17500, "2026-03-02");
    await D.degersiz(C, did, 6000, "2026-03-02", { vatShare: true });
    D.gun("2026-03-10");
    await D.kayit(C, "in", 5500, "2026-03-10");
    D.gun("2026-03-20");
    await D.degersiz(C, did, 6000, "2026-03-20", { vatShare: true });
    assert.deepEqual(D.paylar(did), [100000, 100000], "yazılmış satırı yok sayıp parayı ilk faturaya veren: 954,55");
    await D.mutabakat("26");
  });

  it("27: kapalı kutunun nedeni — KDV'sinin tamamı alınmış fatura ve sonradan taksitlendirilmiş borç", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    const f = await D.fatura(C, FATURA, { lines: [{ name: "Danışmanlık", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }, { name: "Yayın", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 10 }] });
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, 11500, SUPHELI);
    D.gun(YAZIM);
    await D.degersiz(C, did, 5000, YAZIM, { vatShare: true });
    assert.deepEqual(D.paylar(did), [65217]);
    const kalem = (await D.oku(`invoices/${f}`)).lines.find(line => line.vatRate === 20);
    await D.fatura(C, YAZIM, { kind: "sale_return", originalId: f, lines: [{ originLineId: kalem.id, qty: 1 }] });
    assert.equal((await D.form(C, did, YAZIM)).vatShareWhy, "Bu alacağın faturasındaki KDV payının tamamı daha önce alındı.", "önce: 'bir kuruşun altında'");
    D.gun(FATURA);
    const T = await D.cari("Taksitli");
    await D.fatura(T, FATURA, { net: 5000, kdv: 20 });
    await D.kart(T, FATURA, 6000, 3, "2026-09-10");
    D.gun(SUPHELI);
    const tid = await D.supheliAl(T, 6000, SUPHELI);
    assert.equal((await D.form(T, tid, SUPHELI)).vatShareWhy, "Bu borç sonradan taksitlendirildiği için hangi faturadan geldiği ayrılamıyor; KDV payı yok.", "önce: 'faturadan doğmadığı için'");
    await D.reddedilir(T, tid, 6000, SUPHELI, /sonradan taksitlendirildiği için/);
  });

'''
t=t.replace(son,yeni+son)
open(p,'w',encoding='utf-8').write(t); print('yazıldı')
