// KABUL — go · PARA (API): çift, bölme, düzeltme, silme / geri alma, toplu Karşılığını Yaz, kilit, müşteride ret, hatırlatma, devir.  Bugün = 05.11.2026 (devir bölümü 05.01.2027).
// İşaret: + cari bize borçlu, − biz cariye borçluyuz. "karşılık 9.000 (16.10)" = ekstredeki Gider Karşılığı satırı ve tarihi. Hesaplar ELLE, kararlardan (S-PG-1…9, S-KS35-3/4/5, S-DKKCSE-1, S-255-6).
import { cizelge, islem, kok, kurus, tl } from "./kabul-ortak.mjs";

// Yeni davranış (özellik bugün yok → kutu yok sayılır, ödeme avansta kalır; yeni istekler 404). Listede OLMAYAN hücre DEĞİŞMEZ'dir: bugün de yeşil.
const BUGUN_TUTMAZ = (
  "A1 A2 A3 A4 A5 A6 A7 A8 B1 B2 B3 B4 B5 B6 B7 B8 B9 B10 B11 C1 C2 C3 C4 D1 D2 D3 D4 D5 D6 D7 D8 D9 D10 D11 E1 E2 E3 F1 F2 F3 F4 F5 G1 G2 G3 G4 G5 H1 H2 H3 H5 K1 K2 K3 K4"
).split(" ");
const { bootOH } = await kok("test/odeme-hatirlatma-254-ortak.mjs");
const { apiOf, boot } = await kok("test/banka-210-ortak.mjs");
const { hucre, bitir } = cizelge(BUGUN_TUTMAZ);
const EV = "Ahmet Yılmaz";

const oh = await bootOH({ now: { time: "2026-11-05T10:00:00+03:00", fixed: true } });
const p = islem(apiOf(oh.ctx.api), oh.ctx.store);
await p.ok("kasa açılışı", p.api.post(p.w("cash/opening"), { amount: "500000", date: "2026-01-01" }));
const kasa = async () => kurus((await p.ok("kasa", p.api.get(p.w("cash")))).totals.balance);
const copSayisi = async () => (await p.cop()).length;
const { ozet } = p;

// ---------- A. Yeni ödeme: çift ve bölme ----------
await hucre("A1", "borcu olmayan caride 9.000 kira", "bakiye 0 · karşılık 9.000 (16.10) · kalem yok · Gecikmiş 0 · Kasa -9.000", async () => {
  // Açık borç 0 → tamamı karşılık. −9.000 + 9.000 = 0. Kutuyu yok sayan: 9.000 borçlu.
  const C = await p.cari(EV);
  const once = await kasa();
  await p.gider(C, 9000, "2026-10-16");
  return `${await ozet(C)} · kalem ${await p.kalemler(C)} · Gecikmiş ${tl(kurus((await p.kart(C)).totals.overdueDebt))} · Kasa ${tl((await kasa()) - once)}`;
});
await hucre("A2", "borç 3.000, ödeme 12.000: bölme", "bakiye 0 · karşılık 9.000 (16.10) · yanıt 9.000 / 3.000", async () => {
  // 12.000 − 3.000 = 9.000 karşılık; 3.000 + 9.000 − 12.000 = 0. Bölmeyen: karşılık 12.000, 3.000 alacaklı.
  const C = await p.cari("Bölme Tedarikçi", "supplier");
  await p.alacak(C, 3000, "2026-10-01");
  const r = await p.gider(C, 12000, "2026-10-16");
  return `${await ozet(C)} · yanıt ${tl(kurus(r.expenseWritten?.amount))} / ${tl(kurus(r.expenseWritten?.open))}`;
});
await hucre("A3", "ödeme borçtan küçük (1.000 / 3.000): karşılık yok, işaret kalır", "bakiye -2.000 · karşılık yok · işaret var", async () => {
  // max(0, 1.000 − 3.000) = 0. Bölmeyen: karşılık 1.000, bakiye −3.000.
  const C = await p.cari("Küçük Ödeme");
  await p.alacak(C, 3000, "2026-10-01");
  await p.gider(C, 1000, "2026-10-16");
  return `${await ozet(C)} · işaret ${(await p.odeme(C)).expense ? "var" : "yok"}`;
});
await hucre("A4", "aynı adlı iki cari: öbürünün 3.000 borcu karışmaz", "bakiye 0 · karşılık 12.000 (16.10) ‖ öbürü -3.000", async () => {
  // Ada göre ölçen kod: karşılık 9.000, bakiye 3.000 borçlu.
  const C = await p.cari("Aynı Adlı Kişi");
  const D = await p.cari("Aynı Adlı Kişi", "other", { phone: "0500 111 22 34" });
  await p.alacak(D, 3000, "2026-10-01");
  await p.gider(C, 12000, "2026-10-16");
  return `${await ozet(C)} ‖ öbürü ${await p.bakiye(D)}`;
});
await hucre("A5", "ödeme gününden SONRA doğan borç ölçüye girmez", "bakiye -3.000 · karşılık 5.000 (16.10)", async () => {
  // 16.10 sonunda açık borç 0 (Alacak Yaz 20.10) → karşılık 5.000; kalan 3.000 borcumuz açık. Bugünkü bakiyeden ölçen: karşılık 2.000, bakiye 0.
  const C = await p.cari("Sonraki Borç");
  await p.alacak(C, 3000, "2026-10-20");
  await p.gider(C, 5000, "2026-10-16");
  return ozet(C);
});
await hucre("A6", "geriye tarihli Gider Ödemesi: açık borç ödeme gününde ölçülür", "bakiye 3.000 · karşılık 2.000 (16.10) · kalem cari 3.000 (20.10)", async () => {
  // 01.10 borç 3.000; 20.10 işaretsiz ödeme 3.000; sonra 16.10'a 5.000 kutulu. 16.10 sonunda açık 3.000 → karşılık 2.000. Bakiye 3.000 + 2.000 − 3.000 − 5.000 = 3.000 borçlu.
  const C = await p.cari("Geriye Tarihli");
  await p.alacak(C, 3000, "2026-10-01");
  await p.ode(C, 3000, "2026-10-20");
  await p.gider(C, 5000, "2026-10-16");
  return `${await ozet(C)} · kalem ${await p.kalemler(C)}`;
});
await hucre("A7", "çift + aynı gün Borç Yaz 2.000: karşılık başka borcu kapatmaz", "bakiye 2.000 · karşılık 9.000 (16.10) · kalem Tahsil Edilecek Borç 2.000 (16.10)", async () => {
  const C = await p.cari("Aynı Gün Borç");
  await p.gider(C, 9000, "2026-10-16");
  await p.borc(C, 2000, "2026-10-16");
  return `${await ozet(C)} · kalem ${await p.kalemler(C, { etiket: true })}`;
});
await hucre("A8", "çift + ödemeden eski tarihli alış 4.000 sonradan girilir", "bakiye -4.000 · karşılık 9.000 (16.10) · fatura kalan 4.000", async () => {
  // Çift birbirini kapatır; fatura açık kalır. Çifti ayıklamayan: ödeme faturayı kapatır, kalan 0.
  const C = await p.cari("Eski Alış", "supplier");
  await p.gider(C, 9000, "2026-10-16");
  const f = await p.alis(C, 4000, "2026-10-10");
  return `${await ozet(C)} · fatura kalan ${await p.faturaKalan(f)}`;
});

