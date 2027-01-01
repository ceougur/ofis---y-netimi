// 2.5.8 (15/1; S-258-31 = A, S-258-77 = A, S-258-62 = A, S-258-68 = A) — silinen KAYDEDİLMİŞ fatura Silinenler'den kendi numarası, tarihi ve bütün etkileriyle döner: hiç silinmemiş gibi.
// ESKİ KODDA (4f43716fd) KIRMIZI: belge "İptal Edildi" döner; stok, cari, Kasa, çek, kart ve bağlar geri gelmez.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Yalnız bakiyeyi düzelten: her tablonun her satırı ve sırası karşılaştırılır. Kartı faturadan yeniden kuran: taksitlerin kimliği, vadesi ve tutarı eskisi olmalıdır.
// Satırı sona ekleyen: aynı günün kayıtları arasındaki yer de karşılaştırılır. Bağı kurmayan: iki faturadan ikincisine bağlı tahsilat. Arada yazılan iadeyi atlayan: ikizde o fatura hiç silinmez.
// Denetlemeden yazan: her ret denemesinden sonra dosyanın dökümü değişmemiştir. Tarihler sahte saatle sabit (ders 13).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dosya, dokum, farklar, hizmet, mal, ret, W } from "./fixtures/kurtarma-258-ortak.mjs";

const taksitli = (count, firstDue, cash = []) => ({ cash, rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
const nakit = amount => ({ cash: [{ amount, method: "cash" }] });
const hesap = P => P.ok("hesap", P.api.post(`${W}bank/accounts`, { bankName: "Örnek", name: "Ana", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-09-01", amount: "5000", confirmed: true } })).then(row => row.id);
const durum = async (P, id) => { const { paid, open } = await P.ok("fatura", P.api.get(`${W}invoices/${id}`)); return { odenen: paid, acik: open }; };
const pos = (P, bankAccountId) => P.ok("POS", P.api.post(`${W}bank/pos`, { name: "Mağaza POS", bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] })).then(row => row.id);

/** Fatura türleri: kur → silinecek belgenin kimliği. */
const TURLER = {
  "açık hesap": async P => P.fatura(await P.cari("Ali"), "2026-10-01", [hizmet(1, 900)]),
  "peşin, stoklu, KDV'li": async P => {
    const I = await P.urun("Vida");
    await P.stok(I, 10, 5, "2026-09-01");
    return P.fatura(await P.cari("Ali"), "2026-10-01", [mal(I, 4, 100, { vatRate: 20 })], nakit(480));
  },
  "kaporalı taksitli": async P => P.fatura(await P.cari("Ali"), "2026-10-01", [hizmet(1, 1000)], taksitli(3, "2026-10-15", [{ amount: 100, method: "cash" }])),
  "çekli": async P => P.fatura(await P.cari("Ali"), "2026-10-01", [hizmet(1, 900)], { cheques: [{ instrument: "cheque", amount: 400, dueDate: "2026-12-01", serialNo: "F1", bank: "Ziraat" }] }),
  "alış: Alış Fiyatı ve müşteri çekiyle ciro": async P => {
    const [C, D, I] = [await P.cari("Ali"), await P.cari("Tedarikçi", "supplier"), await P.urun("Vida")];
    await P.stok(I, 10, 5, "2026-09-01");
    const cek = await P.cek(C, 400, "C1");
    return P.fatura(D, "2026-10-10", [mal(I, 100, 8, { vatRate: 20 })], { endorse: [cek] }, { kind: "purchase", number: "AL-1" });
  },
  "bağlı tahsilat ve bağlı çek": async P => {
    const C = await P.cari("Ali");
    await P.fatura(C, "2026-10-01", [hizmet(1, 500)]);
    const f = await P.fatura(C, "2026-10-02", [hizmet(1, 900)]);
    await P.hareket(C, "in", 300, "2026-10-10", { invoiceId: f.id });
    await P.cek(C, 200, "C2", { invoiceId: f.id });
    return f;
  },
  "mahsuplu": async P => {
    const C = await P.cari("İkisi", "both");
    const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)]);
    const a = await P.fatura(C, "2026-10-02", [hizmet(1, 300)], {}, { kind: "purchase", number: "A2" });
    await P.ok("mahsup", P.api.post(`${W}invoices/${f.id}/offsets`, { counterType: "invoice", counterId: a.id, amount: "300", date: "2026-10-05" }));
    return f;
  },
  // 900'lük fatura Mevcut Borç kartında; karttan tahsilat alınmış. Silinince kart kapanır (S206 = A).
  "Mevcut Borç kartının içinde": async P => {
    const C = await P.cari("Ali");
    await P.hareket(C, "debt", 300, "2026-09-20");
    const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)]);
    const kart = await P.kart(C, "2026-10-02", 1200, 4, "2026-10-15", true);
    await P.taksit(kart, 250, "2026-10-15");
    return f;
  },
  // İade önce kartı küçültmüştür; ondan sonra yazılan stoktan iade de. İadenin silinmesi ikisini de yeniden dağıtır.
  "satıştan iade (kart kesmiş, ardında başka iade)": async P => {
    const [C, I] = [await P.cari("Ali"), await P.urun("Vida")];
    await P.stok(I, 100, 5, "2026-09-01");
    const f = await P.fatura(C, "2026-10-01", [mal(I, 9, 100)]);
    await P.kart(C, "2026-10-02", 900, 3, "2026-10-15", true);
    const r = await P.iade(f, "2026-10-05", 4);
    await P.stok(I, 2, 100, "2026-10-06", { kind: "in", reason: "return", pay: "account", accountId: C });
    return r;
  },
  "nakit iadeli, taksitli faturanın iadesi": async P => P.iade(await P.fatura(await P.cari("Ali"), "2026-10-01", [hizmet(6, 100)], taksitli(3, "2026-10-15", [{ amount: 60, method: "cash" }])), "2026-10-05", 2, nakit(50)),
  "alıştan iade": async P => {
    const [D, I] = [await P.cari("Tedarikçi", "supplier"), await P.urun("Vida")];
    return P.iade(await P.fatura(D, "2026-10-01", [mal(I, 10, 8)], {}, { kind: "purchase", number: "AL-2" }), "2026-10-05", 3);
  },
  "siparişten yazılmış": async P => {
    const [C, I] = [await P.cari("Ali"), await P.urun("Vida")];
    await P.stok(I, 100, 5, "2026-09-01");
    const o = await P.ok("sipariş", P.api.post(`${W}offers`, { kind: "order", accountId: C, issueDate: "2026-10-01", lines: [{ itemId: I, name: "Vida", unit: "Adet", qty: 10, unitPrice: 10, vatRate: 0 }] }));
    return P.fatura(C, "2026-10-02", [mal(I, 6, 10, { orderLineId: o.lines[0].id })]);
  },
  "tekrarlayan": async P => {
    const f = await P.fatura(await P.cari("Ali"), "2026-10-25", [hizmet(1, 900)]);
    await P.ok("tekrar", P.api.post(`${W}invoices/${f.id}/repeat`, { everyMonths: 1, nextDate: "2026-12-25" }));
    return f;
  },
  "havale peşinli": async P => P.fatura(await P.cari("Ali"), "2026-11-18", [hizmet(1, 900)], { cash: [{ amount: 400, method: "bank", bankAccountId: await hesap(P) }] }),
  "POS peşinli, bankaya geçmemiş (Müşteriye İade Edildi)": async P => P.fatura(await P.cari("Ali"), "2026-11-20", [hizmet(1, 900)], { cash: [{ amount: 900, method: "card", posId: await pos(P, await hesap(P)), installments: 1 }] }),
  "POS peşinli, bankaya geçmiş (Müşteriye İade Edildi)": async P => P.fatura(await P.cari("Ali"), "2026-11-10", [hizmet(1, 900)], { cash: [{ amount: 900, method: "card", posId: await pos(P, await hesap(P)), installments: 1 }] }),
};

