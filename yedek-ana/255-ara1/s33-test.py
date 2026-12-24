A = '/root/destek-ortam/ana-yk/s33-255/test/'

# 1) devir-gecmis-255: P24 / P25'in 'kilitten sonra' hücreleri S-255-33 = A'ya göre; iki ay kilitliyken devir.
p = A + 'devir-gecmis-255.test.mjs'
t = open(p, encoding='utf-8').read()


def bir(eski, yeni):
    global t
    assert t.count(eski) == 1, (t.count(eski), eski[:120])
    t = t.replace(eski, yeni)


bir('''    ["P24", "önce kilit, sonra tahsilat", [...P24, faturaya("05.01", 0, 800)], {}, 300, 300],
''', '''    ["P24", "önce kilit, sonra 800: 2.5.4'teki gibi alınmaz (S-255-33 = A)", [...P24, faturaya("05.01", 0, 800, FAZLA)], {}, 1100, 1100],
    ["P24", "önce kilit, sonra 600 faturaya + 200 faturasız", [...P24, faturaya("05.01", 0, 600), tahsilat("05.01", 200)], {}, 300, 300],
''')
bir('''    ["P25", "800, devredilir, tahsilat devirden SONRA", [...P25, faturaya("05.01", 1, 800)], { devirli: true }, 300, 300],
''', '''    ["P25", "800, devredilir, tahsilat devirden SONRA: alınmaz (S-255-33 = A)", [...P25, faturaya("05.01", 1, 800, FAZLA)], { devirli: true }, 1100, 500],
''')
bir('''// 3.8 — S-255-7: kilidin kestiği bağlı tahsilat kuyrukta sıradaki borcu kapatır; 120 / 128 ayrımı da aynı kısmı şüpheliden düşer. Beklenen: [bakiye, 128]; 120 = bakiye − 128.
''', '''// 3.8 — S-255-7: kilidin kestiği bağlı tahsilat kuyrukta sıradaki borcu kapatır; 120 / 128 ayrımı da aynı kısmı şüpheliden düşer. Beklenen: [bakiye, 128]; 120 = bakiye − 128.
// S-255-33 = A (kullanıcı 24.12.2026): bu yalnız kilitten ÖNCE yazılmış tahsilattadır; kilitten sonra yazılan, faturanın kalanını aşan tahsilat alınmaz. Alınınca Ocak ayı da kilitlenip yapılan devir duruyordu.
''')
bir('''  // [no, ad, adımlar, { kilit, devirli }, bakiye, 128]
''', '''  const FAZLA = { red: "doubtful-normal-exceeds" };
  // [no, ad, adımlar, { kilit, devirli }, bakiye, 128]
''')
bir('''      assert.deepEqual([x.bakiye / 100, x.supheli / 100, (x.bakiye - x.supheli) / 100], [bakiye, supheli128, bakiye - supheli128], "bakiye, 128, 120");
    });
  }
});
''', '''      assert.deepEqual([x.bakiye / 100, x.supheli / 100, (x.bakiye - x.supheli) / 100], [bakiye, supheli128, bakiye - supheli128], "bakiye, 128, 120");
    });
  }

  it("(P24) 31 Aralık ve 31 Ocak kilitliyken 2026 devri: 800 alınmaz, 600 + 200 ile devir tamamlanır", async () => {
    let sonuc = null;
    await kos({
      devirli: false, kilit: true, raporlu: false, okumalar: ["2027-01-20"], hucreler: { X: { adim: [...P24, faturaya("06.01", 0, 800, FAZLA), faturaya("06.01", 0, 600), tahsilat("06.01", 200)] } },
      sonra: async ({ p, O, side, company, s }) => {
        s.gun("2027-02-05");
        await p.kilit("2027-01-31");
        s.gun("2027-02-10");
        await devret(side.api, company); // durursa nedeniyle hata verir
        const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${O.X.C}`)));
        const { records } = await p.ok("şüpheli", p.api.get(p.w(`accounts/${O.X.C}/doubtful`)));
        const { ok } = await p.ok("Mutabakat Testi", p.api.get(p.w("ledger/integrity")));
        sonuc = [totals.balance, records.reduce((sum, row) => sum + (row.status === "open" ? row.remainingMinor / 100 : 0), 0), ok];
      },
    });
    assert.deepEqual(sonuc, [300, 300, true]);
  });
});
''')
open(p, 'w', encoding='utf-8').write(t)
bas = t[:6000]
print('devret içe aktarılmış mı:', 'devret' in t[:t.index('describe(')], '· tahsilat:', 'tahsilat' in t[:t.index('describe(')])

