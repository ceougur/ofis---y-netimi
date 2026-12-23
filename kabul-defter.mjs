// KABUL — go · DEFTER: Gider Ödemesi'nin yevmiyesi ve mizanı, Gider Raporu, Alacak Yaz'ın nedeni (S-MMI-2: 611 / 770.90), Değersiz Alacak'lı caride soru (S-MMI-7), şüpheli ve yaşlandırma komşuları.
// Bugün = 05.11.2026. "770 9.000 · 770.90 3.000" = Yevmiye'de hesap kodunun (alt hesap ayrı satır) borç − alacak FARKI (hücrenin öncesi / sonrası); Mizan ana hesabı toplar. Hesaplar ELLE, kararlardan.
import { cizelge, hucreKurus, islem, kok, kurus, tl } from "./kabul-ortak.mjs";

// Yeni davranış; listede olmayan hücre DEĞİŞMEZ.
const BUGUN_TUTMAZ = "Y1 Y2 Y3 Y4 Y5 Y6 R1 R2 N1 N2 N3 N4 N5 N6 N7 U1 U2 U3 S1 T1 L1".split(" ");
const { boot } = await kok("test/banka-210-ortak.mjs");
const { hucre, bitir } = cizelge(BUGUN_TUTMAZ);
const s = await boot({ now: { time: "2026-11-05T10:00:00+03:00", fixed: true } });
const p = islem(s.api, s.store);
await p.ok("kasa açılışı", p.api.post(p.w("cash/opening"), { amount: "500000", date: "2026-01-01" }));

/** Yevmiye'den hesap kodu → borç − alacak (kuruş). */
const defter = async (from = "2026-01-01", to = "2026-12-31") => {
  const r = await p.ok("yevmiye", p.api.get(p.w(`report-center/yevmiye?from=${from}&to=${to}`)));
  const [h, b, a] = ["Hesap", "Borç", "Alacak"].map(ad => r.headers.indexOf(ad));
  const out = {};
  for (const row of r.rows) out[row[h]] = (out[row[h]] || 0) + hucreKurus(row[b]) - hucreKurus(row[a]);
  return out;
};
const mizan = async kod => kurus(((await p.ok("mizan", p.api.get(p.w("ledger")))).trial.accounts.find(a => String(a.code) === kod) || {}).balance);
/** fn'in deftere etkisi: istenen kodların farkı "kod tutar" diye. */
const fark = async (kodlar, fn, aralik = []) => {
  const once = await defter(...aralik);
  await fn();
  const sonra = await defter(...aralik);
  return kodlar.map(kod => `${kod} ${tl((sonra[kod] || 0) - (once[kod] || 0))}`).join(" · ");
};
const EKIM = ["2026-10-01", "2026-10-31"];
const KASIM = ["2026-11-01", "2026-11-30"];