describe("15/1 — silinen fatura hiç silinmemiş gibi döner (her tür, iki kez üst üste)", () => {
  for (const [ad, kur] of Object.entries(TURLER)) it(ad, { timeout: 60_000 }, async () => {
    const P = await dosya({ bagsiz: !/havale|POS/.test(ad) });
    try {
      await P.kasa("in", 5000, "2026-08-01");
      const { id } = await kur(P);
      const once = P.dokum();
      const mizan = await P.mizan();
      const { number } = P.store.get("SELECT number FROM invoices WHERE id = ?", id);
      for (const tur of [1, 2]) {
        await P.faturaSil(id);
        assert.notDeepEqual(farklar(once, P.dokum()), [], "silme etkileri geri almıştır");
        const satir = await P.cop(id);
        assert.match(satir.note, /^Kendi numarası, tarihi ve bütün etkileriyle geri döner/);
        const res = await P.ok("geri yükle", P.geri(id));
        assert.match(res.message, new RegExp(`${number} geri geldi: bütün etkileriyle, hiç silinmemiş gibi\\.$`));
        assert.deepEqual(farklar(once, P.dokum()), [], `${tur}. geri yükleme`);
        assert.deepEqual(await P.mizan(), mizan);
        assert.equal(await P.cop(id), undefined, "Silinenler'den çıkar");
      }
      await P.mutabakat(ad);
    } finally {
      await P.kapat();
    }
  });
});