// ---------- B. Düzeltme ----------
const bolunmus = async ad => {
  const C = await p.cari(ad, "supplier");
  await p.alacak(C, 3000, "2026-10-01");
  await p.gider(C, 12000, "2026-10-16");
  return { C, id: (await p.odeme(C)).id };
};
await hucre("B1", "tutar 12.000 → 10.000 → 2.000 → 12.000", "7.000 / 0 → yok / -1.000 → 9.000 / 0", async () => {
  // Açık borca giden 3.000 SABİT: 10.000 − 3.000 = 7.000; 2.000 < 3.000 → yok, bakiye −3.000 + 2.000 = −1.000; 12.000 − 3.000 = 9.000. Sabiti unutan: sonda 10.000 / −1.000.
  const { C, id } = await bolunmus("Tutar Değişir");
  const out = [];
  for (const amount of ["10000", "2000", "12000"]) {
    await p.duzeltOk(C, id, { amount });
    out.push(`${(await p.karsilik(C)).replace(" (16.10)", "")} / ${await p.bakiye(C)}`);
  }
  return out.join(" → ");
});
await hucre("B2", "arada yeni Alacak Yaz 2.000: düzeltmede yeniden ölçülmez", "bakiye -2.000 · karşılık 7.000 (16.10)", async () => {
  // S-PG-8 = A: 10.000 − 3.000 = 7.000 (B seçeneği 5.000 yazardı, bakiye 0). 3.000 + 2.000 + 7.000 − 10.000 = 2.000 alacaklı.
  const { C, id } = await bolunmus("Arada Borç");
  await p.alacak(C, 2000, "2026-10-10");
  await p.duzeltOk(C, id, { amount: "10000" });
  return ozet(C);
});
await hucre("B3", "tarih 16.10 → 02.11: karşılık birlikte taşınır", "bakiye 0 · karşılık 9.000 (02.11)", async () => {
  const { C, id } = await bolunmus("Tarih Değişir");
  await p.duzeltOk(C, id, { date: "2026-11-02" });
  return ozet(C);
});
await hucre("B4", "cari boş T2'ye değişir", "T1 -3.000 yok ‖ T2 bakiye 0 · karşılık 12.000 (16.10)", async () => {
  // S-KS35-4 = A. Kısmı sabit tutan: T2'de karşılık 9.000, 3.000 borçlu.
  const { C, id } = await bolunmus("Taşınan T1");
  const T2 = await p.cari("Taşınan T2");
  await p.duzeltOk(C, id, { accountId: T2 });
  return `T1 ${await p.bakiye(C)} ${await p.karsilik(C)} ‖ T2 ${await ozet(T2)}`;
});
await hucre("B5", "cari 5.000 borcumuz olan T3'e değişir", "T1 -3.000 yok ‖ T3 bakiye 0 · karşılık 7.000 (16.10)", async () => {
  // 12.000 − 5.000 = 7.000. Sabit 3.000: karşılık 9.000, T3 2.000 alacaklı.
  const { C, id } = await bolunmus("Taşınan T1b");
  const T3 = await p.cari("Taşınan T3", "supplier");
  await p.alacak(T3, 5000, "2026-10-05");
  await p.duzeltOk(C, id, { accountId: T3 });
  return `T1 ${await p.bakiye(C)} ${await p.karsilik(C)} ‖ T3 ${await ozet(T3)}`;
});
await hucre("B6", "Müşteri carisine taşınmaz", "409 expense-customer ‖ bakiye 0 · karşılık 9.000 (16.10) ‖ müşteri 0", async () => {
  const { C, id } = await bolunmus("Müşteriye Taşıma");
  const M = await p.cari("Taşınılan Müşteri", "customer");
  const r = await p.duzelt(C, id, { accountId: M });
  return `${p.kod(r)} ‖ ${await ozet(C)} ‖ müşteri ${await p.bakiye(M)}`;
});
await hucre("B7", "kutu kaldırılır: ödeme avansa döner", "bakiye 9.000 · karşılık yok · kalem Verilen Avans (Karşılığı Girilmedi) 9.000 (16.10)", async () => {
  const { C, id } = await bolunmus("Kutu Kalkar");
  await p.duzeltOk(C, id, { expense: false });
  return `${await ozet(C)} · kalem ${await p.kalemler(C, { etiket: true })}`;
});
await hucre("B8", "işaretsiz 5.000 (borç 1.000): tek istekte tutar 6.000 + kutu", "bakiye 0 · karşılık 5.000 (16.10)", async () => {
  // Önce tutar yazılır: 6.000 − 1.000 = 5.000. Eski tutarla ölçen: 4.000, bakiye 1.000 borçlu.
  const C = await p.cari("Tek İstek");
  await p.alacak(C, 1000, "2026-10-01");
  await p.ode(C, 5000, "2026-10-16");
  await p.duzeltOk(C, (await p.odeme(C)).id, { amount: "6000", expense: true, expenseCode: "rent" });
  return ozet(C);
});
await hucre("B9", "tek istekte cari + kutu", "T1 0 ‖ T2 bakiye 0 · karşılık 2.000 (16.10)", async () => {
  // T2'nin borcu 3.000 → 5.000 − 3.000 = 2.000. Eski caride ölçen: 5.000, T2 3.000 alacaklı.
  const T1 = await p.cari("Tek İstek T1");
  const T2 = await p.cari("Tek İstek T2");
  await p.alacak(T2, 3000, "2026-10-01");
  await p.ode(T1, 5000, "2026-10-16");
  await p.duzeltOk(T1, (await p.odeme(T1)).id, { accountId: T2, expense: true, expenseCode: "rent" });
  return `T1 ${await p.bakiye(T1)} ‖ T2 ${await ozet(T2)}`;
});
await hucre("B10", "Düzelt'te kutu: ödeme gününün değil bugünkü avans", "bakiye 0 · karşılık 1.000 (16.10)", async () => {
  // 16.10 ödeme 5.000; 25.10 borç 4.000 → avans bugün 1.000. Ödeme gününde ölçen: karşılık 5.000, 4.000 alacaklı.
  const C = await p.cari("Sonradan Kutu");
  await p.ode(C, 5000, "2026-10-16");
  await p.alacak(C, 4000, "2026-10-25");
  await p.duzeltOk(C, (await p.odeme(C)).id, { expense: true, expenseCode: "rent" });
  return ozet(C);
});
await hucre("B11", "yalnız açıklama düzeltilir: çift ve tür aynı kalır", "bakiye 0 · karşılık 9.000 (16.10) · tür rent · yanıt 200", async () => {
  const { C, id } = await bolunmus("Açıklama Değişir");
  const r = await p.duzelt(C, id, { note: "Ekim kirası" });
  return `${await ozet(C)} · tür ${(await p.odeme(C)).expense?.code || "yok"} · yanıt ${r.status}`;
});

