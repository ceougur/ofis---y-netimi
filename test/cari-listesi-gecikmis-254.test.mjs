// 2.5.4 — "Cari Listesi ve Bakiyeler" raporunun Gecikmiş Borç sütunu ve raporların "Gecikmiş Borcu Olanlar" süzgeci = cari kartındaki Gecikmiş Borç (iş listesi D
// BM-254-GECIKMIS-TEK-AD; kullanıcı 23.12.2026, AYNEN: "BU ÇÖZÜLDÜMÜ? NEYMİŞ SORUN?"). 2.5.3'te sütun "Geciken" adıyla yalnız taksit kartına yazılan tahsilata bakıyordu: Taksit
// Dışı Tahsilat'la kapanan taksit geciken görünüyor, vadesi geçen fatura ve borç kaydı hiç görünmüyor, şüpheliye alınan pay geciken sayılıyordu.
// Beklenen sayılar ELLE (ders 5) ve ayırt edici (ders 59): her cari, eski hesabın BAŞKA sayı verdiği bir durumdur (HESAP'ta "eski"). Sahte durağan saat (ders 13).
// Önceki kodda (71c647f21; raporun kodu 2.5.3 ile aynı) beklenen nedenle kırmızı: Deniz 600, Derya 300, Fatih / Selin / Burak / Pelin boş, Nil 600.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";

const TODAY = "2026-10-20";
const gun = fark => new Date(Date.parse(`${TODAY}T00:00:00Z`) + fark * 86_400_000).toISOString().slice(0, 10);
const unwrap = res => ({ status: res.status, data: res.data && typeof res.data === "object" && "ok" in res.data ? (res.data.ok ? res.data.data : res.data) : res.data });
/** Rapor hücresi ("1.100,00 TL", boş ya da Excel sayısı) → TL. */
const tl = cell => (typeof cell === "number" ? cell : Number(String(cell ?? "").replace(/[^\d,-]/g, "").replace(",", ".")) || 0);

// Carinin bugünkü gecikmiş borcu, elle.
const HESAP = {
  Deniz: 300, //  kart 3 × 300 (vade −40, −10, +21); 300 Taksit Dışı Tahsilat 1. taksiti kapattı → kalan 2. taksit.              eski: 600
  Derya: 0, //    kart 3 × 300 (vade −10, +21, +51); 300 Taksit Dışı Tahsilat vadesi geçen tek taksiti kapattı.                  eski: 300 (günlük yürüyüşte görülen)
  Nil: 400, //    kart 2 × 300 (vade −40, −10), 200'ü şüpheli alacakta → 600 − 200.                                             eski: 600
  Fatih: 600, //  açık fatura 600, vadesi −20.                                                                                   eski: boş
  Selin: 500, //  açık fatura 800, vadesi −20, 300'ü şüpheli alacakta → 800 − 300.                                               eski: boş
  Burak: 250, //  vadesi yazılmamış borç kaydı 250 (−3): ertesi gün gecikmiş sayılır.                                            eski: boş
  Pelin: 120, //  pasif cari, açık fatura 120, vadesi −30 (rapor aktif ve pasif carileri listeler).                              eski: boş
  Can: 0, //      açık fatura 700, vadesi +15.
  Toptancı: 0, // tedarikçi: vadesi geçmiş alış faturası 1.000 bizim borcumuzdur, carinin gecikmişi değildir.
};
const TOPLAM = 2170; // 300 + 400 + 600 + 500 + 250 + 120
const GECIKENLER = Object.keys(HESAP).filter(ad => HESAP[ad] > 0).sort();