// ---------- Y. Gider Ödemesi'nin maddesi ----------
await hucre("Y1", "borçsuz caride 9.000 kira: gider türün hesabında, cari hesabı ve KDV 0", "770 9.000 · 770.90 0 · 336 0 · 191 0 · 100 -9.000", async () => {
  // B 770 9.000 / A 336 9.000 + B 336 9.000 / A 100 9.000. Türü okumayan: 770.90 9.000.
  const C = await p.cari("Defter Ev Sahibi");
  return fark(["770", "770.90", "336", "191", "100"], () => p.gider(C, 9000, "2026-10-16"));
});
await hucre("Y2", "borç 3.000 (Alacak Yaz) + ödeme 12.000", "770 9.000 · 770.90 3.000 · 320 0 · Mizan 770 12.000", async () => {
  // Alacak Yaz'ın 3.000'i 770.90'da durur; karşılık 9.000 770'te. Mizan ana hesap: 12.000. Bölmeyen: 770 12.000, Mizan 15.000.
  const C = await p.cari("Defter Tedarikçi", "supplier");
  const once = await mizan("770");
  const f = await fark(["770", "770.90", "320"], async () => {
    await p.alacak(C, 3000, "2026-10-01");
    await p.gider(C, 12000, "2026-10-16");
  });
  return `${f} · Mizan 770 ${tl((await mizan("770")) - once)}`;
});
await hucre("Y3", "Reklam 2.000, Maaş 3.000, Diğer 400, türsüz 500", "760 2.000 · 770 3.000 · 770.90 900", async () => {
  // Reklam → 760; Maaş ve Personel → 770; Diğer Giderler ve türsüz → 770.90 (400 + 500). Hepsini 770'e yazan: 5.900.
  const C = await p.cari("Tür Hesapları");
  return fark(["760", "770", "770.90"], async () => {
    await p.gider(C, 2000, "2026-10-16", "marketing");
    await p.gider(C, 3000, "2026-10-17", "salary");
    await p.gider(C, 400, "2026-10-18", "other");
    await p.ode(C, 500, "2026-10-19", { expense: true });
  });
});
await hucre("Y4", "Kasım'da yazılan karşılık ödemenin ayına (Ekim) gider", "Ekim 770 4.000 ‖ Kasım 770 0", async () => {
  const C = await p.cari("Ayı Ekim");
  await p.ode(C, 4000, "2026-10-16");
  const id = (await p.odeme(C)).id;
  const kasim = await defter(...KASIM);
  const ekim = await fark(["770"], async () => p.ok("yaz", p.karsiliginiYaz([id])), EKIM);
  return `Ekim ${ekim} ‖ Kasım 770 ${tl(((await defter(...KASIM))["770"] || 0) - (kasim["770"] || 0))}`;
});
await hucre("Y5", "ödemenin tarihi 02.11'e alınır: gider Kasım'a geçer", "Ekim 770 -6.000 ‖ Kasım 770 6.000", async () => {
  const C = await p.cari("Ayı Değişir");
  await p.gider(C, 6000, "2026-10-16");
  const id = (await p.odeme(C)).id;
  const kasim = await defter(...KASIM);
  const ekim = await fark(["770"], () => p.duzeltOk(C, id, { date: "2026-11-02" }), EKIM);
  return `Ekim ${ekim} ‖ Kasım 770 ${tl(((await defter(...KASIM))["770"] || 0) - (kasim["770"] || 0))}`;
});
await hucre("Y6", "tür düzeltilir (Kira → Reklam), sonra çift silinir ve geri alınır", "770 0 · 760 7.000 → 760 0 → 760 7.000", async () => {
  const C = await p.cari("Tür Değişir");
  const bas = await defter();
  const f = await fark(["770", "760"], async () => {
    await p.gider(C, 7000, "2026-10-16");
    await p.duzeltOk(C, (await p.odeme(C)).id, { expense: true, expenseCode: "marketing" });
  });
  const oku = async () => `760 ${tl(((await defter())["760"] || 0) - (bas["760"] || 0))}`;
  const once = new Set((await p.cop()).map(item => item.id));
  await p.ok("sil", p.sil(C, (await p.odeme(C)).id));
  const silindi = await oku();
  await p.geriAl((await p.cop()).find(item => !once.has(item.id)).id);
  return `${f} → ${silindi} → ${await oku()}`;
});
await hucre("Y7", "DEĞİŞMEZ: işaretsiz ödeme gider yazmaz, cari hesabında durur", "770 0 · 770.90 0 · 336 9.000 · 100 -9.000", async () => {
  const C = await p.cari("İşaretsiz Defter");
  return fark(["770", "770.90", "336", "100"], () => p.ode(C, 9000, "2026-10-16"));
});
await hucre("Y8", "DEĞİŞMEZ: çekle ödeme + Alacak Yaz (01.11): gider Alacak Yaz'ın tarihiyle 770.90'da", "Ekim 770.90 0 ‖ Kasım 770.90 9.000 · bakiye 0", async () => {
  const C = await p.cari("Çekli Defter");
  const ekimOnce = (await defter(...EKIM))["770.90"] || 0;
  const kasim = await fark(["770.90"], async () => {
    await p.cek(C, 9000, "2026-10-16");
    await p.alacak(C, 9000, "2026-11-01");
  }, KASIM);
  return `Ekim 770.90 ${tl(((await defter(...EKIM))["770.90"] || 0) - ekimOnce)} ‖ Kasım ${kasim} · bakiye ${await p.bakiye(C)}`;
});