// ---------- C. Silme, geri alma, karşılığın kendisi ----------
await hucre("C1", "çift silinir, geri alınır", "sil -3.000 yok Silinenler +1 → geri bakiye 0 · karşılık 9.000 (16.10)", async () => {
  // Yalnız ödemeyi döndüren: 9.000 borçlu; yalnız ödemeyi silen: −12.000.
  const { C, id } = await bolunmus("Sil Geri Al");
  const once = new Set((await p.cop()).map(item => item.id));
  await p.ok("sil", p.sil(C, id));
  const yeni = (await p.cop()).filter(item => !once.has(item.id));
  const ara = `sil ${await p.bakiye(C)} ${await p.karsilik(C)} Silinenler +${yeni.length}`;
  await p.geriAl(yeni[0].id);
  return `${ara} → geri ${await ozet(C)}`;
});
await hucre("C2", "karşılığı 0'a inmiş ödeme silinir, geri alınır, 12.000 yapılır", "bakiye 0 · karşılık 9.000 (16.10)", async () => {
  // İşaretini unutan: karşılık yok, 9.000 borçlu.
  const { C, id } = await bolunmus("Sıfır Karşılık");
  await p.duzeltOk(C, id, { amount: "2000" });
  const once = new Set((await p.cop()).map(item => item.id));
  await p.ok("sil", p.sil(C, id));
  await p.geriAl((await p.cop()).find(item => !once.has(item.id)).id);
  await p.duzeltOk(C, (await p.odeme(C)).id, { amount: "12000" });
  return ozet(C);
});
await hucre("C3", "karşılık satırı tek başına silinmez / düzeltilmez", "409 expense-linked · 409 expense-linked · bakiye 0 · karşılık 9.000 (16.10)", async () => {
  const C = await p.cari("Tek Başına");
  await p.gider(C, 9000, "2026-10-16");
  const satir = (await p.kart(C)).ledger.find(l => /^Gider Karşılığı/.test(l.label || ""));
  if (!satir) return `karşılık satırı yok · ${await ozet(C)}`;
  return `${p.kod(await p.sil(C, satir.id))} · ${p.kod(await p.duzelt(C, satir.id, { amount: "100" }))} · ${await ozet(C)}`;
});
await hucre("C4", "ekstrede önce karşılık, sonra ödeme; ad 'Gider Karşılığı · Kira'", "Gider Karşılığı · Kira -9.000 → Ödeme 0", async () => {
  const C = await p.cari("Ekstre Sırası");
  await p.gider(C, 9000, "2026-10-16");
  return (await p.kart(C)).ledger.map(l => `${l.label} ${tl(kurus(l.balance))}`).join(" → ");
});

