# Ölçüm satırı iadenin geri ödemesini yalnız karşı tarafın boşta parası kadar sayar (satış 10.000, tahsilat 6.000, tam iade → borcumuz 6.000; 10.000 değil).
K='/root/destek-ortam/ana-yk/aday9-255/'
def yaz(ad, degisim):
    t=open(K+ad,encoding='utf-8').read()
    for a,b in degisim:
        assert t.count(a)==1,(ad,t.count(a),a[:110]); t=t.replace(a,b)
    open(K+ad,'w',encoding='utf-8').write(t)
yaz('server/lib/obligation-queue.mjs',[
 ('''    if (!notes.length) continue;
    for (const money of second.items.filter(item => isMoney(item) && item.side === sideName && item.left > 0).sort(eventOrder)) {
      let rest = money.left;
      for (const note of notes) {
        if (!(rest > 0)) break;
        const take = Math.min(rest, note.cap);
        if (!(take > 0)) continue;
        note.cap -= take;
        rest -= take;
''','''    if (!notes.length) continue;
    // 2.5.5: ölçüm satırı (line.measure — arrive) iadeyi yalnız karşı tarafın boşta kalmış parası kadar geri öder; fazlası iadenin kapattığı borcu yeniden açardı, o borç "açık" değildir.
    let idle = second.items.filter(item => isMoney(item) && item.side === otherSide).reduce((sum, item) => sum + item.left, 0);
    for (const money of second.items.filter(item => isMoney(item) && item.side === sideName && item.left > 0).sort(eventOrder)) {
      let rest = money.left;
      for (const note of notes) {
        if (!(rest > 0)) break;
        const take = Math.min(rest, note.cap, money.line?.measure ? idle : Infinity);
        if (!(take > 0)) continue;
        note.cap -= take;
        idle = Math.max(0, idle - take);
        rest -= take;
''')])
p='test/gider-alinan-para-255.test.mjs'; t=open(K+p,encoding='utf-8').read()
i=t.index('  // Bağımsız ölçü (borç sırası okunmadan)'); j=t.index('});\n\ndescribe("2.5.5 Gider Ödemesi — alınan para devredilmiş dosyada')
rast='''  // Bağımsız ölçü (borç sırası okunmadan): açık borç + alınan para = carinin alacaklı bakiyesi; işaretli ödeme bakiyeyi yalnız açık borç kadar değiştirir. Her cari kendi haftasında (fatura
  // numarası tarih sırası ister), bu yüzden öbür hücrelerden önce.
  it("0 — rastgele kayıtlar (3 tohum; satış, alış, iade, Borç / Alacak Yaz, tahsilat, ödeme): açık borç + alınan para = alacaklı bakiye; baştan ve sonradan işaretlenen ödeme aynı gideri yazar", async () => {
    const turler = ["borc", "alacak", "satis", "satis", "alis", "in", "in", "out", "iade", "iade"];
    const gunNo = Date.parse("2026-01-10T00:00:00Z");
    let hafta = 0;
    for (const tohum of [1, 2, 3]) {
      let x = tohum * 7919;
      const sec = n => (x = (x * 1103515245 + 12345) % 2147483648) % n;
      for (let k = 0; k < 6; k += 1) {
        const adimlar = Array.from({ length: 3 + sec(4) }, () => [turler[sec(10)], 1 + sec(9)]);
        const tutar = 1000 * (1 + sec(20));
        const ad = `${tohum}-${k} ${adimlar.map(([tur, bin]) => `${tur} ${bin}.000`).join(", ")} | ödeme ${tutar}`;
        const okunan = [];
        for (const yol of ["baştan", "sonradan"]) {
          const gun = n => new Date(gunNo + (hafta * 7 + n) * 86_400_000).toISOString().slice(0, 10);
          const id = await go.cari(`A0 ${tohum} ${k} ${yol}`);
          const satislar = [];
          for (const [n, [tur, bin]] of adimlar.entries()) {
            if (tur === "in" || tur === "out") await go.yaz(id, { kind: tur, amount: bin * 1000, date: gun(n) });
            else if (tur === "satis") satislar.push({ kalan: bin, ...(await adetliSatis(id, bin, gun(n))) });
            else if (tur !== "iade") await go[tur](id, bin * 1000, gun(n));
            else {
              const f = satislar.find(row => row.kalan > 0);
              if (!f) continue;
              const adet = Math.min(bin, f.kalan);
              f.kalan -= adet;
              await iadeAl(id, f, adet, gun(n));
            }
          }
          const acikOku = () => must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=${gun(6)}`));
          const [once, acik] = [await go.bakiye(id), await acikOku()];
          esit(acik.open + acik.received, Math.max(0, -once), `${ad}: açık borç + alınan para`);
          const { entryId, expenseWritten } = yol === "baştan" ? await go.gider(id, tutar, gun(6)) : await go.odeme(id, tutar, gun(6));
          const yazilan = yol === "baştan" ? expenseWritten : (await go.duzelt(id, entryId, { expense: true, expenseCode: "rent" })).expenseWritten;
          esit([yazilan.amount, await go.bakiye(id)], [Math.max(0, tutar - acik.open), once + Math.min(tutar, acik.open)], `${ad}: ${yol}`);
          okunan.push([yazilan, await acikOku()]);
          hafta += 1;
        }
        esit(okunan[0], okunan[1], `${ad}: iki yol`);
      }
    }
    await go.mutabakat("A0");
  });
'''
t=t[:i]+t[j:]
a='  it("1 — 50.000 alındı, 20.000 maaş işaretli ödendi'
assert t.count(a)==1
t=t.replace(a,rast+a)
# yardımcılar: adetli satış ve iade
h0=t.index('  /** Faturanın tamamını iade alır. */'); h1=t.index('  // S-PG-3 (G2, G4): açık borç')
t=t[:h0]+t[h1:]
b='''  /** 01.10'da 50.000 alınmış cari ("Ortak"). */
'''
assert t.count(b)==1
t=t.replace(b,'''  const fatura = body => must("fatura", go.api.post("/api/workspace/invoices", { payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...body }));
  /** adet × 1.000 TL satış; iadesi adetle alınır. */
  const adetliSatis = async (accountId, qty, issueDate) => {
    const { id } = await fatura({ kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty, unitPrice: 1000, discountRate: 0, vatRate: 0 }] });
    const kart = await must("fatura", go.api.get(`/api/workspace/invoices/${id}`));
    return { id, line: (kart.invoice || kart).lines[0].id };
  };
  const iadeAl = (accountId, f, qty, issueDate) => fatura({ kind: "sale_return", accountId, originalId: f.id, issueDate, lines: [{ originLineId: f.line, qty }] });
'''+b)
t=t.replace('const f = await go.satis(id, 10000, "2026-10-01");\n        await go.yaz(id, { kind: "in", amount: 10000','const f = await adetliSatis(id, 10, "2026-10-01");\n        await go.yaz(id, { kind: "in", amount: 10000')
t=t.replace('const f = await go.satis(id, 10000, "2026-10-01");\n        await go.yaz(id, { kind: "in", amount: 6000','const f = await adetliSatis(id, 10, "2026-10-01");\n        await go.yaz(id, { kind: "in", amount: 6000')
assert t.count('await tamIade(id, f, "2026-10-05");')==2
t=t.replace('await tamIade(id, f, "2026-10-05");','await iadeAl(id, f, 10, "2026-10-05");')
open(K+p,'w',encoding='utf-8').write(t); print('tamam')
