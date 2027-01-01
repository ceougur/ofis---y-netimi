// 2.5.8 EKRANDAN — taksit kartı: çekte Taksite Say › Hayır (ET-28), Yeni Borç'un Borç Tarihi (S-258-8), Taksit İndirimi (S-258-7). Saat AKAR, bugün 05.11.2026; sayılar ekrandan ve veri tabanından okunur.
// DERS 59: "boş seçimi hep gönder" kapalı kartın çekinde, "hiç gönderme" Hayır ve cari değiştirme satırlarında; "kutunun adını hep Borç Tarihi yap" Mevcut Borç seçilince; "Toplam'ı da düşür" 12.000 satırında;
// "nedeni sormadan kaydet" Vazgeç satırında düşer. Çalıştırma: node test/e2e/senaryo-kart-258.mjs
import "../fixtures/surec-saati-sabah.mjs";
import { BUGUN, MODAL, UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-kart-258", { akan: true });
const { api, must, ok, esit, adim, shot, store } = o;
const para = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value).replace(/\s/g, " ");
const kartAc = async (C, name, total, count, firstDue, ek = {}) => (await must(`kart ${name}`, api.post(`${W}/plans`, { name, accountId: C, registeredOn: BUGUN, total: String(total), mode: "auto", count, firstDue, ...ek }))).id;
const cekYaz = async (C, planId, serialNo) => (await must("çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", serialNo, amount: "100", dueDate: "2027-01-10", issueDate: BUGUN, accountId: C, bank: "Deneme", planId }))).id;
const kalan = async id => (await must("kart", api.get(`${W}/plans/${id}`))).totals.remaining;
const cekinKarti = id => store.get("SELECT plan_id AS id FROM cheques WHERE id = ?", id).id || "";

const ali = await o.cari("Ali Kaya", "customer");
const zeynep = await o.cari("Zeynep Ak", "customer");
const [A, B, D] = [await kartAc(ali, "Aralık Kartı", 300, 1, "2026-12-01"), await kartAc(ali, "Mart Kartı", 300, 1, "2027-03-01"), await kartAc(zeynep, "Kapanan Kart", 300, 1, "2027-04-01")];
await kartAc(zeynep, "Açık Kart", 300, 1, "2027-05-01");
const [c1, c2, c3, c4] = [await cekYaz(ali, B, "C-1"), await cekYaz(ali, B, "C-2"), await cekYaz(zeynep, D, "C-3"), await cekYaz(ali, B, "C-4")];
await must("kapat", api.put(`${W}/plans/${D}`, { status: "closed" }));
const fatura = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: ali, issueDate: BUGUN, lines: [{ name: "Hizmet", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 0 }], payment: { rest: "open", dueDate: "2027-06-01" } }));
const veli = await o.cari("Veli Demir", "customer");
const eski = await o.cari("Eski Müşteri", "customer", { registeredOn: "2026-01-10" });
await must("borç", api.post(`${W}/accounts/${eski}/entries`, { kind: "debt", amount: "900", date: "2026-10-01" }));
const [ayse, mehmet] = [await o.cari("Ayşe Yılmaz", "customer"), await o.cari("Mehmet Can", "customer")];
const K = await kartAc(ayse, "Ayşe Yılmaz", 12000, 6, "2026-12-05");
await must("tahsilat", api.post(`${W}/plans/${K}/entries`, { kind: "in", amount: "2000", method: "cash", date: BUGUN }));
await must("borç", api.post(`${W}/accounts/${mehmet}/entries`, { kind: "debt", amount: "12000", date: "2026-10-01", dueDate: "2026-10-15" }));
const M = await kartAc(mehmet, "Mehmet Can", 12000, 6, "2026-12-05", { registeredOn: "2026-10-01", coversBalance: true });
await must("tahsilat", api.post(`${W}/plans/${M}/entries`, { kind: "in", amount: "2000", method: "cash", date: BUGUN }));

