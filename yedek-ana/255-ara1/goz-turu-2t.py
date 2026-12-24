K='/root/destek-ortam/ana-yk/aday9-255/'
def yaz(ad, degisim):
    t=open(K+ad,encoding='utf-8').read()
    for a,b in degisim:
        assert t.count(a)==1,(ad,t.count(a),a[:110]); t=t.replace(a,b)
    open(K+ad,'w',encoding='utf-8').write(t)
p='test/gider-alinan-para-255.test.mjs'; t=open(K+p,encoding='utf-8').read()
i=t.index('  it("9 — carinin bize de borcu var'); j=t.index('  it("11 — aynı gün iki işaretsiz')
eski=t[i:j]
iade=eski[eski.index('        const kart = await must("fatura"'):eski.index('      }, 12000, { gider: 2000')]
satirlar=[s.strip() for s in iade.strip().split('\n')]
assert len(satirlar)==2 and satirlar[1].startswith('await must("iade"'),satirlar
yeni='''  /** Faturanın tamamını iade alır. */
  const tamIade = async (id, f, issueDate) => {
    '''+satirlar[0]+'''
    '''+satirlar[1].replace('issueDate: "2026-10-05"','issueDate')+'''
  };
  // S-PG-3 (G2, G4): açık borç = o gün AÇIK duran ödenecek kalemler. Bağımsız göz dk-gider-2 B-1: carinin bize olan borcuyla kapanmış borcumuz yeniden açılıp "açık borç" sayılıyordu.
  it("9 — carinin bize de borcu var (satış 5.000, alış 8.000), 10.000 ödenir: açık borcumuz aradaki 3.000'dir, 7.000 gider, bakiye 0", async () => {
    await ikiYol("A9", async id => {
      const [satis, alis] = [await go.satis(id, 5000, "2026-10-01"), await go.alis(id, 8000, "2026-10-05")];
      return async () => esit([await go.faturaKalan(satis.id), await go.faturaKalan(alis.id)], [5000, 5000], "iki fatura birbirini yalnız Mahsup Et ile kapatır (karar (5))");
    }, 10000, { gider: 7000, bakiye: 0 });
  });
  it("10 — satış 10.000 tahsil edilip iade alındı (tahsilat faturaya bağlı ya da bağsız): iade borcu önce kapanır, 12.000 ödemede gider 2.000", async () => {
    for (const bagli of [false, true]) {
      await ikiYol(`A10 ${bagli ? "bağlı" : "bağsız"}`, async id => {
        const f = await go.satis(id, 10000, "2026-10-01");
        await go.yaz(id, { kind: "in", amount: 10000, date: "2026-10-02", ...(bagli ? { invoiceId: f.id } : {}) });
        await tamIade(id, f, "2026-10-05");
      }, 12000, { gider: 2000, bakiye: 0 });
    }
  });
'''
t=t[:i]+yeni+t[j:]
a='''    red(await adres(id, entryId, 0), 400, undefined);
  });
'''
assert t.count(a)==1
t=t.replace(a,a+'''  it("14 — birbirini kapatmış iki eski kayıt açık borç değildir (bakiye 0): 3.000 kira ödemesinin tamamı gider, bakiye 0, Vade Takip boş", async () => {
    for (const [ad, kur] of [
      ["Borç Yaz 5.000, Alacak Yaz 5.000", async id => { await go.borc(id, 5000, "2026-10-01"); await go.alacak(id, 5000, "2026-10-05"); }],
      ["satış 5.000, alış 5.000", async id => { await go.satis(id, 5000, "2026-10-01"); await go.alis(id, 5000, "2026-10-05"); }],
    ]) {
      await ikiYol(`A14 ${ad}`, async id => {
        await kur(id);
        esit(await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`)), { date: "2026-10-16", open: 0, received: 0 }, ad);
        const once = await go.vade(id);
        return async () => esit(await go.vade(id), once, `${ad}: ödeme eski kaydı yeniden açmaz`);
      }, 3000, { gider: 3000, bakiye: 0 });
    }
  });
  it("15 — kısmen tahsil edilmiş satışın tamamı iade alındı (satış 10.000, tahsilat 6.000): borcumuz 6.000'dir, 12.000 ödemede gider 6.000, bakiye 0, iade edilen fatura kapalı", async () => {
    for (const bagli of [false, true]) {
      await ikiYol(`A15 ${bagli ? "bağlı" : "bağsız"}`, async id => {
        const f = await go.satis(id, 10000, "2026-10-01");
        await go.yaz(id, { kind: "in", amount: 6000, date: "2026-10-02", ...(bagli ? { invoiceId: f.id } : {}) });
        await tamIade(id, f, "2026-10-05");
        return async () => esit(await go.faturaKalan(f.id), 0, "iade edilen fatura");
      }, 12000, { gider: 6000, bakiye: 0 });
    }
  });
  it("16 — Düzelt'in cümlesi kayıttan SONRAKİ alınan parayı söyler: 10.000 alındı, 12.000 işaretsiz ödendi, sonra 3.000 alış → gider 10.000, alınandan 8.000 kalır", async () => {
    const id = await go.cari("A16 Cümle");
    await go.yaz(id, { kind: "in", amount: 10000, date: "2026-10-01" });
    const { entryId } = await go.odeme(id, 12000, "2026-10-16");
    await go.alis(id, 3000, "2026-10-20");
    const cumle = await must("ön okuma", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16&payment=${entryId}&amount=12000`));
    esit([cumle, (await go.duzelt(id, entryId, { expense: true, expenseCode: "rent" })).expenseWritten], [{ date: "2026-10-16", expense: 10000, received: 8000 }, { amount: 10000, open: 2000 }]);
    const sonra = await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-20`));
    esit([sonra.received, sonra.open + sonra.received, await go.bakiye(id)], [cumle.received, 11000, -11000]);
    await go.mutabakat("A16");
  });
  // Bağımsız ölçü (borç sırası okunmadan): açık borç + alınan para = carinin alacaklı bakiyesi; işaretli ödeme bakiyeyi yalnız açık borç kadar değiştirir.
  it("17 — rastgele kayıtlar (3 tohum): açık borç + alınan para = alacaklı bakiye; baştan ve sonradan işaretlenen ödeme aynı gideri yazar", async () => {
    const turler = ["borc", "alacak", "satis", "alis", "in", "out"];
    for (const tohum of [1, 2, 3]) {
      let x = tohum * 7919;
      const sec = n => (x = (x * 1103515245 + 12345) % 2147483648) % n;
      for (let k = 0; k < 6; k += 1) {
        const adimlar = Array.from({ length: 3 + sec(5) }, (_, n) => [turler[sec(6)], 1000 * (1 + sec(9)), `2026-10-${String(n + 1).padStart(2, "0")}`]);
        const tutar = 1000 * (1 + sec(20));
        const ad = `A17-${tohum}-${k} ${adimlar.map(([tur, para]) => `${tur} ${para}`).join(", ")} | ${tutar}`;
        const okunan = [];
        for (const yol of ["baştan", "sonradan"]) {
          const id = await go.cari(`A17 ${tohum} ${k} ${yol}`);
          for (const [tur, para, gun] of adimlar) await (tur === "in" || tur === "out" ? go.yaz(id, { kind: tur, amount: para, date: gun }) : go[tur](id, para, gun));
          const [once, acik] = [await go.bakiye(id), await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`))];
          esit(acik.open + acik.received, Math.max(0, -once), `${ad}: açık borç + alınan para`);
          const { entryId, expenseWritten } = yol === "baştan" ? await go.gider(id, tutar, "2026-10-16") : await go.odeme(id, tutar, "2026-10-16");
          const yazilan = yol === "baştan" ? expenseWritten : (await go.duzelt(id, entryId, { expense: true, expenseCode: "rent" })).expenseWritten;
          esit([yazilan.amount, await go.bakiye(id)], [Math.max(0, tutar - acik.open), once + Math.min(tutar, acik.open)], `${ad}: ${yol}`);
          okunan.push([yazilan, await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`))]);
        }
        esit(okunan[0], okunan[1], `${ad}: iki yol`);
      }
    }
    await go.mutabakat("A17");
  });
''')
b='''//   fatura 8.000 açık) · karşı yönlü borcu mahsup edip ölçen (9: baştan 7.000, sonradan 2.000) · bağsız tahsilatlı satışın iadesini alınan para sayan (10: K 12.000) · alınan payı ödeme varken /
//   yokken farkından ölçen (11: K 2.000) · geçmişe işareti yazmayan (13: devirlide açık 8.100).
'''
assert t.count(b)==1
t=t.replace(b,'''//   fatura 8.000 açık) · karşı yönlü borçla kapanmış borcu yeniden açan (9: K 2.000; 14: K 0; 15: K 2.000) · sonradan işarette yeniden açan (9, 14, 15 "sonradan") · bağsız tahsilatlı satışın iadesini
//   alınan para sayan (10: K 12.000) · alınan payı ödeme varken / yokken farkından ölçen (11: K 2.000) · geçmişe işareti yazmayan (13: devirlide açık 8.100) · cümlede kayıttan önceki alınanı söyleyen (16: 10.000).
''')
open(K+p,'w',encoding='utf-8').write(t)
yaz('test/devir-ikinci-yil-255.test.mjs',[
 ('  H24: [["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)]],\n',
  '  // Bağımsız göz dk-devir-2 C-1 / C-2: 519\'un BORÇ bakiyesinin 590\'a yazılan kısmı da yılın kârıdır (S-DKDV-1 = B); aynı fişte 570\'e alınan 97.000 geçen yılındır. 519 B 5.000 tedarikçinin alacaklı açılışından.\n'
  '  H23c: [["2026-12-01", p => p.ok("tedarikçi açılışı", p.api.post(p.w("accounts"), { name: "Eski Tedarikçi", type: "supplier", openingBalance: "5.000", openingKind: "credit", openingDate: "2026-12-01", registeredOn: "2026-12-01" }))], ["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)],\n'
  '    ["2027-06-11", esle("2027-06-11", [{ account: "590", side: "debit", amount: "2.000" }])], ["2027-06-12", esle("2027-06-12", [{ account: "590", side: "debit", amount: "100.000" }, { account: "570", side: "credit", amount: "97.000" }])]],\n'
  '  H24: [["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)]],\n'),
 ('''    fis("t2", "2027-08-11", "reversal", "", -90000, "v2");
    fis("t1", "2027-08-11", "reversal", "", -40000, "v1");
    assert.deepEqual(paylar("2027-12-31"), [[2026, -100000]]);
  });
''','''    fis("t2", "2027-08-11", "reversal", "", -90000, "v2");
    fis("t1", "2027-08-11", "reversal", "", -40000, "v1");
    assert.deepEqual(paylar("2027-12-31"), [[2026, -100000]]);
  });
  it("(H23) fişler tek tek okunur: karşılığı 519 olan tutar yılındır (borç ve alacak; 590 ve 591), 570'e elle geri yazılan kâr geri gelir", async () => {
    const { priorResultsOf } = await import("../server/lib/financial-statements.mjs");
    // satirlar: { hesap: tutar } (borç artı, TL).
    const paylar = (...fisler) => {
      const db = new DatabaseSync(":memory:");
      db.exec("CREATE TABLE ledger_vouchers (id TEXT, date TEXT, type TEXT, source TEXT, reversal_of TEXT); CREATE TABLE ledger_voucher_lines (voucher_id TEXT, account TEXT, sub TEXT, debit_minor INTEGER, credit_minor INTEGER)");
      for (const [n, [type, satirlar, ters = null]] of fisler.entries()) {
        db.prepare("INSERT INTO ledger_vouchers VALUES (?, ?, ?, ?, ?)").run(`f${n}`, type === "opening" ? "2027-01-01" : `2027-06-${10 + n}`, type, type === "opening" ? "devir:x" : "", ters);
        for (const [hesap, tutar] of Object.entries(satirlar)) db.prepare("INSERT INTO ledger_voucher_lines VALUES (?, ?, '', ?, ?)").run(`f${n}`, hesap, Math.max(0, tutar) * 100, Math.max(0, -tutar) * 100);
      }
      return priorResultsOf({ get: (sql, ...a) => db.prepare(sql).get(...a), all: (sql, ...a) => db.prepare(sql).all(...a) }, "2027-12-31").map(row => [row.account, row.year, row.minor / 100]);
    };
    const [kar, zarar] = [["opening", { 590: -100000 }], ["opening", { 591: 30000 }]];
    const esle = (satirlar, ...ek) => ["opening-match", satirlar, ...ek];
    const hepsi = [["590", 2026, -100000]];
    assert.deepEqual(paylar(kar, esle({ 590: 5000, 519: -5000 })), hepsi, "519'un borç bakiyesi");
    assert.deepEqual(paylar(kar, esle({ 590: -5000, 519: 5000 })), hepsi, "519'un alacak bakiyesi");
    assert.deepEqual(paylar(kar, esle({ 590: -2000, 519: 2000 }), esle({ 590: 100000, 519: 3000, 570: -103000 })), [], "iki fiş netleştirilmez");
    assert.deepEqual(paylar(kar, esle({ 590: 100000, 570: -97000, 519: -3000 })), [["590", 2026, -3000]], "aynı fişte iki karşılık");
    assert.deepEqual(paylar(kar, ["manual", { 590: 100000, 570: -100000 }], ["manual", { 590: -100000, 570: 100000 }]), hepsi, "elle geri yazılan");
    assert.deepEqual(paylar(kar, esle({ 590: 5000, 519: -5000 }), ["reversal", { 590: -5000, 519: 5000 }, "f1"]), hepsi, "ters kayıt");
    assert.deepEqual([paylar(zarar, esle({ 591: -5000, 519: 5000 })), paylar(zarar, esle({ 591: -30000, 580: 30000 }))], [[["591", 2026, 30000]], []], "zarar eşi");
  });
  it("(H23) 519'un borç bakiyesi 590'a yazıldı (2.000 ayrı fişte, 3.000 97.000'lik 570 virmanıyla aynı fişte): 570 97.000, 570.2026 3.000, 590 75.000", async () => {
    const p = k.p("H23c");
    assert.deepEqual([acilisFisi(k.g.H23c.dosya(), "2028-01-01"), aktarimlar(arsivDosyasi(k.g.H23c, "2027"))], [{ 570: -97000, "570.2026": -3000, 590: -75000 }, ["Önceki Yıl Sonucu Fişi (2026) 2027-12-31"]]);
    const tablo = await bilanco(p, "2028-01-31");
    assert.deepEqual([tablo.fark, tablo.ozkaynak], [0, 175000]);
    await p.mutabakat("H23c");
  });
'''),
 ('müşavirin aldığı kârı yeniden aktaran: H23b (570','müşavirin aldığı kârı yeniden aktaran: H23b (570')])
print('tamam')