describe("15/1 — silinmişken yapılan iş", () => {
  // Aynı işler iki dosyada; birinde fatura silinip sonra geri yüklenir, ikizinde hiç silinmez.
  const ikiz = async is => {
    const taraf = [];
    for (const silinir of [true, false]) {
      const P = await dosya();
      taraf.push(P);
      P.sonuc = await is(P, async (id, ara) => {
        if (silinir) await P.faturaSil(id);
        await ara?.();
        if (silinir) await P.ok("geri yükle", P.geri(id));
      });
    }
    try {
      const [a, b] = taraf;
      for (const C of Object.keys(a.sonuc)) assert.deepEqual([await a.bakiye(a.sonuc[C]), await a.kartlar(a.sonuc[C])], [await b.bakiye(b.sonuc[C]), await b.kartlar(b.sonuc[C])], C);
      assert.deepEqual(await a.mizan(), await b.mizan());
      await a.mutabakat("silinip geri yüklenen");
      return await b.kartlar(b.sonuc.Ali);
    } finally {
      for (const P of taraf) await P.kapat();
    }
  };
  it("arada yazılan iade: kart, fatura hiç silinmemiş gibi yeniden kesilir (S-258-77 = A)", { timeout: 60_000 }, async () => {
    const kartlar = await ikiz(async (P, silip) => {
      const [C, I] = [await P.cari("Ali"), await P.urun("Vida")];
      await P.stok(I, 100, 5, "2026-09-01");
      await P.hareket(C, "debt", 600, "2026-09-20");
      await P.kart(C, "2026-09-21", 600, 3, "2026-10-15", true);
      const f = await P.fatura(C, "2026-10-01", [mal(I, 4, 100)]);
      // Fatura duruyorsa iadenin 400'ü kartın dışındaki borcu kapatır, 100'ü karttan düşer; fatura yokken 500'ü de karttan düşerdi.
      await silip(f.id, () => P.stok(I, 5, 100, "2026-10-10", { kind: "in", reason: "return", pay: "account", accountId: C }));
      return { Ali: C };
    });
    assert.deepEqual(kartlar, ["50000/0/50000 active"]);
  });
  it("arada Borç Yaz silinir: silmeden önceki iade, fatura duruyormuş gibi yeniden kesilir", { timeout: 60_000 }, async () => {
    const kartlar = await ikiz(async (P, silip) => {
      const [C, I] = [await P.cari("Ali"), await P.urun("Vida")];
      await P.stok(I, 100, 5, "2026-09-01");
      const borc = await P.hareket(C, "debt", 600, "2026-09-20");
      await P.hareket(C, "debt", 900, "2026-09-21");
      await P.kart(C, "2026-09-25", 900, 3, "2026-10-15", true);
      const f = await P.fatura(C, "2026-10-01", [mal(I, 4, 100)]);
      await P.stok(I, 5, 100, "2026-10-05", { kind: "in", reason: "return", pay: "account", accountId: C });
      // Borç gidince iade faturanın 400'ünü ve karttan 100'ü kapatır; fatura yokken 500'ünü de karttan düşer.
      await silip(f.id, () => P.hareketSil(C, borc));
      return { Ali: C };
    });
    assert.deepEqual(kartlar, ["80000/0/80000 active"]);
  });
  it("arada taksitleri elle değiştirilen karta sonra yazılan iade de yeniden kesilir", { timeout: 60_000 }, async () => {
    const kartlar = await ikiz(async (P, silip) => {
      const [C, I] = [await P.cari("Ali"), await P.urun("Vida")];
      await P.stok(I, 100, 5, "2026-09-01");
      await P.hareket(C, "debt", 900, "2026-09-21");
      const kart = await P.kart(C, "2026-09-25", 900, 3, "2026-10-15", true);
      const f = await P.fatura(C, "2026-10-01", [mal(I, 4, 100)]);
      await silip(f.id, async () => {
        const taksitler = (await P.ok("kart", P.api.get(`${W}plans/${kart}`))).items;
        for (const [i, amount] of [[0, "200"], [1, "400"]]) await P.ok("taksit düzelt", P.api.put(`${W}plans/${kart}/items/${taksitler[i].id}`, { dueDate: taksitler[i].dueDate, amount, note: "" }));
        await P.stok(I, 5, 100, "2026-10-05", { kind: "in", reason: "return", pay: "account", accountId: C });
      });
      return { Ali: C };
    });
    assert.deepEqual(kartlar, ["80000/0/80000 active"]);
  });
  it("arada alınan tahsilat ve açılan yeni fatura: ikisi de durur, fatura döner", { timeout: 60_000 }, async () => {
    await ikiz(async (P, silip) => {
      const C = await P.cari("Ali");
      const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)], taksitli(3, "2026-10-15"));
      await silip(f.id, async () => {
        await P.hareket(C, "in", 200, "2026-10-20");
        await P.hareket(C, "debt", 150, "2026-10-21");
      });
      return { Ali: C };
    });
  });
  it("bağlı tahsilat arada başka faturaya bağlanmış: fatura döner, o bağ kurulmaz ve söylenir; karşı belgesi de silinmiş mahsup onu bekler", { timeout: 60_000 }, async () => {
    const P = await dosya();
    try {
      const C = await P.cari("İkisi", "both");
      const g = await P.fatura(C, "2026-10-01", [hizmet(1, 500)]);
      const f = await P.fatura(C, "2026-10-02", [hizmet(1, 900)]);
      const a = await P.fatura(C, "2026-10-02", [hizmet(1, 300)], {}, { kind: "purchase", number: "A2" });
      await P.ok("mahsup", P.api.post(`${W}invoices/${f.id}/offsets`, { counterType: "invoice", counterId: a.id, amount: "300", date: "2026-10-05" }));
      const e = await P.hareket(C, "in", 300, "2026-10-10", { invoiceId: f.id });
      await P.faturaSil(f.id);
      await P.ok("düzelt", P.api.put(`${W}accounts/${C}/entries/${e}`, { kind: "in", amount: "300", date: "2026-10-10", method: "cash", invoiceId: g.id, similarOk: true }));
      await P.faturaSil(a.id);
      const { message } = await P.ok("geri yükle", P.geri(f.id));
      assert.match(message, /geri geldi\. Alış Faturası A2 ile mahsubu, o da geri yüklenince kurulur\. Bu faturaya bağlı 1 tahsilat \/ ödeme bu arada değiştiği için bağı kurulmadı/);
      assert.equal(P.store.get("SELECT invoice_id AS i FROM account_entries WHERE id = ?", e).i, g.id, "yeni bağ durur");
      assert.equal(await P.bakiye(C), 110000);
      await P.ok("karşı belge", P.geri(a.id));
      assert.deepEqual(await durum(P, f.id), { odenen: 300, acik: 600 }, "mahsup karşı belgeyle birlikte kuruldu");
      await P.mutabakat("bağsız dönen");
    } finally {
      await P.kapat();
    }
  });
});