// ---------- D. Sonradan Karşılığını Yaz ----------
await hucre("D1", "ödeme 9.000, sonra borç 2.000: kalan kadar yazılır, ödemenin tarihiyle", "200 · bakiye 0 · karşılık 7.000 (16.10)", async () => {
  // Brüt yazan: 9.000, 2.000 alacaklı. Bugünün tarihiyle yazan: (05.11).
  const C = await p.cari("Kalan Kadar");
  await p.ode(C, 9000, "2026-10-16");
  await p.alacak(C, 2000, "2026-10-20");
  const r = await p.karsiliginiYaz([(await p.odeme(C)).id]);
  return `${p.kod(r)} · ${await ozet(C)}`;
});
await hucre("D2", "çiftin borcu silinir, avans yeniden doğar: TEK karşılık büyür; sil + geri al", "3.000 → bakiye 0 · karşılık 12.000 (16.10) → bakiye 0 · karşılık 12.000 (16.10)", async () => {
  // 9.000 + 3.000 = 12.000. İkinci satır açan: "9.000 + 3.000" ya da geri alınca 3.000 borçlu.
  const { C, id } = await bolunmus("Yeniden Avans");
  await p.ok("alacak sil", p.sil(C, (await p.kart(C)).entries.find(e => e.kind === "credit" && !e.source).id));
  const ara = await p.bakiye(C);
  await p.ok("yaz", p.karsiliginiYaz([id]));
  const yazildi = await ozet(C);
  const once = new Set((await p.cop()).map(item => item.id));
  await p.ok("sil", p.sil(C, id));
  await p.geriAl((await p.cop()).find(item => !once.has(item.id)).id);
  return `${ara} → ${yazildi} → ${await ozet(C)}`;
});
await hucre("D3", "alış 4.000'i kapatan ödeme 9.000: yaz, sonra ödeme 6.000", "5.000 → 2.000 · bakiye 0 · fatura kalan 0", async () => {
  // 9.000 − 4.000 = 5.000; 6.000 − 4.000 = 2.000. Kapanan kısmı 0 sayan: 6.000, 4.000 alacaklı.
  const C = await p.cari("Kısmen Fatura", "supplier");
  await p.ode(C, 9000, "2026-10-16");
  const f = await p.alis(C, 4000, "2026-10-20");
  const id = (await p.odeme(C)).id;
  await p.ok("yaz", p.karsiliginiYaz([id]));
  const ilk = (await p.karsilik(C)).replace(" (16.10)", "");
  await p.duzeltOk(C, id, { amount: "6000" });
  return `${ilk} → ${(await p.karsilik(C)).replace(" (16.10)", "")} · bakiye ${await p.bakiye(C)} · fatura kalan ${await p.faturaKalan(f)}`;
});
await hucre("D4", "aynı istek iki kez gönderilir: bir kez yazılır", "200 / 200 · bakiye 0 · karşılık 9.000 (16.10)", async () => {
  const C = await p.cari("İki Kez");
  await p.ode(C, 9000, "2026-10-16");
  const id = (await p.odeme(C)).id;
  const a = await p.karsiliginiYaz([id], { baslik: "go-kabul-istek-000001" });
  const b = await p.karsiliginiYaz([id], { baslik: "go-kabul-istek-000001", kalan: 9000 });
  return `${p.kod(a)} / ${p.kod(b)} · ${await ozet(C)}`;
});
await hucre("D5", "iki kalemden biri arada silinir: hiçbiri yazılmaz", "409 expense-stale · bakiye 4.000 · karşılık yok", async () => {
  const [C, X] = [await p.cari("Kalan Kalem"), await p.cari("Silinen Kalem")];
  await p.ode(C, 4000, "2026-10-16");
  await p.ode(X, 1500, "2026-10-16");
  const [a, b] = [(await p.odeme(C)).id, (await p.odeme(X)).id];
  await p.ok("adaylar", p.aday(""));
  await p.ok("sil", p.sil(X, b));
  const r = await p.api.post(p.w("accounts/expense-offsets"), { items: [{ entryId: a, amount: 4000, expenseCode: "rent" }, { entryId: b, amount: 1500, expenseCode: "rent" }] });
  return `${p.kod(r)} · ${await ozet(C)}`;
});
await hucre("D6", "ekrandaki kalan eskidi (9.000 → 7.000): yazılmaz", "409 expense-stale · bakiye 7.000 · karşılık yok", async () => {
  const C = await p.cari("Eskiyen Kalan");
  await p.ode(C, 9000, "2026-10-16");
  await p.alacak(C, 2000, "2026-10-20");
  const r = await p.karsiliginiYaz([(await p.odeme(C)).id], { kalan: 9000 });
  return `${p.kod(r)} · ${await ozet(C)}`;
});
const neden = async id => {
  const r = await p.ok("aday", p.aday(id));
  const satir = r.items[0];
  return satir ? `${tl(kurus(satir.amount))} ${satir.code}: ${satir.reason}` : "listede yok";
};
await hucre("D7", "çekle ödemede neden cümlesi AYNEN", "9.000 cheque: Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin.", async () => {
  const C = await p.cari("Çekle Kira");
  await p.cek(C, 9000, "2026-10-16");
  return neden(await p.cikis(C));
});
await hucre("D8", "çekli kalem gönderilse de yazılmaz; Alacak Yaz girilince bakiye 0", "yazılan 0, yazılamayan cheque · bakiye 9.000 → 0 · karşılık yok", async () => {
  const C = await p.cari("Çekle Kira İki");
  await p.cek(C, 9000, "2026-10-16");
  const r = await p.ok("yaz", p.karsiliginiYaz([await p.cikis(C)]));
  const ilk = await p.bakiye(C);
  await p.alacak(C, 9000, "2026-11-01");
  return `yazılan ${r.written.length}, yazılamayan ${r.skipped.map(s => s.code).join()} · bakiye ${ilk} → ${await p.bakiye(C)} · karşılık ${await p.karsilik(C)}`;
});
await hucre("D9", "Müşteri carisinin ödemesi: 'Müşteri carisi'", "700 customer: Müşteri carisi", async () => {
  const C = await p.cari("Ödeme Yapılan Müşteri", "customer");
  await p.ode(C, 700, "2026-11-05");
  return neden((await p.odeme(C)).id);
});
await hucre("D10", "faturaya bağlı ödemenin fazlası yazılmaz, cümle Otomatik'e yönlendirir", "1.000 linked: Bu ödeme bir faturaya bağlı; fazlası giderse Kapatılacak Fatura'yı Otomatik yapıp yeniden deneyin.", async () => {
  const C = await p.cari("Bağlı Fazla", "supplier");
  const f = await p.alis(C, 4000, "2026-10-10");
  await p.ode(C, 5000, "2026-10-16", { invoiceId: f });
  return neden((await p.odeme(C)).id);
});
await hucre("D11", "bağ Otomatik yapılıp yeniden denenince fazlası yazılır", "bakiye 0 · karşılık 1.000 (16.10) · fatura kalan 0", async () => {
  const C = await p.cari("Bağ Kalkar", "supplier");
  const f = await p.alis(C, 4000, "2026-10-10");
  await p.ode(C, 5000, "2026-10-16", { invoiceId: f });
  const id = (await p.odeme(C)).id;
  await p.duzeltOk(C, id, { invoiceId: "", refundOf: "" });
  await p.ok("yaz", p.karsiliginiYaz([id]));
  return `${await ozet(C)} · fatura kalan ${await p.faturaKalan(f)}`;
});