// ---------- R. Gider Raporu (Türüne Göre) ----------
const giderRaporu = async (from, to) => p.ok("Gider Raporu", p.api.get(p.w(`report-center/gider-raporu?from=${from}&to=${to}`)));
await hucre("R1", "Mart: Kira faturası 1.000 + KDV 200 ve Kira'lı Gider Ödemesi 9.000", "Kira: Tutar 10.000 · KDV 200 · Belge 1 · Gider Ödemesi 1 · satır 1", async () => {
  // 1.000 + 9.000 = 10.000 (KDV hariç). Raporu değiştirmeyen: 1.000; KDV'yi katan: 10.200; karşılığı belge sayan: Belge 2.
  const C = await p.cari("Gider Raporu Kira", "supplier");
  await p.ok("kira faturası", p.api.post(p.w("invoices"), { scenario: "expense_purchase", accountId: C, number: "KR-1", issueDate: "2026-03-05", pricesIncludeVat: false, lines: [{ name: "Ofis Kirası", expenseCode: "rent", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
  await p.gider(await p.cari("Gider Raporu Ev Sahibi"), 9000, "2026-03-16");
  const r = await giderRaporu("2026-03-01", "2026-03-31");
  const hucreOf = (row, ad) => (r.headers.includes(ad) ? row[r.headers.indexOf(ad)] : "sütun yok");
  const kira = r.rows.filter(row => hucreOf(row, "Gider Türü") === "Kira");
  return `Kira: Tutar ${tl(kira.reduce((t, row) => t + hucreKurus(hucreOf(row, "Tutar (KDV Hariç)")), 0))} · KDV ${tl(kira.reduce((t, row) => t + hucreKurus(hucreOf(row, "KDV")), 0))} · Belge ${kira.map(row => hucreOf(row, "Belge")).join("+")} · Gider Ödemesi ${kira.map(row => hucreOf(row, "Gider Ödemesi")).join("+")} · satır ${kira.length}`;
});
await hucre("R2", "Nisan: yalnız Gider Ödemesi (Maaş 3.000, borç 1.000 kapanır) — boş fatura döneminde satır ve toplam", "Maaş ve Personel 2.000 · Toplam Gider 2.000", async () => {
  // 3.000 − 1.000 = 2.000 karşılık. Ödemenin tamamını yazan: 3.000.
  const C = await p.cari("Personel Maaşı");
  await p.alacak(C, 1000, "2026-04-01");
  await p.gider(C, 3000, "2026-04-16", "salary");
  const r = await giderRaporu("2026-04-01", "2026-04-30");
  return `${r.rows.map(row => `${row[1]} ${tl(hucreKurus(row[r.headers.indexOf("Tutar (KDV Hariç)")]))}`).join(" + ") || "satır yok"} · Toplam Gider ${tl(hucreKurus(r.summary.find(([ad]) => ad === "Toplam Gider")?.[1]))}`;
});
await hucre("R3", "DEĞİŞMEZ: boş dönem (Şubat)", "0 satır", async () => `${(await giderRaporu("2026-02-01", "2026-02-28")).rows.length} satır`);

// ---------- N. Alacak Yaz'ın nedeni (S-MMI-2 = A) ----------
const indirim = { reason: "discount" };
let M = "";
await hucre("N1", "Müşteride 1.750 İndirim / İskonto + 400 Diğer", "611 1.750 · 770.90 400 · 120 -2.150 · 391 0 ‖ Mizan 611 1.750", async () => {
  // Eski kod: 770.90 2.150. KDV satırı yok (faturasız indirim KDV'yi düzeltmez).
  M = await p.cari("İndirimli Müşteri", "customer");
  const f = await fark(["611", "770.90", "120", "391"], async () => {
    await p.alacak(M, 1750, "2026-10-10", { ...indirim, note: "Fiyat indirimi" });
    await p.alacak(M, 400, "2026-10-11");
  });
  return `${f} ‖ Mizan 611 ${tl(await mizan("611"))}`;
});
await hucre("N2", "Gelir Tablosu: Satış İndirimleri 1.750", "Satış İndirimleri 1.750", async () => {
  const r = await p.ok("Gelir Tablosu", p.api.get(p.w("financial-statements/income-statement?from=2026-01-01&to=2026-12-31")));
  return `Satış İndirimleri ${tl(r.items.find(item => item.kod === "B").tutarMinor)}`;
});
const indirimSatiri = async () => (await p.kart(M)).entries.find(e => e.amount === 1750);
await hucre("N3", "yalnız açıklama düzeltilir, neden gönderilmez: 611 kalır", "611 1.750", async () => {
  await p.duzeltOk(M, (await indirimSatiri()).id, { note: "Ekim indirimi" });
  return `611 ${tl((await defter())["611"] || 0)}`;
});
await hucre("N4", "silinir, geri alınır: neden döner", "611 0 → 1.750", async () => {
  const once = new Set((await p.cop()).map(item => item.id));
  await p.ok("sil", p.sil(M, (await indirimSatiri()).id));
  const silindi = tl((await defter())["611"] || 0);
  await p.geriAl((await p.cop()).find(item => !once.has(item.id)).id);
  return `611 ${silindi} → ${tl((await defter())["611"] || 0)}`;
});
await hucre("N5", "carinin türü Tedarikçi olur: kayıt yazıldığı nedenle kalır", "611 1.750", async () => {
  const kart = await p.kart(M);
  const tur = type => p.ok("tür", p.api.put(p.w(`accounts/${M}`), { name: kart.name, phone: kart.phone, registeredOn: kart.registeredOn, type }));
  await tur("supplier");
  const sayi = tl((await defter())["611"] || 0);
  await tur("customer");
  return `611 ${sayi}`;
});
await hucre("N6", "yön Borç'a çevrilir, yeniden Alacak yapılır: neden Diğer'e döner", "611 0 → 0 · 770.90 1.750", async () => {
  // Kolonu sıfırlamayan: sonda 611 1.750, 770.90 0.
  const once = (await defter())["770.90"] || 0;
  if (!((await defter())["611"] > 0)) return "ön koşul yok: 611'de kayıt yok";
  const id = (await indirimSatiri()).id;
  await p.duzeltOk(M, id, { kind: "debt" });
  const ara = tl((await defter())["611"] || 0);
  await p.duzeltOk(M, id, { kind: "credit" });
  const son = await defter();
  return `611 ${ara} → ${tl(son["611"] || 0)} · 770.90 ${tl((son["770.90"] || 0) - once)}`;
});
await hucre("N7", "neden yalnız müşterinin Alacak Yaz'ında: tedarikçi, Borç Yaz", "400 reason-invalid · 400 reason-invalid · 0 / 0 hareket", async () => {
  const [T, B] = [await p.cari("Nedenli Tedarikçi", "supplier"), await p.cari("Nedenli Borç", "customer")];
  const a = await p.ham(T, { kind: "credit", amount: 640, date: "2026-10-10", ...indirim });
  const b = await p.ham(B, { kind: "debt", amount: 640, date: "2026-10-10", ...indirim });
  return `${p.kod(a)} · ${p.kod(b)} · ${(await p.kart(T)).entries.length} / ${(await p.kart(B)).entries.length} hareket`;
});
await hucre("N8", "DEĞİŞMEZ: nedensiz Alacak Yaz (müşteri 500, tedarikçi 640 boş neden) ve Borç Yaz 300", "611 0 · 770.90 1.140 · 602.90 -300", async () => {
  const [A, T] = [await p.cari("Nedensiz Müşteri", "customer"), await p.cari("Nedensiz Tedarikçi", "supplier")];
  return fark(["611", "770.90", "602.90"], async () => {
    await p.alacak(A, 500, "2026-10-10");
    await p.alacak(T, 640, "2026-10-10", { reason: "" });
    await p.borc(A, 300, "2026-10-10");
  });
});

// ---------- U. Değersiz Alacak'lı caride yeni Alacak Yaz (S-MMI-7 = A) ----------
/** Satış 1.000, tamamı şüpheli → Değersiz (bakiye 0); ardından Borç Yaz. */
const degersizli = async (ad, borc) => {
  const C = await p.cari(ad, "customer");
  await p.satis(C, 1000, "2026-09-01");
  await p.ok("şüpheli", p.api.post(p.w(`accounts/${C}/doubtful`), { amount: "1000", date: "2026-09-10", reason: "other" }));
  const { records } = await p.ok("kayıtlar", p.api.get(p.w(`accounts/${C}/doubtful`)));
  await p.ok("değersiz", p.api.post(p.w(`accounts/${C}/doubtful/${records[0].id}/write-off`), { amount: "1000", date: "2026-09-20" }));
  if (borc) await p.borc(C, borc, "2026-10-01");
  return C;
};
const CUMLE = "Bu caride Değersiz Alacak var; bu kayıt cariyi 300 TL alacaklı yapacak. Alacak gerçekten doğduysa onaylayın; değersiz yazılan alacağa ilişkin bir indirimse kaydetmeyin.";
await hucre("U1", "borç 200, Alacak Yaz 500: cümle (sonuç 300), hiçbir şey yazılmaz", `409 credit-over-write-off · ${CUMLE} · bakiye 200`, async () => {
  // 200 − 500 = −300: cümledeki tutar SONUÇ alacağı. Kaydın tutarını yazan: "500 TL".
  const C = await degersizli("Değersizli Bir", 200);
  const r = await p.ham(C, { kind: "credit", amount: 500, date: "2026-10-10" });
  return `${p.kod(r)} · ${r.error || "soru yok"} · bakiye ${await p.bakiye(C)}`;
});
await hucre("U2", "aynı istek onayla: kaydedilir, defter bugünkü gibi; ikinci tıklama yinelenmez", "409 → 200 → 200 · bakiye -300 · 770.90 500", async () => {
  const C = await degersizli("Değersizli İki", 200);
  const kodlar = [];
  const f = await fark(["770.90"], async () => {
    for (const ek of [{}, { writeOffOk: true }, { writeOffOk: true }]) {
      const res = await p.api.client.post(p.w(`accounts/${C}/entries`), { kind: "credit", amount: "500", date: "2026-10-10", similarOk: true, cashForce: true, ...ek }, { "x-hof-request": "go-kabul-degersiz-000001" });
      kodlar.push(res.status);
    }
  });
  return `${kodlar.join(" → ")} · bakiye ${await p.bakiye(C)} · ${f}`;
});
await hucre("U3", "indirim nedeniyle onaylanan kayıt 611'e gider", "409 → 200 · 611 500 · 770.90 0", async () => {
  const C = await degersizli("Değersizli Üç", 0);
  const kodlar = [];
  const f = await fark(["611", "770.90"], async () => {
    for (const ek of [{}, { writeOffOk: true }]) kodlar.push((await p.ham(C, { kind: "credit", amount: 500, date: "2026-10-10", ...indirim, ...ek })).status);
  });
  return `${kodlar.join(" → ")} · ${f}`;
});
await hucre("U4", "DEĞİŞMEZ: sonuç alacaklı değilse (borç 800, Alacak Yaz 500) soru yok", "200 · bakiye 300", async () => {
  const C = await degersizli("Değersizli Dört", 800);
  return `${(await p.ham(C, { kind: "credit", amount: 500, date: "2026-10-10" })).status} · bakiye ${await p.bakiye(C)}`;
});
await hucre("U5", "DEĞİŞMEZ: Değersiz'i olmayan caride soru yok; Değersiz'li caride Tahsilat sorusuz", "200 · bakiye -500 ‖ 200 · bakiye -100", async () => {
  const A = await p.cari("Değersizsiz", "customer");
  const a = await p.ham(A, { kind: "credit", amount: 500, date: "2026-10-10" });
  const B = await degersizli("Değersizli Tahsilat", 200);
  const b = await p.ham(B, { kind: "in", amount: 300, date: "2026-10-10" });
  return `${a.status} · bakiye ${await p.bakiye(A)} ‖ ${b.status} · bakiye ${await p.bakiye(B)}`;
});

// ---------- S / T / L. Komşular ----------
await hucre("S1", "çift varken tür Müşteri yapılır, Şüpheliye Al 1.000: karşılık tahsilat sayılmaz", "şüpheli kalan 1.000 · bakiye 1.000 · 128 1.000", async () => {
  // S-KS35-5 = B. Karşılığı tahsilat sayan: kalan 0, "Tahsil Edildi", 128 0.
  const C = await p.cari("Şüpheliye Giden");
  await p.borc(C, 1000, "2026-09-01");
  await p.gider(C, 9000, "2026-09-20");
  const kart = await p.kart(C);
  const f = await fark(["128"], async () => {
    await p.ok("tür", p.api.put(p.w(`accounts/${C}`), { name: kart.name, phone: kart.phone, registeredOn: kart.registeredOn, type: "customer" }));
    await p.ok("şüpheli", p.api.post(p.w(`accounts/${C}/doubtful`), { amount: "1000", date: "2026-09-10", reason: "other" }));
  });
  return `şüpheli kalan ${tl((await p.kart(C)).doubtful?.openMinor || 0)} · bakiye ${await p.bakiye(C)} · ${f}`;
});
await hucre("T1", "Alacak Yaşlandırma: 01.09 borcu 2.000, 16.10 Gider Ödemesi 9.000", "2.000 · 65 gün", async () => {
  // 01.09 → 05.11: 29 + 31 + 5 = 65 gün. Karşılığı tanımayan (ödeme satırını borç sayan): 20 günlük.
  const C = await p.cari("Yaşlanan Kişi");
  await p.borc(C, 2000, "2026-09-01");
  await p.gider(C, 9000, "2026-10-16");
  const r = await p.ok("Alacak Yaşlandırma", p.api.get(p.w("report-center/alacak-yaslandirma")));
  const row = r.rows.find(satir => satir[0] === "Yaşlanan Kişi");
  return row ? `${tl(hucreKurus(row.at(-1)))} · ${row[1]} gün` : "satır yok";
});
await hucre("L1", "kilit 31.10 sonrası: kilitli ayda 770 aynı, Mutabakat tamam", "Ekim farkı 0 · 770 var · tamam", async () => {
  const once = await defter(...EKIM);
  await p.kilit("2026-10-31");
  const sonra = await defter(...EKIM);
  const farkli = [...new Set([...Object.keys(once), ...Object.keys(sonra)])].filter(k => (once[k] || 0) !== (sonra[k] || 0));
  return `Ekim farkı ${farkli.length ? farkli.join() : 0} · 770 ${sonra["770"] > 0 ? "var" : "yok"} · ${await p.mutabakat()}`;
});
await hucre("L2", "DEĞİŞMEZ: kilit varken bugüne işaretsiz ödeme, kilit kalkınca Mutabakat tamam", "tamam · tamam", async () => {
  await p.ode(await p.cari("Kilit Sonrası"), 100, "2026-11-05");
  const ilk = await p.mutabakat();
  await p.kilit("");
  return `${ilk} · ${await p.mutabakat()}`;
});
await s.server.close();
process.exit(bitir());