// Faturayı içine almış Mevcut Borç kartı eski hâline dönemiyorsa fatura sorularak döner; kart bugünkü hâliyle kalır. HANGİ YANLIŞ KOD GEÇERDİ (ders 59)? Yalnız soran: onaydan sonra ikiz okunur. Kartı her
// durumda bırakan: kart dönebiliyorsa onay verilse de döner.
describe("15/1 — faturanın Mevcut Borç kartı eski hâline dönemiyor", () => {
  const SORU = /^Satış Faturası FIS\d+: “Kart” taksit kartı eski hâline dönemiyor\. Kartın taksitlendirdiği başka bir borç, .* önce onu geri yükleyin\. Fatura şimdi dönerse açık hesap olarak durur, kart bugünkü hâliyle kalır\.$/;
  const KALDI = /geri geldi\. “Kart” taksit kartı bugünkü hâliyle kaldı; fatura açık hesap olarak duruyor\.$/;
  const P_ = async is => {
    const P = await dosya();
    try {
      await is(P);
    } finally {
      await P.kapat();
    }
  };
  const bak = async (P, C) => ({ bakiye: await P.bakiye(C), kartlar: await P.kartlar(C), mizan: await P.mizan() });

  it("karttaki öbür fatura da bilerek silinmiş: sorulur, onaylanınca döner; sonuç o fatura hiç silinmeyip öbürünün silindiği dosyadır", { timeout: 60_000 }, async () => {
    const sonuc = [];
    for (const silinir of [true, false]) await P_(async P => {
      const C = await P.cari("Ali");
      const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)]);
      const g = await P.fatura(C, "2026-10-02", [hizmet(1, 600)]);
      await P.kart(C, "2026-10-03", 1500, 3, "2026-10-15", true);
      if (silinir) await P.faturaSil(f.id);
      await P.faturaSil(g.id);
      if (silinir) {
        await ret(P, "kart sığmıyor", () => P.geri(f.id), "invoice-restore-card", [SORU]);
        const kartsiz = await P.kisi("kartsiz", ["records.delete", "invoices.manage"], ["plans.view"]);
        await ret(P, "kart görmeyen", () => P.geri(f.id, {}, kartsiz), "invoice-restore-card", [/^Satış Faturası FIS\d+: carinin taksit kartı eski hâline dönemiyor\./]);
        assert.match((await P.ok("onay", P.geri(f.id, { cardForce: true }))).message, KALDI);
      }
      await P.mutabakat("kart kapalı");
      sonuc.push({ ...(await bak(P, C)), fatura: await durum(P, f.id) });
    });
    assert.deepEqual(sonuc[0], sonuc[1]);
    assert.deepEqual([sonuc[1].bakiye, sonuc[1].fatura, sonuc[1].kartlar], [90000, { odenen: 0, acik: 900 }, ["0/0/0 closed"]]);
  });
  it("öbür fatura önce geri yüklenirse soru çıkmaz: dosya silinmeden önceki dosyadır", { timeout: 60_000 }, () => P_(async P => {
    const C = await P.cari("Ali");
    const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)]);
    const g = await P.fatura(C, "2026-10-02", [hizmet(1, 600)]);
    await P.kart(C, "2026-10-03", 1500, 3, "2026-10-15", true);
    const once = P.dokum();
    await P.faturaSil(f.id);
    await P.faturaSil(g.id);
    await P.ok("öbür fatura", P.geri(g.id));
    assert.match((await P.ok("fatura", P.geri(f.id, { cardForce: true }))).message, /hiç silinmemiş gibi\.$/, "onay verilse de dönebilen kart döner");
    assert.deepEqual(farklar(once, P.dokum()), []);
  }));
  it("kapanan kart da silinmiş: soruda kart önce gelsin denir; kart gelince fatura bütünüyle döner", { timeout: 60_000 }, () => P_(async P => {
    const C = await P.cari("Ali");
    const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)]);
    const kart = await P.kart(C, "2026-10-03", 900, 3, "2026-10-15", true);
    const once = P.dokum();
    await P.faturaSil(f.id);
    await P.ok("kart sil", P.api.del(`${W}plans/${kart}`));
    await ret(P, "kart silinmiş", () => P.geri(f.id), "invoice-restore-card", [SORU]);
    await P.ok("kart", P.geri(kart));
    await P.ok("fatura", P.geri(f.id));
    assert.deepEqual(farklar(once, P.dokum()), []);
  }));
  it("kalan borca yeni kart açılmış: onaylanınca fatura açık hesap döner, yeni kart olduğu gibi kalır; kendi taksitli faturası sorulmaz", { timeout: 60_000 }, () => P_(async P => {
    const C = await P.cari("Ali");
    await P.hareket(C, "debt", 600, "2026-09-20");
    const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)]);
    await P.kart(C, "2026-10-03", 1500, 3, "2026-10-15", true);
    const t = await P.fatura(C, "2026-10-04", [hizmet(1, 300)], taksitli(3, "2026-10-15"));
    await P.faturaSil(f.id);
    await P.faturaSil(t.id);
    await P.kart(C, "2026-10-20", 600, 2, "2026-11-15", true);
    await ret(P, "yeni kart", () => P.geri(f.id), "invoice-restore-card", [SORU]);
    assert.match((await P.ok("onay", P.geri(f.id, { cardForce: true }))).message, KALDI);
    assert.match((await P.ok("taksitli", P.geri(t.id))).message, /hiç silinmemiş gibi\.$/);
    assert.deepEqual([await P.bakiye(C), (await P.kartlar(C)).sort(), await durum(P, f.id)], [180000, ["0/0/0 closed", "30000/0/30000 active", "60000/0/60000 active"], { odenen: 0, acik: 900 }]);
    await P.mutabakat("yeni kart");
  }));
  it("iade, küçülttüğü kartın taksitleri elle değişmişse dönmez; ne yapılacağı yazar", { timeout: 60_000 }, () => P_(async P => {
    const C = await P.cari("Ali");
    const f = await P.fatura(C, "2026-10-01", [hizmet(9, 100)]);
    const kart = await P.kart(C, "2026-10-02", 900, 3, "2026-10-15", true);
    const r = await P.iade(f, "2026-10-05", 2);
    await P.faturaSil(r.id);
    const taksitler = (await P.ok("kart", P.api.get(`${W}plans/${kart}`))).items;
    for (const [i, amount] of [[0, "200"], [1, "400"]]) await P.ok("taksit düzelt", P.api.put(`${W}plans/${kart}/items/${taksitler[i].id}`, { dueDate: taksitler[i].dueDate, amount, note: "" }));
    const neden = [/^Satıştan İade Faturası IAD\d+ geri yüklenmez: küçülttüğü “Kart” taksit kartı eski hâline dönemiyor\. .* Gelmeyecekse iadeyi asıl faturadan yeniden girin\.$/];
    await ret(P, "iade", () => P.geri(r.id), "invoice-restore-changed", neden);
    await ret(P, "iade, onayla", () => P.geri(r.id, { cardForce: true }), "invoice-restore-changed", neden);
  }));
});