// ---------- E. Retler ----------
await hucre("E1", "Müşteri carisinde Gider Ödemesi", "409 expense-customer · 0 hareket", async () => {
  const C = await p.cari("Müşteride Kutu", "customer");
  const r = await p.ham(C, { kind: "out", amount: 9000, date: "2026-10-16", expense: true, expenseCode: "rent" });
  return `${p.kod(r)} · ${(await p.kart(C)).entries.length} hareket`;
});
await hucre("E2", "faturaya bağlı ödemede kutu", "409 expense-linked-doc · bakiye -4.000", async () => {
  const C = await p.cari("Bağlıda Kutu", "supplier");
  const f = await p.alis(C, 4000, "2026-10-10");
  const r = await p.ham(C, { kind: "out", amount: 5000, date: "2026-10-16", invoiceId: f, expense: true, expenseCode: "rent" });
  return `${p.kod(r)} · bakiye ${await p.bakiye(C)}`;
});
await hucre("E3", "listede olmayan tür (Demirbaş, Banka Masrafları)", "400 expense-code-invalid · 400 expense-code-invalid · 0 hareket", async () => {
  const C = await p.cari("Yanlış Tür");
  const kodlar = [];
  for (const expenseCode of ["asset", "bank"]) kodlar.push(p.kod(await p.ham(C, { kind: "out", amount: 100, date: "2026-10-16", expense: true, expenseCode })));
  return `${kodlar.join(" · ")} · ${(await p.kart(C)).entries.length} hareket`;
});