describe("2.5.4 — Cari Listesi ve Bakiyeler: Gecikmiş Borç = cari kartı", () => {
  let server;
  let admin;
  const ids = {};
  const kartlar = {};
  const must = async (ad, istek) => {
    const res = unwrap(await istek);
    assert.equal(res.status, 200, `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    return res.data;
  };
  const oku = (ad, url) => must(ad, admin.get(`/api/workspace/${url}`));
  const yaz = (ad, url, body) => must(ad, admin.post(`/api/workspace/${url}`, body));
  const rapor = (id, sorgu = "") => oku(`${id} ${sorgu}`, `report-center/${id}?preset=all${sorgu}`);
  const adlar = satirlar => satirlar.map(satir => satir[1]).sort();

  before(async () => {
    server = await startTestServer({ now: { time: `${TODAY}T12:00:00+03:00`, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    admin = await loginAdmin(server);
    await yaz("banka kurulumu", "bank/setup/dismiss", {});
    const hizmet = await yaz("hizmet", "stock", { kind: "service", code: "HZM-G254", name: "Hizmet", unit: "Adet", salePrice: "100" });
    let sira = 0;
    const cari = async (ad, type = "customer") => (ids[ad] = (await yaz(`cari ${ad}`, "accounts", { name: ad, type, registeredOn: gun(-300), phone: `0500 111 22 ${String((sira += 1)).padStart(2, "0")}` })).id);
    const fatura = (ad, tutar, tarih, dueDate, scenario = "service_sale") =>
      yaz(`fatura ${ad}`, "invoices", { scenario, accountId: ids[ad], issueDate: tarih, ...(scenario === "service_sale" ? {} : { number: `T-${ad}` }), lines: [scenario === "service_sale" ? { itemId: hizmet.id, qty: 1, unitPrice: String(tutar), vatRate: 0 } : { name: "Kira", expenseCode: "rent", qty: 1, unitPrice: String(tutar), vatRate: 0 }], payment: { rest: "open", dueDate } });
    const kart = async (ad, adet, firstDue) => (kartlar[ad] = (await yaz(`kart ${ad}`, "plans", { name: ad, registeredOn: gun(-60), total: String(adet * 300), accountId: ids[ad], mode: "auto", count: String(adet), firstDue, everyMonths: "1" })).id);
    const taksitDisi = (ad, tutar) => yaz(`Taksit Dışı Tahsilat ${ad}`, `accounts/${ids[ad]}/entries`, { kind: "in", amount: String(tutar), date: gun(-5), method: "cash" });
    const supheli = (ad, tutar) => yaz(`şüpheli ${ad}`, `accounts/${ids[ad]}/doubtful`, { amount: String(tutar), date: gun(-2), reason: "other" });

    for (const ad of Object.keys(HESAP)) await cari(ad, ad === "Toptancı" ? "supplier" : "customer");
    // Fatura numarası tarih sırasıyla (VUK): en eskisi önce.
    await fatura("Pelin", 120, gun(-60), gun(-30));
    await fatura("Fatih", 600, gun(-50), gun(-20));
    await fatura("Selin", 800, gun(-50), gun(-20));
    await fatura("Can", 700, gun(-10), gun(15));
    await fatura("Toptancı", 1000, gun(-50), gun(-20), "expense_purchase");
    await kart("Deniz", 3, "2026-09-10");
    await kart("Derya", 3, "2026-10-10");
    await kart("Nil", 2, "2026-09-10");
    await taksitDisi("Deniz", 300);
    await taksitDisi("Derya", 300);
    await yaz("borç kaydı", `accounts/${ids.Burak}/entries`, { kind: "debt", amount: "250", date: gun(-3), note: "vadesiz borç" });
    await supheli("Nil", 200);
    await supheli("Selin", 300);
    await must("Pelin pasif", admin.put(`/api/workspace/accounts/${ids.Pelin}`, { status: "passive" }));
  });
  after(async () => server?.close());

  it("satır satır: raporun Gecikmiş Borç'u = elle hesap = cari kartı = Cari ekranının satırı", async () => {
    const data = await rapor("cari-listesi");
    const liste = (await oku("Cari ekranı", "accounts?status=all&limit=500")).accounts;
    const gorulen = Object.fromEntries(data.rows.map(satir => [satir[1], tl(satir.at(-1))]));
    assert.deepEqual(gorulen, HESAP);
    for (const [ad, beklenen] of Object.entries(HESAP)) {
      assert.equal((await oku(`kart ${ad}`, `accounts/${ids[ad]}`)).totals.overdueDebt, beklenen, `${ad}: cari kartı`);
      assert.equal(liste.find(satir => satir.id === ids[ad]).overdue, beklenen, `${ad}: Cari ekranı`);
      if (!beklenen) assert.equal(data.rows.find(satir => satir[1] === ad).at(-1), "", `${ad}: gecikmişi olmayanın hücresi boş`);
    }
  });

  it("ad: sütun, özet ve açıklama 'Gecikmiş Borç'; eski ad hiçbir yerde kalmadı", async () => {
    const data = await rapor("cari-listesi", "&side=overdue");
    assert.equal(data.headers.at(-1), "Gecikmiş Borç");
    assert.ok(data.summary.some(([ad]) => ad === "Gecikmiş Borç"), JSON.stringify(data.summary));
    assert.match(data.subtitle, /Gecikmiş borcu olanlar/);
    const katalog = (await oku("katalog", "report-center")).reports.find(satir => satir.id === "cari-listesi");
    assert.match(katalog.description, /gecikmiş borç/);
    assert.doesNotMatch(JSON.stringify([data.headers, data.summary, data.subtitle, katalog]), /[Gg]eciken/);
  });

  it("'Gecikmiş Borcu Olanlar' süzgeci: Cari Listesi ve Cari Mizanı (iki yol) = Cari ekranının süzgeci", async () => {
    assert.deepEqual(adlar((await rapor("cari-listesi", "&side=overdue")).rows), GECIKENLER, "Cari Listesi ve Bakiyeler");
    assert.deepEqual(adlar((await rapor("mizan", "&side=overdue")).rows), GECIKENLER, "Rapor Merkezi › Cari Mizanı");
    assert.deepEqual((await oku("Cari Mizanı sekmesi", "overview/mizan?preset=all&side=overdue")).rows.map(satir => satir.name).sort(), GECIKENLER, "Raporlar › Cari Mizanı ve Ekstresi");
    assert.deepEqual((await oku("Cari ekranı", "accounts?status=all&balance=overdue&limit=500")).accounts.map(satir => satir.name).sort(), GECIKENLER, "Cari ekranı");
    // Tür süzgeciyle birlikte: tedarikçilerde gecikmiş borcu olan yok.
    assert.deepEqual((await rapor("cari-listesi", "&side=overdue&type=supplier")).rows, []);
  });

  it("toplam: raporun özeti = Anlık Durum = Birleşik Rapor (2.170,00)", async () => {
    const ozet = Object.fromEntries((await rapor("cari-listesi")).summary);
    assert.equal(tl(ozet["Gecikmiş Borç"]), TOPLAM);
    assert.equal((await oku("Anlık Durum", "overview")).receivable.overdue, TOPLAM);
    const birlesik = await must("Birleşik Rapor", admin.get("/api/companies/report"));
    const kolon = birlesik.headers.indexOf("Gecikmiş Borç");
    assert.ok(kolon > 0, `Birleşik Rapor'un sütunu: ${birlesik.headers.join(" | ")}`);
    assert.equal(birlesik.totals[kolon], TOPLAM);
  });

  it("PDF ve Excel ekranla aynı: ad, satırlar ve toplam", async () => {
    const excel = xlsxRows((await admin.raw("GET", "/api/workspace/report-center/cari-listesi/xlsx?preset=all")).buffer);
    const baslik = excel.find(satir => satir.includes("Cari No"));
    const kolon = baslik.indexOf("Gecikmiş Borç");
    assert.ok(kolon > 0, `Excel başlığı: ${baslik.join(" | ")}`);
    assert.deepEqual(Object.fromEntries(excel.filter(satir => satir[1] in HESAP).map(satir => [satir[1], tl(satir[kolon])])), HESAP);
    const pdf = pdfText((await admin.raw("GET", "/api/workspace/report-center/cari-listesi/pdf?preset=all")).buffer).replace(/\s+/g, " ");
    assert.match(pdf, /Gecikmiş Borç/);
    assert.match(pdf, /2\.170,00/);
    assert.doesNotMatch(pdf, /Geciken/);
  });

  it("kalan taksit karttan ödenince cari süzgeçten çıkar, toplam o kadar azalır", async () => {
    await yaz("karttan tahsilat", `plans/${kartlar.Deniz}/entries`, { kind: "in", amount: "300", date: TODAY, method: "cash" });
    const data = await rapor("cari-listesi", "&side=overdue");
    assert.deepEqual(adlar(data.rows), GECIKENLER.filter(ad => ad !== "Deniz"));
    assert.equal(tl(Object.fromEntries(data.summary)["Gecikmiş Borç"]), TOPLAM - 300);
  });
});