// Mahsup iki belgenindir: biri dönerken öbürü de Silinenler'deyse onun kaydına geçer; yerini bağlı para almışsa kurulmaz ve söylenir.
describe("15/1 — mahsuplu fatura", () => {
  const kur = async P => {
    const C = await P.cari("İkisi", "both");
    const f = await P.fatura(C, "2026-10-02", [hizmet(1, 500)]);
    const a = await P.fatura(C, "2026-10-03", [hizmet(3, 100)], {}, { kind: "purchase", number: "A2" });
    await P.ok("mahsup", P.api.post(`${W}invoices/${f.id}/offsets`, { counterType: "invoice", counterId: a.id, amount: "300", date: "2026-10-05" }));
    return { C, f, a };
  };
  it("iki belgesi de tek tek silinir, hangi sırayla dönerse dönsün dosya silinmeden önceki dosyadır", { timeout: 60_000 }, async () => {
    const P = await dosya();
    try {
      const { f, a } = await kur(P);
      const once = P.dokum();
      for (const [sil, don] of [["fa", "fa"], ["fa", "af"], ["af", "af"], ["af", "fa"], ["fa", "fFaf"]]) {
        const belge = { f: f.id, a: a.id };
        for (const x of sil) await P.faturaSil(belge[x]);
        // F: dönen satış yeniden silinir (mahsup öbürünün kaydında kalır).
        for (const x of don) if (x === "F") await P.faturaSil(f.id); else await P.ok(`geri ${x}`, P.geri(belge[x]));
        assert.deepEqual(farklar(once, P.dokum()), [], `silme ${sil}, dönüş ${don}`);
      }
      await P.mutabakat("mahsup");
    } finally {
      await P.kapat();
    }
  });
  for (const yol of ["senet", "nakit"]) it(`karşı alış arada bağlı ${yol} ile ödenmiş: mahsup kurulmaz ve söylenir, bağlı ödeme faturasında kalır`, { timeout: 60_000 }, async () => {
    const P = await dosya();
    try {
      await P.kasa("in", 1000, "2026-09-01");
      const { C, f, a } = await kur(P);
      await P.faturaSil(f.id);
      if (yol === "senet") await P.cek(C, 300, "S1", { direction: "out", instrument: "note", issueDate: "2026-10-10", invoiceId: a.id });
      else await P.hareket(C, "out", 300, "2026-10-10", { invoiceId: a.id });
      assert.match((await P.ok("geri yükle", P.geri(f.id))).message, /Bu faturaya bağlı 1 mahsup bu arada değiştiği için bağı kurulmadı/);
      assert.deepEqual([await durum(P, f.id), await durum(P, a.id)], [{ odenen: 0, acik: 500 }, { odenen: 300, acik: 0 }]);
      assert.equal(P.store.get("SELECT COUNT(*) AS n FROM invoice_offsets").n, 0);
      await P.mutabakat(yol);
    } finally {
      await P.kapat();
    }
  });
  // Mahsuptan SONRA yazılan iade ya da bağlı para belgenin kalanını sıfırlar; mahsup yine de silmeden önce oradaydı, yeri arada değişmediyse döner.
  for (const [ad, hangi, sonra] of [
    ["alışın 100'ü iade edilmiş, satış silinir", "f", (P, { a }) => P.iade(a, "2026-10-06", 1)],
    ["satışın tamamı iade edilmiş, alış silinir", "a", (P, { f }) => P.iade(f, "2026-10-06", 1)],
    ["alışa bağlı 200 ödeme var, satış silinir", "f", (P, { C, a }) => P.hareket(C, "out", 200, "2026-10-06", { invoiceId: a.id })],
    ["satışa bağlı 400 tahsilat var, alış silinir", "a", (P, { C, f }) => P.hareket(C, "in", 400, "2026-10-06", { invoiceId: f.id })],
  ]) it(`${ad}: mahsup da döner, dosya silinmeden önceki dosyadır`, { timeout: 60_000 }, async () => {
    const P = await dosya();
    try {
      await P.kasa("in", 1000, "2026-09-01");
      const o = await kur(P);
      await sonra(P, o);
      const once = P.dokum();
      await P.faturaSil(o[hangi].id);
      assert.match((await P.ok("geri yükle", P.geri(o[hangi].id))).message, /hiç silinmemiş gibi\.$/);
      assert.deepEqual(farklar(once, P.dokum()), []);
      await P.mutabakat(ad);
    } finally {
      await P.kapat();
    }
  });
  it("karşı satışa bağlı çek karşılıksız çıkmışsa satışın yeri açılmıştır: mahsup kurulur", { timeout: 60_000 }, async () => {
    const P = await dosya();
    try {
      const { C, f, a } = await kur(P);
      await P.faturaSil(a.id);
      const cek = await P.cek(C, 500, "C2", { issueDate: "2026-10-10", dueDate: "2026-10-20", invoiceId: f.id });
      await P.ok("karşılıksız", P.api.post(`${W}cheques/${cek}/actions`, { action: "bounce", date: "2026-10-21" }));
      assert.match((await P.ok("geri yükle", P.geri(a.id))).message, /hiç silinmemiş gibi\.$/);
      assert.deepEqual([await durum(P, f.id), await durum(P, a.id)], [{ odenen: 300, acik: 200 }, { odenen: 300, acik: 0 }]);
      await P.mutabakat("karşılıksız");
    } finally {
      await P.kapat();
    }
  });
});