// ---------- F. Ödeme Hatırlatma ve toplu ileti (S-255-6) ----------
const kisi = async C => (await p.ok("önizleme", p.api.post("/api/workspace/whatsapp/batches/preview", { kind: "reminder", ids: [C] }))).people.find(x => x.id === C);
const alici = async (C, kind) => (await p.ok("toplu ileti", p.api.post(p.w("whatsapp/targets"), { kind, ids: [C] }))).recipients[0];
const kartGecikmis = async C => tl(kurus((await p.kart(C)).totals.overdueDebt));
await hucre("F1", "karşılıksız 9.000: hatırlatma eler, karttaki Gecikmiş aynı", "Gecikmiş Borç Yok · kart 9.000", async () => {
  const C = await p.cari("Hatırlatma Ev Sahibi", "other", { phone: "0500 111 22 41" });
  await p.ode(C, 9000, "2026-10-16");
  return `${(await kisi(C)).skip || "ELENMEDİ"} · kart ${await kartGecikmis(C)}`;
});
await hucre("F2", "borç 2.000 + karşılıksız 9.000: toplu iletide 2.000, kart 11.000", "1 kalem 2.000 · elenmez · kart 11.000", async () => {
  // Kartı da değiştiren kod: kart 2.000. İstisnasız: 2 kalem 11.000.
  const C = await p.cari("Hatırlatma Karışık", "other", { phone: "0500 111 22 42" });
  await p.borc(C, 2000, "2026-10-01");
  await p.ode(C, 9000, "2026-10-16");
  const { overdue } = await alici(C, "message");
  return `${overdue.count} kalem ${tl(kurus(overdue.amount))} · ${(await kisi(C)).skip || "elenmez"} · kart ${await kartGecikmis(C)}`;
});
await hucre("F3", "çekle verilen 9.000 avans da hatırlatılmaz", "Gecikmiş Borç Yok · kart 9.000", async () => {
  const C = await p.cari("Hatırlatma Çek", "other", { phone: "0500 111 22 43" });
  await p.cek(C, 9000, "2026-10-16");
  return `${(await kisi(C)).skip || "ELENMEDİ"} · kart ${await kartGecikmis(C)}`;
});
await hucre("F4", "etiket: Diğer, Tedarikçi, çek", "Verilen Avans (Karşılığı Girilmedi) 100 (16.10) ‖ Verilen Avans (Karşılığı Girilmedi) 200 (16.10) ‖ Verilen Avans (Karşılığı Girilmedi) 300 (16.10)", async () => {
  const C = [await p.cari("Etiket Diğer"), await p.cari("Etiket Tedarikçi", "supplier"), await p.cari("Etiket Çek")];
  await p.ode(C[0], 100, "2026-10-16");
  await p.ode(C[1], 200, "2026-10-16");
  await p.cek(C[2], 300, "2026-10-16");
  return (await Promise.all(C.map(id => p.kalemler(id, { etiket: true })))).join(" ‖ ");
});
await hucre("F5", "Verilen Avanslar süzgeci: yalnız avans kalemi", "avans 9.000 (16.10) · borç yok · müşteri yok", async () => {
  const [A, B, M] = [await p.cari("Süzgeç Avans"), await p.cari("Süzgeç Borç"), await p.cari("Süzgeç Müşteri", "customer")];
  await p.ode(A, 9000, "2026-10-16");
  await p.borc(B, 500, "2026-10-16");
  await p.ode(M, 700, "2026-10-16");
  const oku = async C => (await p.kalemler(C, { yon: "avans" })).replace("cari ", "");
  return `avans ${await oku(A)} · borç ${await oku(B)} · müşteri ${await oku(M)}`;
});
await hucre("F6", "DEĞİŞMEZ: Müşteriye ödeme — etiket, kart, hatırlatma bugünkü gibi", "Tahsil Edilecek Borç 700 (16.10) · 1 kalem 700 · kart 700", async () => {
  const C = await p.cari("Hatırlatma Müşteri", "customer", { phone: "0500 111 22 44" });
  await p.ode(C, 700, "2026-10-16");
  const { overdue } = await alici(C, "message");
  return `${await p.kalemler(C, { etiket: true })} · ${overdue.count} kalem ${tl(kurus(overdue.amount))} · kart ${await kartGecikmis(C)}`;
});
// S-255-14 = A (kullanıcı 23.12.2026, "Hepsinde öneri"): karşılığı girilmemiş ödeme ekstre iletisinin "Vadesi geçen" satırına da sayılmaz; müşteride bugünkü gibi.
const ekstreSatiri = async C => ((await alici(C, "statement")).statement.match(/Vadesi geçen: \d+ kalem, [\d.]+/) || ["satır yok"])[0];
await hucre("F7", "S-255-14: ekstre iletisinin 'Vadesi geçen' satırı avansı saymaz (iş emri 3.10)", "Vadesi geçen: 1 kalem, 2.000 · Güncel bakiye: 11.000", async () => {
  const C = await p.cari("Ekstre İletisi", "other", { phone: "0500 111 22 45" });
  await p.borc(C, 2000, "2026-10-01");
  await p.ode(C, 9000, "2026-10-16");
  return `${await ekstreSatiri(C)} · ${((await alici(C, "statement")).statement.match(/Güncel bakiye: [\d.]+/) || ["bakiye yok"])[0]}`;
});
await hucre("F7b", "S-255-14: yalnız avansı olan caride satır yazılmaz", "satır yok", async () => {
  const C = await p.cari("Ekstre Yalnız Avans", "other", { phone: "0500 111 22 46" });
  await p.ode(C, 9000, "2026-10-16");
  return ekstreSatiri(C);
});
await hucre("F7c", "DEĞİŞMEZ: Müşteriye ödeme ekstre iletisinde bugünkü gibi", "Vadesi geçen: 1 kalem, 700", async () => {
  const C = await p.cari("Ekstre Müşteri", "customer", { phone: "0500 111 22 47" });
  await p.ode(C, 700, "2026-10-16");
  return ekstreSatiri(C);
});

// ---------- G. Mobil ve carinin varsayılanı ----------
const sirket = (await p.ok("şirketler", p.api.get("/api/companies"))).companies.find(c => c.code === "001").id;
let istekNo = 0;
const mobil = async (C, body) => {
  const res = await p.api.client.post(`/api/mobil/accounts/${C}/odeme?company=${encodeURIComponent(sirket)}`, { method: "cash", ...body }, { "x-hof-request": `go-kabul-mobil-${String(++istekNo).padStart(6, "0")}` });
  return { status: res.status, code: res.data?.code };
};
await hucre("G1", "mobil Ödeme 1.250, kutu + Kira", "200 · bakiye 0 · karşılık 1.250 (05.11)", async () => {
  const C = await p.cari("Mobil Ev Sahibi");
  const r = await mobil(C, { amount: "1250", expense: true, expenseCode: "rent" });
  return `${p.kod(r)} · ${await ozet(C)}`;
});
await hucre("G2", "mobilden varsayılan değiştirilmez (kapalı alan), bölme çalışır", "400 mobile-field · bakiye 0 · karşılık 250 (05.11)", async () => {
  const C = await p.cari("Mobil Bölme");
  await p.alacak(C, 1000, "2026-10-01");
  const ret = await mobil(C, { amount: "1250", expense: true, expenseCode: "rent", expenseDefault: true });
  await mobil(C, { amount: "1250", expense: true, expenseCode: "rent" });
  return `${p.kod(ret)} · ${await ozet(C)}`;
});
await hucre("G3", "'hep işaretli' açılır; işaretsiz kaydedilince kapanır", "rent → kapalı", async () => {
  const C = await p.cari("Varsayılan");
  await p.gider(C, 9000, "2026-10-16", "rent", { expenseDefault: true });
  const ilk = (await p.kart(C)).expenseDefault || "kapalı";
  await p.ode(C, 100, "2026-10-17", { expense: false, expenseDefault: false });
  return `${ilk} → ${(await p.kart(C)).expenseDefault || "kapalı"}`;
});
await hucre("G4", "gider türü listesi: Maaş ve Personel var; Demirbaş, Banka, POS yok", "16 tür · Maaş ve Personel var · yasak 0 · müşteride 0", async () => {
  // Fatura listesi (15 + Demirbaş, Banka Masrafları, POS Komisyonları çıkar) + Maaş: Kira … Diğer Giderler = 15 ad (S-PG-1 = A); S-MMI-4 = A ile fatura listesine eklenen "Finansman Gideri" burada da var (D BM-255 iş listesi satır 196) = 16.
  const liste = (await p.kart(await p.cari("Tür Listesi"))).expenseTypes || [];
  const m = (await p.kart(await p.cari("Tür Listesi Müşteri", "customer"))).expenseTypes || [];
  return `${liste.length} tür · Maaş ve Personel ${liste.some(t => t.label === "Maaş ve Personel") ? "var" : "yok"} · yasak ${liste.filter(t => /Demirbaş|Banka Mas|POS/.test(t.label)).length} · müşteride ${m.length}`;
});
await hucre("G5", "o günkü açık borç: 16.10 → 3.000, 25.10 → 5.000", "3.000 / 5.000", async () => {
  const C = await p.cari("Açık Borç Sorusu");
  await p.alacak(C, 3000, "2026-10-01");
  await p.alacak(C, 2000, "2026-10-20");
  const oku = async gun => tl(kurus((await p.ok("açık borç", p.api.get(p.w(`accounts/${C}/open-payable?date=${gun}`)))).open));
  return `${await oku("2026-10-16")} / ${await oku("2026-10-25")}`;
});
await hucre("G6", "DEĞİŞMEZ: Kasa 'Engelle' ve kasada para yok: çift bütünüyle reddedilir", "409 · 0 hareket", async () => {
  const C = await p.cari("Kasa Engelli");
  await p.ok("engelle", p.api.put("/api/admin/negative-policy", { cash: "block" }));
  try {
    const r = await p.ham(C, { kind: "out", amount: 5000000, date: "2026-10-16", expense: true, expenseCode: "rent" });
    return `${r.status} · ${(await p.kart(C)).entries.length} hareket`;
  } finally {
    await p.ok("uyar", p.api.put("/api/admin/negative-policy", { cash: "warn" }));
  }
});