# 2) bagli-fazla-tahsilat-255: kilitten sonra nakit, çek, düzeltme, silme ve geri yükleme.
p = A + 'bagli-fazla-tahsilat-255.test.mjs'
t = open(p, encoding='utf-8').read().rstrip('\n') + '''

// S-255-33 = A (kullanıcı 24.12.2026; "FATURA NEYSE O YAZILSIN"): Dönem Kilidi yürürlükteyken seçilen faturanın kalanından fazlası ALINMAZ, 2.5.4'ün cümlesi yol gösterir. Kilitten önce yazılmış kayıt
// (S-255-7) dokunulmadan kaydedilir, silinip geri yüklenir, ama BÜYÜTÜLEMEZ. Yanlış kod: kilitten sonra alan (nakitte 200, çekte 200) · eskisini de reddeden (dokunmadan kaydet 409) · artışı alan (900).
describe("2.5.5 — Dönem Kilidi'nden sonra davalık müşteride faturanın kalanından fazla tahsilat alınmaz (S-255-33 = A)", () => {
  let side;
  let api;
  let simdi = "2026-10-01";
  const C = {};
  const satir = (tutar, ek = {}) => [{ name: "Mal", qty: tutar / 10, unitPrice: 10, vatRate: 0, ...ek }];
  const oku = async ad => {
    const { totals } = await must("cari", api.get(`${W}/accounts/${C[ad].id}`));
    const { records } = await must("şüpheli kayıtlar", api.get(`${W}/accounts/${C[ad].id}/doubtful`));
    const { ok } = await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`));
    return [totals.balance, records.reduce((sum, row) => sum + (row.status === "open" ? row.remainingMinor / 100 : 0), 0), ok];
  };
  const tahsilat = (ad, tutar) => api.post(`${W}/accounts/${C[ad].id}/entries`, { kind: "in", amount: String(tutar), method: "cash", date: simdi, note: "ilk", invoiceId: C[ad].fatura, similarOk: true });
  const ret = (yanit, kod, tutar) => {
    assert.deepEqual([yanit.status, yanit.code ?? yanit.data?.code], [409, kod], JSON.stringify(yanit.data).slice(0, 300));
    assert.match(String(yanit.error || yanit.data?.error), new RegExp(`Tutarı ${tutar} TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\\\\.`));
  };
  before(async () => {
    side = await boot({ now: () => new Date(`${simdi}T09:00:00Z`) });
    api = side.api;
    for (const ad of ["nakit", "cek", "once"]) {
      C[ad] = { id: (await must("cari", api.post(`${W}/accounts`, { name: `Kilit ${ad}`, type: "customer", registeredOn: "2026-09-01" }))).id };
      await must("borç", api.post(`${W}/accounts/${C[ad].id}/entries`, { kind: "debt", amount: "500", date: simdi, note: "eski borç" }));
    }
    simdi = "2026-10-05";
    for (const cari of Object.values(C)) {
      cari.fatura = (await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: cari.id, issueDate: simdi, lines: satir(1000), payment: { rest: "open" } }))).id;
      const { lines } = await must("oku", api.get(`${W}/invoices/${cari.fatura}`));
      await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: cari.id, originalId: cari.fatura, issueDate: simdi, lines: satir(400, { originLineId: lines[0].id }), payment: { rest: "open" } }));
    }
    simdi = "2026-10-06";
    for (const cari of Object.values(C)) await must("şüpheli", api.post(`${W}/accounts/${cari.id}/doubtful`, { amount: "500", date: simdi, reason: "lawsuit" }));
    simdi = "2027-01-14";
    C.once.kayit = (await must("kilitten önce 800", tahsilat("once", 800))).entry?.id;
    C.once.kayit ||= (await must("cari", api.get(`${W}/accounts/${C.once.id}`))).entries.find(row => row.kind === "in").id;
    simdi = "2027-01-20";
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  }, { timeout: 120_000 });
  after(() => side.server.close());

  it("nakit 800: alınmaz, 600 önerilir; 600 faturaya + 200 faturasız alınır", async () => {
    ret(await tahsilat("nakit", 800), "doubtful-normal-exceeds", "600,00");
    assert.deepEqual(await oku("nakit"), [1100, 500, true], "hiçbir şey yazılmadı");
    await must("600 faturaya", tahsilat("nakit", 600));
    await must("200 faturasız", api.post(`${W}/accounts/${C.nakit.id}/entries`, { kind: "in", amount: "200", method: "cash", date: simdi, similarOk: true }));
    assert.deepEqual(await oku("nakit"), [300, 300, true]);
  });

  it("çek 800: alınmaz, 600 önerilir", async () => {
    ret(await api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "800", issueDate: simdi, dueDate: "2027-03-20", accountId: C.cek.id, serialNo: "KLT-1", invoiceId: C.cek.fatura }), "ledger-integrity", "600,00");
    assert.deepEqual(await oku("cek"), [1100, 500, true], "hiçbir şey yazılmadı");
  });

  it("kilitten önce yazılmış 800: dokunmadan kaydedilir, silinip geri yüklenir; büyütülemez", async () => {
    const adres = `${W}/accounts/${C.once.id}/entries/${C.once.kayit}`;
    const govde = (tutar, note) => ({ kind: "in", amount: String(tutar), method: "cash", date: "2027-01-14", note, invoiceId: C.once.fatura, similarOk: true });
    assert.deepEqual(await oku("once"), [300, 300, true], "kilitlenince bozulmadı");
    await must("dokunmadan kaydet", api.put(adres, govde(800, "ilk")));
    await must("yalnız açıklama", api.put(adres, govde(800, "açıklama")));
    assert.deepEqual(await oku("once"), [300, 300, true]);
    ret(await api.put(adres, govde(900, "açıklama")), "doubtful-normal-exceeds", "800,00");
    assert.deepEqual(await oku("once"), [300, 300, true], "artış yazılmadı");
    await must("sil", api.del(adres));
    assert.deepEqual(await oku("once"), [1100, 500, true]);
    const { items } = await must("Silinenler", api.get("/api/admin/trash"));
    await must("geri yükle", api.post("/api/admin/trash/restore", { id: items.find(row => row.kind === "account-entry" || /tahsilat/i.test(JSON.stringify(row))).id }));
    assert.deepEqual(await oku("once"), [300, 300, true], "geri yüklenince aynı");
  });
});
'''
open(p, 'w', encoding='utf-8').write(t)
print('yazıldı')