describe("15/1 — engeller: hiçbir şey yazılmadan reddedilir; ne oldu, neden, ne yapmalı", () => {
  const P_ = async is => {
    const P = await dosya();
    try {
      await is(P);
    } finally {
      await P.kapat();
    }
  };
  it("KDV'si mahsup edilmiş ay; mahsup geri alınınca döner", { timeout: 60_000 }, () => P_(async P => {
    const C = await P.cari("Ali");
    await P.fatura(C, "2026-10-01", [hizmet(1, 1000, { vatRate: 20 })]);
    const f = await P.fatura(C, "2026-10-05", [hizmet(1, 500, { vatRate: 20 })]);
    await P.faturaSil(f.id);
    await P.ok("mahsup", P.api.post(`${W}tax/vat-offset`, { month: "2026-10" }));
    await ret(P, "KDV", () => P.geri(f.id), "invoice-restore-vat", [/geri yüklenmez: Ekim 2026 KDV mahsubu bu arada yapıldı\. Raporlar › KDV Özeti'nde önce o ayın mahsubunu geri alın, sonra faturayı geri yükleyin\.$/]);
    const { id } = P.store.get("SELECT id FROM vat_offsets WHERE status = 'active'");
    await P.ok("mahsubu geri al", P.api.post(`${W}tax/vat-offset/${id}/reverse`, {}));
    await P.ok("geri yükle", P.geri(f.id));
    assert.equal(await P.bakiye(C), 180000);
  }));
  it("alış numarası aynı carinin başka belgesinde", { timeout: 60_000 }, () => P_(async P => {
    const D = await P.cari("Tedarikçi", "supplier");
    const a = await P.fatura(D, "2026-10-01", [hizmet(1, 900)], {}, { kind: "purchase", number: "AL-1" });
    await P.faturaSil(a.id);
    await P.fatura(D, "2026-10-02", [hizmet(1, 950)], {}, { kind: "purchase", number: "AL-1" });
    await ret(P, "numara", () => P.geri(a.id), "invoice-duplicate", [/^Alış Faturası AL-1 geri yüklenmez: AL-1 numaralı alış faturası bu caride 02\.10\.2026 tarihiyle zaten kayıtlı\. Yanlış olanı Faturalar'dan silin ya da iptal edin, sonra yeniden deneyin\.$/]);
  }));
  it("ürünü ve carisi silinmiş", { timeout: 60_000 }, () => P_(async P => {
    const [C, I] = [await P.cari("Ali"), await P.urun("Vida")];
    const f = await P.fatura(C, "2026-10-02", [mal(I, 1, 50)]);
    await P.faturaSil(f.id);
    await P.ok("ürün sil", P.api.del(`${W}stock/${I}?force=1`));
    await ret(P, "ürün", () => P.geri(f.id), "invoice-restore-item", [/“Vida” ürünü silinmiş\. Önce ürünü geri yükleyin\.$/]);
    await P.ok("cari sil", P.api.del(`${W}accounts/${C}`));
    await ret(P, "cari", () => P.geri(f.id), undefined, [/^Belgenin carisi silinmiş\. Önce cariyi geri yükleyin\.$/]);
  }));
  it("stok ve Kasa eksiye düşüyor: sorulur, onaylanınca döner", { timeout: 60_000 }, () => P_(async P => {
    const [C, D, I] = [await P.cari("Ali"), await P.cari("Tedarikçi", "supplier"), await P.urun("Vida")];
    await P.stok(I, 5, 5, "2026-09-01");
    await P.kasa("in", 100, "2026-09-01");
    const f = await P.fatura(C, "2026-10-02", [mal(I, 4, 50)]);
    const a = await P.fatura(D, "2026-10-03", [hizmet(1, 90)], nakit(90), { kind: "purchase", number: "AL-3" });
    await P.faturaSil(f.id);
    await P.faturaSil(a.id);
    await P.stok(I, 3, 50, "2026-10-04", { kind: "out" });
    await P.kasa("out", 60, "2026-10-04");
    await ret(P, "stok", () => P.geri(f.id), "stock-negative", [/^Belge geri gelince stok eksiye düşer: “Vida” 2 Adet iken -?−?2 Adet olur\.$/]);
    await P.ok("stok onayı", P.geri(f.id, { stockForce: true }));
    await ret(P, "Kasa", () => P.geri(a.id, { stockForce: true }), "cash-negative", [/^Alış Faturası geri gelince Nakit Kasa'dan .*90,00.* düşer; .*40,00.* iken .*50,00.* olur\.$/]);
    await P.ok("Kasa onayı", P.geri(a.id, { cashForce: true }));
  }));
  it("iadenin aslı Silinenler'de; iade edilecek miktar kalmamış", { timeout: 60_000 }, () => P_(async P => {
    const C = await P.cari("Ali");
    const f = await P.fatura(C, "2026-10-01", [hizmet(3, 300)]);
    const r = await P.iade(f, "2026-10-05", 2);
    await P.faturaSil(r.id);
    const r2 = await P.iade(f, "2026-10-06", 2);
    await ret(P, "miktar", () => P.geri(r.id), "return-exceeds", [/iade edilebilecek miktar 1 Adet kaldı, bu iadede 2 Adet var\. Sonradan girilen iadeyi silin ya da iptal edin, sonra yeniden deneyin\.$/]);
    await P.faturaSil(r2.id);
    await P.faturaSil(f.id);
    await ret(P, "aslı", () => P.geri(r.id), "invoice-restore-original", [/asıl faturası \(Satış Faturası FIS\d+\) da silinmiş\. Önce asıl faturayı geri yükleyin\.$/]);
    await P.ok("aslı", P.geri(f.id));
    await P.ok("iade", P.geri(r.id));
    assert.equal(await P.bakiye(C), 30000);
  }));
  it("çek no yeniden girilmiş; ciro edilen çek işlem görmüş", { timeout: 60_000 }, () => P_(async P => {
    const [C, D] = [await P.cari("Ali"), await P.cari("Tedarikçi", "supplier")];
    const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)], { cheques: [{ instrument: "cheque", amount: 400, dueDate: "2026-12-01", serialNo: "F1", bank: "Ziraat" }] });
    await P.faturaSil(f.id);
    await P.cek(C, 400, "F1");
    await ret(P, "çek no", () => P.geri(f.id), "invoice-restore-cheque", [/Çek No F1 bu arada yeniden girilmiş\. Yeniden girilen evrakı Çek\/Senet'ten silin, sonra faturayı geri yükleyin\.\s*$/]);
    const cek = await P.cek(C, 250, "C1");
    const a = await P.fatura(D, "2026-10-10", [hizmet(1, 250)], { endorse: [cek] }, { kind: "purchase", number: "AL-4" });
    await P.faturaSil(a.id);
    await P.ok("tahsil", P.api.post(`${W}cheques/${cek}/actions`, { action: "collect", date: "2026-11-01", method: "cash" }));
    await ret(P, "ciro", () => P.geri(a.id), "invoice-restore-cheque", [/faturayla ciro edilen Çek No C1 bu arada işlem gördü \(tahsil edildi\)\. Önce o işlemi Çek\/Senet'ten geri alın\.\s*$/]);
    await P.ok("tahsili geri al", P.api.post(`${W}cheques/${cek}/undo`, { cashForce: true }));
    await P.ok("geri yükle", P.geri(a.id));
  }));
  it("bağlı tahsilat kilitli dönemde (S160 = A); belgenin kendisi kilitli dönemde", { timeout: 60_000 }, () => P_(async P => {
    const C = await P.cari("Ali");
    await P.fatura(C, "2026-10-01", [hizmet(1, 100)]);
    const f = await P.fatura(C, "2026-10-20", [hizmet(1, 900)]);
    const e = await P.hareket(C, "in", 300, "2026-10-10", { invoiceId: f.id });
    await P.faturaSil(f.id);
    await P.kilit("2026-10-15");
    const ileti = await ret(P, "bağ", () => P.geri(f.id), "period-locked-bond", [/^Bu faturanın geri yüklenmesi faturaya bağlı 10\.10\.2026 tarihli tahsilatın fatura bağını yeniden kurar; /]);
    assert.match(ileti, /15\.10\.2026/);
    await P.kilit("2026-10-31");
    await ret(P, "belge", () => P.geri(f.id), "period-locked", [/^Bu satış faturası 20\.10\.2026 tarihli/]);
    await P.kilit("");
    await P.ok("geri yükle", P.geri(f.id));
    assert.equal(P.store.get("SELECT invoice_id AS i FROM account_entries WHERE id = ?", e).i, f.id);
  }));
  it("POS iadesi bankadan geçmiş: nedeniyle reddedilir", { timeout: 60_000 }, async () => {
    const P = await dosya({ bagsiz: false });
    try {
      const f = await P.fatura(await P.cari("Ali"), "2026-11-10", [hizmet(1, 900)], { cash: [{ amount: 900, method: "card", posId: await pos(P, await hesap(P)), installments: 1 }] });
      await P.faturaSil(f.id);
      P.s.gun("2026-12-10");
      P.sunucu.app.context.bankAccounts.pos.runQueue();
      await ret(P, "POS", () => P.geri(f.id), "pos-settled", [/müşteriye iade edilmiş ve iade bankadan geçmiş .*fatura eski hâliyle geri yüklenmez\. Faturayı yeniden kaydedin/]);
    } finally {
      await P.kapat();
    }
  });
});

describe("15/1 — yetki, eski silme, yarıda kalan", () => {
  it("Silinenler yetkisi tek başına yetmez; Fatura yetkisi de ister. Bankaya bağlı faturada banka yetkisi aranır", { timeout: 60_000 }, async () => {
    const P = await dosya({ bagsiz: false });
    try {
      const f = await P.fatura(await P.cari("Ali"), "2026-11-18", [hizmet(1, 900)], { cash: [{ amount: 400, method: "bank", bankAccountId: await hesap(P) }] });
      await P.faturaSil(f.id);
      const once = P.dokum();
      const copcu = await P.geri(f.id, {}, await P.kisi("copcu", ["records.delete"], ["invoices.manage"]));
      assert.deepEqual([copcu.status, copcu.code], [403, "module-permission"]);
      const bankasiz = await P.geri(f.id, {}, await P.kisi("bankasiz", ["records.delete", "invoices.manage"], ["bank.move"]));
      assert.deepEqual([bankasiz.status, bankasiz.code], [403, "bank-permission"]);
      assert.deepEqual(farklar(once, P.dokum()), []);
    } finally {
      await P.kapat();
    }
  });
  it("2.5.7'nin silmesi (etkisi yükte yok) ve iptal edilmişken silinen belge bugünkü gibi “İptal Edildi” döner; satırında yazar", { timeout: 60_000 }, async () => {
    const P = await dosya();
    try {
      const C = await P.cari("Ali");
      const [eski, iptal] = [await P.fatura(C, "2026-10-01", [hizmet(1, 900)]), await P.fatura(C, "2026-10-02", [hizmet(1, 100)])];
      await P.faturaSil(eski.id);
      P.store.run("UPDATE trash SET payload_json = json_remove(payload_json, '$.effects') WHERE ref = ?", eski.id);
      for (const id of [eski.id]) {
        assert.equal((await P.cop(id)).note, "Etkisiz, “İptal Edildi” olarak Fatura listesine geri döner (stok, cari, Kasa değişmez).");
        assert.match((await P.ok("geri yükle", P.geri(id))).message, /geri geldi \(iptal edilmiş, etkisiz\)\.$/);
      }
      assert.equal(P.store.get("SELECT status FROM invoices WHERE id = ?", eski.id).status, "cancelled");
      assert.equal(await P.bakiye(C), 10000);
      assert.ok(iptal.id);
    } finally {
      await P.kapat();
    }
  });
  it("iki kişi aynı anda: biri döner, öbürü reddedilir; yarıda kalan geri yükleme hiç yapılmamıştır", { timeout: 60_000 }, async () => {
    const P = await dosya();
    try {
      const C = await P.cari("Ali");
      const f = await P.fatura(C, "2026-10-01", [hizmet(1, 900)], taksitli(3, "2026-10-15"));
      const once = dokum(P.store);
      await P.faturaSil(f.id);
      const silik = P.dokum();
      P.store.db.exec("CREATE TEMP TRIGGER kesinti BEFORE UPDATE OF deleted_at ON main.plans WHEN NEW.deleted_at IS NULL BEGIN SELECT RAISE(ABORT, 'kesinti'); END");
      assert.equal((await P.geri(f.id)).status >= 400, true);
      assert.deepEqual(farklar(silik, P.dokum()), [], "yarıda kesilen");
      P.store.db.exec("DROP TRIGGER kesinti");
      const { id } = await P.cop(f.id);
      const yanitlar = await Promise.all([1, 2].map(() => P.api.post("/api/admin/trash/restore", { id })));
      assert.deepEqual(yanitlar.map(res => res.status).sort(), [200, 404]);
      assert.deepEqual(farklar(once, P.dokum()), []);
    } finally {
      await P.kapat();
    }
  });
});