// ---------- X. DEĞİŞMEZ komşular ----------
await hucre("X1", "DEĞİŞMEZ: işaretsiz ödeme", "bakiye 9.000 · karşılık yok · kalem cari 9.000 (16.10) · Gecikmiş 9.000", async () => {
  const C = await p.cari("İşaretsiz");
  await p.ode(C, 9000, "2026-10-16");
  return `${await ozet(C)} · kalem ${await p.kalemler(C)} · Gecikmiş ${await kartGecikmis(C)}`;
});
await hucre("X2", "DEĞİŞMEZ: tedarikçi avansı, sonra gelen alış 4.000 avanstan düşer", "bakiye 5.000 · fatura kalan 0 · kalem cari 5.000 (16.10)", async () => {
  const C = await p.cari("Tedarikçi Avansı", "supplier");
  await p.ode(C, 9000, "2026-10-16");
  const f = await p.alis(C, 4000, "2026-10-20");
  return `bakiye ${await p.bakiye(C)} · fatura kalan ${await p.faturaKalan(f)} · kalem ${await p.kalemler(C)}`;
});
await hucre("X3", "DEĞİŞMEZ: faturaya bağlı ödeme (iki faturadan yenisi seçili)", "bakiye -1.000 · eski 1.000 · yeni 0", async () => {
  // Alış 4.000 (01.10) + 2.000 (05.10); ödeme 5.000 yenisine bağlı → yeni kapanır, 3.000 fazla. fazlası (formun yardım cümlesi) vadesi en önce gelen açık borca gider: 4.000 − 3.000 = 1.000. 6.000 − 5.000 = 1.000 borcumuz.
  const C = await p.cari("Bağlı Ödeme", "supplier");
  const f1 = await p.alis(C, 4000, "2026-10-01");
  const f2 = await p.alis(C, 2000, "2026-10-05");
  await p.ode(C, 5000, "2026-10-16", { invoiceId: f2 });
  return `bakiye ${await p.bakiye(C)} · eski ${await p.faturaKalan(f1)} · yeni ${await p.faturaKalan(f2)}`;
});
await hucre("X4", "DEĞİŞMEZ: ekstrenin yürüyen bakiyesi", "-3.000 → 6.000 → 4.000", async () => {
  const C = await p.cari("Ekstre Bakiyesi");
  await p.alacak(C, 3000, "2026-10-01");
  await p.ode(C, 9000, "2026-10-16");
  await p.yaz(C, "in", 2000, "2026-10-20");
  return (await p.kart(C)).ledger.map(l => tl(kurus(l.balance))).join(" → ");
});