try {
  const page = await o.giris();
  await page.setViewportSize({ width: 1366, height: 768 });
  const PLAN = `${MODAL} .hof-plans-kpis`;
  const ac = async id => {
    await o.kapat();
    await page.evaluate(value => void window.HOF.plans.open(value), id);
    await page.waitForSelector(PLAN);
    await page.waitForTimeout(400);
  };
  const kutular = () => page.$$eval(`${PLAN} > div`, nodes => nodes.map(node => [node.querySelector("span").innerText.split("·")[0].trim(), node.querySelector("strong").innerText.replace(/\s/g, " ").trim()]));
  const satirlar = () => page.$$eval(`${MODAL} .hof-plan-items tbody tr`, rows => rows.map(row => row.children[4].innerText.replace(/\s+/g, " ").trim()));
  const act = async ad => {
    await page.click(`${UST} [data-act="${ad}"]`);
    await page.waitForSelector(`${UST} form`);
    await page.waitForTimeout(350);
  };
  const cekDuzenle = async id => {
    await o.kapat();
    await page.evaluate(value => void window.HOF.cheques.open({ id: value }), id);
    await page.locator(`${UST} button`, { hasText: "Düzenle" }).first().click();
    await page.waitForSelector(`${UST} form [name="amount"]`);
    await page.waitForTimeout(700); // carinin kartları okunur
  };
  const baslik = () => o.metin(`${UST} h2, ${UST} h3`);

  await adim("1 Çek: dokunmadan kaydet → bağ durur; Taksite Say › Hayır → bağ kalkar", async () => {
    await cekDuzenle(c1);
    esit(await o.deger("planId"), B, "Taksite Say dolu gelir");
    await o.kaydet();
    esit([cekinKarti(c1), await kalan(A), await kalan(B)], [B, 300, 0], "çek Mart Kartı'nda; Aralık 300, Mart 0 (üç çek)");
    await cekDuzenle(c1);
    await page.selectOption(`${UST} [name="planId"]`, "");
    await shot("1-cek-hayir");
    await o.kaydet();
    esit([cekinKarti(c1), await kalan(A), await kalan(B)], ["", 200, 100], "bağ kalktı: çek sıradaki borcu (Aralık) kapattı");
  });
  await adim("2 Çek: cari değiştirilince ve Kapatılacak Fatura seçilince kart bağı kalkar", async () => {
    await cekDuzenle(c2);
    await page.fill(`${UST} .hof-acc-picker input[type="text"], ${UST} .hof-acc-picker input[type="search"]`, "Veli");
    await page.waitForSelector(`${UST} .hof-acc-picker li[data-id="${veli}"]`);
    await page.dispatchEvent(`${UST} .hof-acc-picker li[data-id="${veli}"]`, "mousedown");
    await page.waitForTimeout(600);
    await o.kaydet();
    const cek = store.get("SELECT account_id AS cari, plan_id AS kart FROM cheques WHERE id = ?", c2);
    esit([cek.cari, cek.kart || ""], [veli, ""], "çek yeni caride, kart bağı yok");
    await cekDuzenle(c4);
    await page.selectOption(`${UST} [name="invoiceId"]`, fatura.id);
    esit(await o.deger("planId"), "", "fatura seçilince Taksite Say Hayır olur");
    await o.kaydet();
    esit(cekinKarti(c4), "", "kart bağı kalktı");
  });
  await adim("3 Çek: kartı kapatılmış çek düzenlenince bağ durur", async () => {
    await cekDuzenle(c3);
    await o.doldur("bank", "Ziraat");
    await o.kaydet();
    esit([cekinKarti(c3), store.get("SELECT bank FROM cheques WHERE id = ?", c3).bank], [D, "Ziraat"], "çekin kartı ve yeni bankası");
  });

  await adim("4 Eski müşteriye yeni taksit: Yeni Borç'ta Borç Tarihi bugün, Mevcut Borç'ta Kayıt Tarihi", async () => {
    await o.kart(eski);
    await page.evaluate(([id]) => void window.HOF.plans.openNew({ accountId: id, accountName: "Eski Müşteri", name: "Eski Müşteri", registeredOn: "2026-01-10", balance: 900 }), [eski]);
    await page.waitForSelector(`${UST} [name="source"]`);
    await page.waitForTimeout(700);
    const tarih = async () => [(await page.$eval(`${UST} [name="registeredOn"]`, node => node.closest(".hof-field").querySelector("span").innerText)).replace(/\s*\*\s*/, ""), await o.deger("registeredOn")];
    await page.selectOption(`${UST} [name="source"]`, "balance");
    esit(await tarih(), ["Kayıt Tarihi", "2026-01-10"], "Mevcut Borç");
    await page.selectOption(`${UST} [name="source"]`, "new");
    esit(await tarih(), ["Borç Tarihi", BUGUN], "Yeni Borç");
    await shot("4-borc-tarihi");
    await o.doldur("total", "6000");
    await o.doldur("count", "3");
    await o.tarih("firstDue", "2027-02-01");
    await o.kaydet();
    esit(store.all("SELECT registered_on AS d, total FROM plans WHERE account_id = ?", eski).map(row => [row.d, row.total]), [[BUGUN, 6000]], "borç bugüne yazıldı");
  });

  await adim("5 İndirim: pencere, Vazgeç, eşit bölme", async () => {
    await ac(K);
    await shot("5a-kart-once");
    await act("discount");
    esit(await baslik(), "Taksit İndirimi", "pencere");
    await o.doldur("amount", "1.200");
    const ipucu = () => page.$eval(`${UST} [name="spread"]`, node => node.closest(".hof-field").querySelector("small").innerText.replace(/\s/g, " "));
    esit(await ipucu(), `5 taksit, her biri ${para(1760)}. Kalan ${para(8800)} olur.`, "eşit bölünce");
    await shot("5b-pencere");
    await page.selectOption(`${UST} [name="spread"]`, "last");
    esit(await ipucu(), `Son taksit ${para(800)} olur. Kalan ${para(8800)} olur.`, "son taksitten");
    await page.click(`${UST} [data-cancel]`);
    await page.waitForTimeout(300);
    esit(await kalan(K), 10000, "Vazgeç: hiçbir şey yazılmadı");
    await act("discount");
    await o.doldur("amount", "10.001");
    ok((await ipucu()).includes("büyük olamaz"), "kalandan büyük indirim yazarken söylenir");
    await o.doldur("amount", "1.200");
    esit((await o.kaydet()).includes("1.200,00 TL indirim yazıldı. Kalan 8.800,00 TL."), true, "bildirim");
    esit(await kutular(), [["Toplam Tutar", para(12000)], ["Tahsil Edilen", para(2000)], ["İndirim", para(1200)], ["Kalan", para(8800)], ["Geciken", para(0)]], "kutular");
    esit(await satirlar(), [para(0), ...Array(5).fill(para(1760))], "taksitlerin kalanı");
    esit([await o.bakiye(ayse), o.satirlar(ayse).at(-1)], [8800, `credit 1200 ${BUGUN}`], "müşterinin borcu ve tek satır");
    await shot("5c-kart-sonra");
    const [indirim, komsu] = await page.$$eval(`${PLAN} > div`, nodes => [nodes[2], nodes[1]].map(node => ["strong", "span"].map(ad => { const s = getComputedStyle(node.querySelector(ad)); return [s.fontFamily, s.fontSize, s.fontWeight].join("|"); }).concat(Math.round(node.getBoundingClientRect().height))));
    esit(indirim, komsu, "İndirim kutusu komşusuyla aynı yazı ve boyda");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await shot("5d-kart-390");
    ok(await page.$eval(PLAN, node => node.scrollWidth <= node.clientWidth + 1), "390 genişlikte kutular taşmaz");
    await act("discount");
    await shot("5e-pencere-390");
    await page.click(`${UST} [data-cancel]`);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.waitForTimeout(300);
  });
  await adim("6 Tahsilat penceresi indirimli taksiti önerir", async () => {
    await act("pay");
    esit(await o.deger("amount"), "1.760,00", "öneri");
    ok((await o.metin(UST)).replace(/\s/g, " ").includes(`Kalan ${para(8800)}`), "sınır 8.800");
    await o.kaydet();
    esit(await satirlar(), [para(0), para(0), ...Array(4).fill(para(1760))], "2. taksit bitti");
    esit([await kalan(K), await o.bakiye(ayse)], [7040, 7040], "kart = müşterinin borcu");
  });
  await adim("7 Düzenle'de Toplam düşürülünce nedeni sorulur (Mevcut Borç kartı)", async () => {
    await ac(M);
    await act("edit");
    await o.kaydet();
    esit(store.get("SELECT total FROM plans WHERE id = ?", M).total, 12000, "dokunmadan kaydet: soru yok, Toplam aynı");
    await act("edit");
    await o.doldur("total", "10.800");
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForSelector(`${UST} [name="reason"]`);
    await page.waitForTimeout(300);
    esit([await baslik(), await o.deger("amount"), await page.$$eval(`${UST} [name="reason"] option`, nodes => nodes.map(node => node.label))], ["Taksit İndirimi", "1.200,00", ["İndirim Yaptım", "Tutarı Yanlış Yazmıştım"]], "soru");
    await shot("7-neden");
    await page.click(`${UST} [data-cancel]`);
    await page.waitForTimeout(500);
    esit([await o.deger("total"), store.get("SELECT total FROM plans WHERE id = ?", M).total, await kalan(M)], ["10.800", 12000, 10000], "Vazgeç: Düzenle açık kaldı, hiçbir şey yazılmadı");
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForSelector(`${UST} [name="reason"]`);
    await page.selectOption(`${UST} [name="spread"]`, "last");
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForFunction(ad => document.querySelector(ad)?.innerText.includes("İndirim"), PLAN);
    await page.waitForTimeout(400);
    esit(await satirlar(), [para(0), ...Array(4).fill(para(2000)), para(800)], "son taksitten düştü");
    esit([store.get("SELECT total FROM plans WHERE id = ?", M).total, await kalan(M), await o.bakiye(mehmet)], [12000, 8800, 8800], "Toplam 12.000, Kalan = müşterinin borcu");
    esit((await must("cari", api.get(`${W}/accounts/${mehmet}`))).totals.overdueDebt, 0, "Gecikmiş Borç");
  });
  await adim("8 Otomatik Dağıt indirimi yeni taksitlere taşır; Tutarı Yanlış Yazmıştım Toplam'ı düşürür", async () => {
    await act("distribute");
    await o.doldur("count", "12");
    await o.kaydet();
    esit(await satirlar(), [para(0), para(0), ...Array(9).fill(para(1000)), para(0)].map((x, i) => (i === 10 ? para(800) : x)), "12 taksit: son taksitlerden 1.200 (1.000 + 200)");
    await act("edit");
    await o.doldur("total", "11.900");
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForSelector(`${UST} [name="reason"]`);
    await page.selectOption(`${UST} [name="reason"]`, "typo");
    esit(await o.gorunur("amount"), false, "indirim kutuları gizlenir");
    ok((await o.metin(`${UST} form`)).includes("kart kendiliğinden küçülür"), "ne yapılacağı yazılı");
    await shot("8-yanlis-yazim");
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForFunction(([ad, metin]) => document.querySelector(ad)?.innerText.replace(/\s/g, " ").includes(metin), [PLAN, para(11900)]);
    esit(store.get("SELECT total FROM plans WHERE id = ?", M).total, 11900, "Toplam düştü");
  });
  await adim("9 İndirim satırı cari kartından silinir: taksitler eski hâline döner", async () => {
    const satir = store.get("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'credit'", ayse).id;
    await must("satır sil", api.del(`${W}/accounts/${ayse}/entries/${satir}`));
    await ac(K);
    esit((await kutular()).map(([ad]) => ad), ["Toplam Tutar", "Tahsil Edilen", "Kalan", "Geciken"], "İndirim kutusu yok");
    esit([await kalan(K), await o.bakiye(ayse)], [8240, 8240], "12.000 − 3.760");
  });
  await adim("10 Taksitli faturada indirim: faturanın açığı da düşer, kalan alınınca Ödendi", async () => {
    const hasan = await o.cari("Hasan Er", "customer");
    const f = (await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: hasan, issueDate: BUGUN, lines: [{ name: "Mobilya", qty: 1, unitPrice: 12000, discountRate: 0, vatRate: 0 }], payment: { rest: "installments", installments: { count: 6, firstDue: "2026-12-05", everyMonths: 1 } } }))).id;
    const F = (await must("fatura", api.get(`${W}/invoices/${f}`))).planId;
    const al = tutar => must("tahsilat", api.post(`${W}/plans/${F}/entries`, { kind: "in", amount: String(tutar), method: "cash", date: BUGUN }));
    await al(2000);
    await must("indirim", api.post(`${W}/plans/${F}/discount`, { amount: "1200", spread: "equal" }));
    const liste = async () => {
      await o.kapat();
      await page.evaluate(id => void window.HOF.invoices.forAccount({ id, name: "Hasan Er" }), hasan);
      await page.waitForSelector(`${UST} tr[data-inv="${f}"]`);
      return (await page.locator(`${UST} tr[data-inv="${f}"]`).innerText()).replace(/\s+/g, " ");
    };
    const pencere = async () => {
      await page.click(`${UST} tr[data-inv="${f}"]`);
      await page.waitForSelector(`${UST} .hof-inv-closers`);
      return (await o.metin(UST)).replace(/\s+/g, " ");
    };
    ok((await liste()).includes(para(8800)), "Faturalar satırında Kalan 8.800");
    let metin = await pencere();
    ok(metin.includes(`Kalan ${para(8800)}`) && metin.includes(`ödenen ${para(2000)}`), "pencerede Kalan 8.800, ödenen 2.000");
    ok(new RegExp(`Alacak Yaz ile Kapanan .*${para(1200).replace(/[.]/g, "\\.")}`, "i").test(metin), "Alacak Yaz ile Kapanan 1.200");
    await shot("10-fatura-indirimli");
    await al(8800);
    const satir = await liste();
    ok(/Ödendi/.test(satir) && !satir.includes(para(1200)), `Faturalar satırı Ödendi: ${satir}`);
    metin = await pencere();
    ok(metin.includes("Ödendi") && !/Vadesi Geçti|Taksitte/.test(metin), "pencerede Ödendi");
    await shot("10-fatura-odendi");
  });
  await adim("11 Taksitleri yazılmamış kartta İndirim pencere açmaz, ne yapılacağını söyler (S-258-91)", async () => {
    const can = await o.cari("Can Uz", "customer");
    await must("borç", api.post(`${W}/accounts/${can}/entries`, { kind: "debt", amount: "1200", date: "2026-10-01" }));
    const T = (await must("kart", api.post(`${W}/plans`, { name: "Can Uz", accountId: can, registeredOn: BUGUN, total: "1200", mode: "manual", coversBalance: true }))).id;
    await ac(T);
    await page.click(`${UST} [data-act="discount"]`);
    await page.waitForFunction(() => document.body.innerText.includes("Önce Otomatik Dağıt ya da + Taksit ile bölün, sonra indirimi yazın."));
    esit(await page.locator(`${UST} form [name="spread"]`).count(), 0, "indirim penceresi açılmadı");
    await shot("11-bolunmemis");
    await must("dağıt", api.post(`${W}/plans/${T}/distribute`, { count: 2, firstDue: "2026-12-05", everyMonths: 1 }));
    await ac(T);
    await act("discount");
    esit(await baslik(), "Taksit İndirimi", "bölününce pencere açılır");
    await o.kapat();
  });
} finally {
  await o.bitir();
}
