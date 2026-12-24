p = '/root/destek-ortam/ana-yk/o5-255/test/bagli-fazla-tahsilat-255.test.mjs'
t = open(p, encoding='utf-8').read()
i = t.index("// Kilidin faturaya yazdırmadığı kısım (S-255-7) carinin yazılı tutarlarıyla")
t = t[:i] + '''// Kilidin faturaya yazdırmadığı kısım (S-255-7) carinin yazılı tutarlarıyla (Şüpheliden Çıkar başlığı, Değersiz satırı) bağdaşmıyorsa o caride 2.5.4'ün hesabı kalır. Kesintiyi her durumda şüpheliden düşen kod:
// ilk dosyada üç cari de kırmızı ("başlığı 500,00 TL, yevmiyedeki çıkarılan 300,00 TL"); kesintiyi hiç düşmeyen kod: ikinci dosyada 510 ve kırmızı (2.5.4'teki hata). Tutarlar cari başına farklı (ders 59).
describe(`2.5.5 — ${ESKI} ile yazılmış, kilitle kesilen bağlı tahsilat: tutan dosya tutar, bozulan düzelir`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  // [ad, eski borç, fatura, iade, 14.01 tarihli bağlı tahsilat (faturanın netinden fazla)]
  const CARI = { cikar: ["Kilitten Sonra Çıkarılan", 500, 1000, 400, 800], geri: ["Geriye Tarihli", 450, 1100, 300, 900], degersiz: ["Değersiz Yazılan", 520, 900, 250, 770], acik: ["Açık Kalan", 510, 950, 350, 780] };
  const oku = async (api, C) => {
    const { totals } = await must("cari", api.get(`${W}/accounts/${C}`));
    const { records } = await must("şüpheli kayıtlar", api.get(`${W}/accounts/${C}/doubtful`));
    return [totals.balance, records.map(row => (row.status === "open" ? row.remainingMinor / 100 : 0))];
  };
  const kirmizi = async api => (await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`))).checks.filter(row => row.ok === false).map(row => `${row.code} ${JSON.stringify(row.sample)}`);
  const satir = (tutar, ek = {}) => [{ name: "Mal", qty: tutar / 10, unitPrice: 10, vatRate: 0, ...ek }];
  /** Dosyayı 2.5.4 yazar (Ekim: borç, iadeli fatura, Şüpheliye Al; sonra `ocak`), aynı dosya yeni kodda açılır. */
  const dene = async (anahtarlar, ocak, { once, sorun, sonra }) => {
    const kok = mkdtempSync(path.join(tmpdir(), "bagli-kilit-"));
    let simdi = "2026-10-01";
    const dizin = { dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek"), now: () => new Date(`${simdi}T09:00:00Z`), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
    const c = {};
    const sayilar = api => Promise.all(anahtarlar.map(anahtar => oku(api, c[anahtar].id)));
    const eski = await bootVersion(ESKI, dizin);
    try {
      const api = await eski.login();
      const kayit = (cari, kind, amount, date, ek = {}) => must(`${kind} ${amount}`, api.post(`${W}/accounts/${cari.id}/entries`, { kind, amount: String(amount), date, note: `${kind} ${amount}`, ...(kind === "in" ? { method: "cash" } : {}), similarOk: true, ...ek }));
      for (const anahtar of anahtarlar) {
        c[anahtar] = { id: (await must("cari", api.post(`${W}/accounts`, { name: CARI[anahtar][0], type: "customer", registeredOn: "2026-09-01" }))).id };
        await kayit(c[anahtar], "debt", CARI[anahtar][1], "2026-10-01");
      }
      simdi = "2026-10-05";
      for (const anahtar of anahtarlar) {
        const [, , fatura, iade] = CARI[anahtar];
        const { id } = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c[anahtar].id, issueDate: simdi, lines: satir(fatura), payment: { rest: "open" } }));
        c[anahtar].fatura = id;
        const { lines } = await must("oku", api.get(`${W}/invoices/${id}`));
        await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: c[anahtar].id, originalId: id, issueDate: simdi, lines: satir(iade, { originLineId: lines[0].id }), payment: { rest: "open" } }));
      }
      simdi = "2026-10-06";
      for (const anahtar of anahtarlar) c[anahtar].supheli = (await must("şüpheli", api.post(`${W}/accounts/${c[anahtar].id}/doubtful`, { amount: String(CARI[anahtar][1]), date: simdi, reason: "lawsuit" }))).record.id;
      await ocak({
        gun: tarih => { simdi = tarih; },
        kilit: () => must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true })),
        tahsilat: anahtar => kayit(c[anahtar], "in", CARI[anahtar][4], "2027-01-14", { invoiceId: c[anahtar].fatura }),
        borc: (anahtar, tutar) => kayit(c[anahtar], "debt", tutar, simdi),
        cikar: anahtar => must("Şüpheliden Çıkar", api.post(`${W}/accounts/${c[anahtar].id}/doubtful/${c[anahtar].supheli}/release`, { date: simdi })),
        degersiz: (anahtar, tutar) => must("Değersiz", api.post(`${W}/accounts/${c[anahtar].id}/doubtful/${c[anahtar].supheli}/write-off`, { amount: String(tutar), date: simdi })),
      });
      assert.deepEqual(await sayilar(api), once, "ön koşul: 2.5.4'ün sayıları");
      const bulunan = await kirmizi(api);
      if (sorun) assert.match(bulunan.join(" | "), sorun, "ön koşul: 2.5.4 kırmızı");
      else assert.deepEqual(bulunan, [], "ön koşul: 2.5.4 yeşil");
    } finally {
      await eski.close();
    }
    const side = await boot(dizin);
    try {
      assert.deepEqual(await kirmizi(side.api), [], "Mutabakat Testi");
      assert.deepEqual(await sayilar(side.api), sonra);
      for (const { id } of Object.values(c)) await must("yeni borç", side.api.post(`${W}/accounts/${id}/entries`, { kind: "debt", amount: "10", date: simdi, note: "yeni" }));
      assert.deepEqual(await kirmizi(side.api), [], "yeni kayıttan sonra");
    } finally {
      await side.server.close();
      removeTestDir(kok);
    }
  };

  it("kilitten sonra Şüpheliden Çıkarılan, geriye tarihli tahsilat yazılan ve Değersiz yazılan cari: 2.5.4'te tutuyordu, tutmayı sürdürür", () =>
    dene(["cikar", "geri", "degersiz"], async is => {
      is.gun("2027-01-14");
      await is.tahsilat("cikar");
      is.gun("2027-01-20");
      await is.kilit();
      is.gun("2027-01-21");
      await is.cikar("cikar");
      await is.cikar("geri");
      await is.degersiz("degersiz", 520);
      is.gun("2027-01-22");
      await is.borc("degersiz", 330);
      await is.tahsilat("geri");
      await is.tahsilat("degersiz");
    }, { once: [[300, [0]], [350, [0]], [210, [0]]], sorun: null, sonra: [[300, [0]], [350, [0]], [210, [0]]] }), { timeout: 300_000 });

  it("tahsilattan sonra yalnız kilitlenen cari: 2.5.4'te davalık tutar 510'a geri çıkıyordu, 330 olur", () =>
    dene(["acik"], async is => {
      is.gun("2027-01-14");
      await is.tahsilat("acik");
      is.gun("2027-01-20");
      await is.kilit();
    }, { once: [[330, [510]]], sorun: /^doubtful:balance \\["Açık Kalan: 120 = -180\\.00/, sonra: [[330, [330]]] }), { timeout: 300_000 });
});
'''
open(p, 'w', encoding='utf-8').write(t)
print('yazıldı')