// ---------- H. Dönem Kilidi 31.10 ----------
const once = { cift: await bolunmus("Kilitli Çift"), eski: await p.cari("Kilitli Avans"), yeni: await p.cari("Açık Avans"), cek: await p.cari("Kasım Çeki", "supplier"), musteri: await p.cari("Kasım Müşterisi", "customer") };
await p.ode(once.eski, 4000, "2026-10-10");
await p.ode(once.yeni, 2500, "2026-11-05");
await p.cek(once.cek, 1500, "2026-11-05");
await p.ode(once.musteri, 700, "2026-11-05");
const secilen = [await p.cikis(once.eski), await p.cikis(once.yeni), await p.cikis(once.cek), await p.cikis(once.musteri)];
await p.kilit("2026-10-31");
await hucre("H1", "toplu: kilitli 4.000, açık 2.500, çek 1.500, müşteri 700", "yazılan 1 / 2.500 · yazılamayan cheque,customer,locked · bakiyeler 4.000 0 1.500 700", async () => {
  // Kilidi aşan 6.500; çeki yazan 4.000; müşteriyi yazan 3.200.
  const r = await p.ok("yaz", p.karsiliginiYaz(secilen));
  const bakiyeler = [];
  for (const C of [once.eski, once.yeni, once.cek, once.musteri]) bakiyeler.push(await p.bakiye(C));
  return `yazılan ${r.written.length} / ${tl(kurus(r.total))} · yazılamayan ${r.skipped.map(s => s.code).sort().join()} · bakiyeler ${bakiyeler.join(" ")}`;
});
await hucre("H2", "kilit nedeni cümlesi", "Dönem kilitli (31.10.2026'ya kadar) — önce Dönem Kilidi'ni kaldırın", async () => (await p.ok("aday", p.aday(secilen[0]))).items[0]?.reason || "neden yok");
await hucre("H3", "kilitli dönemdeki çift düzeltilmez, silinmez; sayılar aynı", "409 / 409 · bakiye 0 · karşılık 9.000 (16.10)", async () => {
  const { C, id } = once.cift;
  return `${(await p.duzelt(C, id, { amount: "10000" })).status} / ${(await p.sil(C, id)).status} · ${await ozet(C)}`;
});
await hucre("H4", "DEĞİŞMEZ: kilitli güne ödeme (kutulu istek) yazılmaz, yarım çift kalmaz", "409 · 0 hareket", async () => {
  const C = await p.cari("Kilitli Güne");
  const r = await p.ham(C, { kind: "out", amount: 9000, date: "2026-10-16", expense: true, expenseCode: "rent" });
  return `${r.status} · ${(await p.kart(C)).entries.length} hareket`;
});
await hucre("H5", "kilit kalkınca eski kalem yazılır, ödemenin tarihiyle", "bakiye 0 · karşılık 4.000 (10.10)", async () => {
  await p.kilit("");
  await p.ok("yaz", p.karsiliginiYaz([secilen[0]]));
  return ozet(once.eski);
});
await p.kilit("").catch(() => null);
await hucre("H6", "DEĞİŞMEZ: Mutabakat Testi (bütün hücrelerden sonra)", "tamam", () => p.mutabakat());
await oh.ctx.close();

// ---------- K. Devir (31.12.2026; bugün 05.01.2027) ----------
const devir = await kok("test/fixtures/devir-d4b2-ortak.mjs");
const side = await boot({ now: devir.NOW });
try {
  const id = (await side.api.post("/api/companies", { name: "Devir Kabul", select: false })).data.company.id;
  const d = islem(side.api, side.store, url => devir.at(`/api/workspace/${url}`, id));
  await d.ok("kasa açılışı", d.api.post(d.w("cash/opening"), { amount: "50000", date: "2026-01-01" }));
  const E = await d.cari(EV);
  await d.gider(E, 9000, "2026-10-16");
  const F = await d.cari("Avanslı Kişi");
  await d.ode(F, 5000, "2026-10-20");
  const Z = await d.cari("Kapanmış Kişi");
  await d.alacak(Z, 700, "2026-10-01");
  await d.ode(Z, 700, "2026-10-16");
  const { preview, job } = await devir.takas(side.api, { company: id });
  const bildirim = JSON.stringify(preview.result || preview);
  await hucre("K1", "ön izlemede bilgi satırı: yalnız 20.10 tarihli 5.000", "başlık var · 5.000 var · 9.000 yok · devir done", () => {
    const parca = bildirim.match(/\{[^{}]*Karşılığı Girilmemiş Ödeme[^{}]*\}?/)?.[0] || "";
    return `başlık ${parca ? "var" : "yok"} · 5.000 ${/5\.000,00/.test(parca) ? "var" : "yok"} · 9.000 ${/9\.000,00/.test(parca) ? "var" : "yok"} · devir ${job.state}`;
  });
  await hucre("K2", "yeni yılda kapanmış çift gelmez; açık avans gelir", "çift 0 · 0 hareket ‖ avans 5.000 · 1 hareket", async () => {
    const [a, b] = [await d.kart(E), await d.kart(F)];
    return `çift ${tl(kurus(a.totals.balance))} · ${a.entries.length} hareket ‖ avans ${tl(kurus(b.totals.balance))} · ${b.entries.length} hareket`;
  });
  await hucre("K3", "devirli kalem: etiket, tarih aynı; hatırlatmaya sayılmaz, kart 5.000", "Verilen Avans (Karşılığı Girilmedi) 5.000 (20.10) · ileti 0 · kart 5.000", async () => {
    const { overdue } = (await d.ok("toplu ileti", d.api.post(d.w("whatsapp/targets"), { kind: "message", ids: [F] }))).recipients[0];
    return `${await d.kalemler(F, { etiket: true })} · ileti ${tl(kurus(overdue.amount))} · kart ${tl(kurus((await d.kart(F)).totals.overdueDebt))}`;
  });
  await hucre("K4", "devirden sonra karşılık yazılmaz", "devir: Bu ödeme devredilen yılın kaydı: karşılığını o yıla yazmak için Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi kullanın; bu yılın gideriyse Alacak Yaz ile girin.", async () => {
    const satir = (await d.ok("aday", d.aday((await d.kart(F)).entries[0].id))).items[0];
    return satir ? `${satir.code}: ${satir.reason}` : "listede yok";
  });
  await hucre("K6", "DEĞİŞMEZ: borcu ödenip kapanmış cari yeni yıla hareket taşımaz", "0 · 0 hareket", async () => `${await d.bakiye(Z)} · ${(await d.kart(Z)).entries.length} hareket`);
  await hucre("K5", "DEĞİŞMEZ: devirden sonra bakiye ve Mutabakat Testi", "5.000 · tamam", async () => `${await d.bakiye(F)} · ${await d.mutabakat()}`);
} finally {
  await side.server.close();
}
process.exit(bitir());
