// 2.5.8 S-258-19 = A: Taksit Kartlarını Görme yetkisi olmayan kişi taksit kartının adını, tutarını ve sıradaki taksidi hiçbir yanıtta görmez; Bakiye, Gecikmiş Borç ve hareket satırlarının tutarı
// görünür. Yetkisi olanın yanıtı değişmez.
// "NASIL BOZULUR?": 1) yalnız ekranda gizlenir; 2) bilgi PDF / Excel sütununda, süzgeçte (kimin kartı var), aramada, toplamda, hata iletisinde, canlı olayda kalır; 3) kart adı cari adıyla aynıdır, ad
// yanlış yerden silinir; 4) yetkili kişinin yanıtı ya da iç hesap değişir (bakiye, gecikmiş, kart kırpma); 5) yalnız Görme kaldırılmıştır, Tahsilat ve Yönetim durur; 6) telefonun son özeti (ofis
// kapalıyken) eski kuralla hazırlanır; 7) yetki açık pencerede kaldırılır / geri verilir; 8) yarın yeni bir uç eklenir.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Uç listesi elle yazılsaydı yeni uç görülmezdi: liste yönlendirici kayıtlarından toplanır, çözülemeyen kayıt testi düşürür. Adı metinden arayıp silen kod "kart adı =
// cari adı" satırında ayrılır. Bütün taksit alanlarını silip bakiyeyi de değiştiren kod sayı karşılaştırmasında ayrılır.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { boot, must, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { saat } from "./fixtures/para-254-ortak.mjs";
import { KARTLAR, W, adresler, izleri, kisi, metin, sirketten, taksitVerisi, tara, yazmaTara } from "./fixtures/yetki-258-ortak.mjs";
import { createLogger } from "../server/lib/logger.mjs";
import { mobilOfis } from "./fixtures/yetki-258-mobil.mjs";

// Kararın dışında kalan yerler, nedeniyle.
const FINANS = [ // Finans Raporları yetkisi kart kart alacağı gösterir (2.5.7: Vade Takip ile aynı ölçü)
  "overview/ekstre", "overview/ekstre.pdf", "overview/ekstre.xlsx", "overview/nakit-akisi", "overview/nakit-akisi.pdf", "overview/nakit-akisi.xlsx", "overview/vade-takip", "overview/vade-takip.pdf", "overview/vade-takip.xlsx",
  "report-center/:id", "report-center/:id/pdf", "report-center/:id/xlsx",
].map(uc => `${W}/${uc}`).concat("/api/mobil"); // telefonda yalnız Raporlar
const SILINEN = ["/api/admin/trash"]; // Kayıt Silme yetkisi: silinen kartın adı ve toplamı Silinenler'de (neyi geri yükleyeceğini bilir)
const GECMIS = ["/api/admin/audit", "/api/admin/audit/export.xlsx", `${W}/state`, `${W}/report-center/:id`, `${W}/report-center/:id/pdf`, `${W}/report-center/:id/xlsx`]; // İşlem Geçmişi yetkisi: Değişiklik Geçmişi ve son işlemler
// Yetkisi olanda kart bilgisi taşıyan uçlar: tarama bunları görmüyorsa kördür.
const KARTLI = ["accounts", "accounts/:id", "accounts/:id/ekstre.pdf", "bank/accounts/:id", "cash", "cash.pdf", "cheques", "cheques/:id", "cheques/export.xlsx", "invoices/:id", "invoices/portfolio", "bank/legacy", "bank/events/:ref", "plans/taksitlendirilebilir", "plans", "plans/:id", "plans/liste.pdf", "dues", "cases/:key/plans", "cases/:key/activity"].map(uc => `${W}/${uc}`).concat("/api/mobil");
// Yöneticinin de 200 almadığı uçlar, nedeniyle: kart bilgisi orada bu testte okunmaz. Kimlik yanlış türden verilirse uç burada görünür ve test düşer.
const KAPALI = [
  "/api/admin/backups/:name", "/api/admin/backups/cloud", // yalnız yönetici; yedek dosyası (bulut yedeği kaldırıldı)
  "/api/admin/devir/geri-al/:id", "/api/admin/devir/geri-al/on-bilgi", "/api/admin/devir/geri-al/sonuc", "/api/admin/devir/preview/:id", "/api/admin/devir/preview/:id/report.pdf", "/api/admin/devir/preview/:id/report.xlsx",
  "/api/admin/devir/rapor", "/api/admin/devir/rapor.pdf", "/api/admin/devir/rapor.xlsx", // Finans Raporları yetkisi; devirden sonra (aşağıda gerçek devirle okunur)
  "/api/admin/devir/uygula-dene/:id", "/api/admin/devir/uygula/:id", "/api/admin/devir/yenile/:id", // yalnız yönetici; süren devir işi
  "/api/chat/conversations/:id/archive", // yazışmanın arşiv dosyası
  "/api/maliyet", // yalnız Duşakabin Üretimi sektörü
  `${W}/invoices/:id/resmi.pdf`, `${W}/invoices/:id/ubl.xml`, `${W}/invoices/inbox`, `${W}/invoices/inbox/:id`, `${W}/invoices/inbox/:id/belge.xml`, `${W}/invoices/ubl.zip`, // e-Belge (entegratör gerekir)
  `${W}/tax/vat-offset/sequential`, // önceki ayların mahsubu
  `${W}/whatsapp/batches/:id`, // Meta bağlantısı gerekir
];
const YALNIZ_GORME = ["plans.view"];
const HEPSI = ["plans.view", "plans.collect", "plans.manage"];

describe("Taksit Kartlarını Görme yetkisi olmayana kart bilgisi gitmez", { concurrency: false }, () => {
  let side;
  let api;
  let v;
  let liste;
  const roller = {};
  const s = saat("2026-11-01");
  before(async () => {
    side = await boot({ log: createLogger("silent"), now: s.now });
    api = side.api;
    v = await taksitVerisi(side, s);
    // Aynı adlı kart: adı cari adıyla aynı olduğunda cari adı yerinde kalır.
    v.adas = (await must("cari", api.post(`${W}/accounts`, { name: "Aynı Adlı", type: "customer" }))).id;
    v.adasKart = (await must("kart", api.post(`${W}/plans`, { name: "Aynı Adlı", registeredOn: "2026-11-06", total: "910", accountId: v.adas, mode: "auto", count: 2, firstDue: "2026-12-10" }))).id;
    v.raporlar = (await must("merkez", api.get(`${W}/report-center`))).reports.map(rapor => rapor.id);
    liste = adresler(side, v);
    const ac = async (ad, rol, grants) => { roller[ad] = await kisi(side.server, api, ad, rol, grants); };
    await ac("goren", "muhasebe", null);
    await ac("muhasebe-dar", "muhasebe", { remove: YALNIZ_GORME });
    await ac("muhasebe-raporsuz", "muhasebe", { remove: [...HEPSI, "overview.view"] });
    await ac("avukat-dar", "avukat", { remove: YALNIZ_GORME });
    await ac("avukat-gecmissiz", "avukat", { remove: [...HEPSI, "audit.view"], add: ["whatsapp.send"] });
    await ac("raporcu", "personel", { remove: YALNIZ_GORME, add: ["reports.view", "cash.view"] });
    await ac("personel-dar", "personel", { remove: YALNIZ_GORME });
  });
  after(() => side.server.close());
  const oku = (ad, url) => must(`${ad} ${url}`, roller[ad].client.get(encodeURI(url)));

  it("bütün GET uçları, bütün roller: kart adı, taksit tutarı ve açıklaması yalnız izinli yerlerde", { timeout: 300_000 }, async () => {
    const { okunan: acilan } = await tara(api, liste);
    assert.deepEqual(Object.keys(liste).filter(uc => !acilan.has(uc)), KAPALI, "her uç doğru kimlikle açılır; açılmayan adıyla yazılıdır");
    const goren = await tara(roller.goren.client, liste);
    assert.deepEqual(KARTLI.filter(uc => !goren.sizan.has(uc)), [], "yetkisi olanda kart görünür (taramanın gözü açık)");
    const izinli = { "muhasebe-dar": FINANS, "muhasebe-raporsuz": [], "avukat-dar": [...SILINEN, ...GECMIS], "avukat-gecmissiz": SILINEN, "personel-dar": [], raporcu: [] };
    for (const [ad, yerler] of Object.entries(izinli)) {
      const { sizan, okunan } = await tara(roller[ad].client, liste);
      assert.ok(okunan.size > 40, `${ad}: ${okunan.size} uç okundu`);
      assert.deepEqual([...sizan].filter(([uc]) => !yerler.includes(uc)), [], ad);
    }
  });

  it("raporlar: yalnız Banka Raporları yetkisi olan kart adını görmez; İşlem Geçmişi kendi yetkisiyle", async () => {
    const adli = async ad => {
      const out = [];
      for (const { id } of (await oku(ad, `${W}/report-center`)).reports) {
        const res = await roller[ad].client.raw("GET", `${W}/report-center/${id}/xlsx?preset=all&account=${v.hasan}`);
        if (res.status === 200 && izleri(metin(res)).length) out.push(id);
      }
      return out;
    };
    assert.deepEqual([await adli("avukat-gecmissiz"), await adli("avukat-dar")], [[], ["islem-gecmisi"]]);
    const satir = (await oku("avukat-dar", `${W}/report-center/taksit-banka-hareketleri?preset=all`)).rows;
    assert.deepEqual(satir.map(row => [row[2], row[3], row[7]]), [["", "Beşinci Kişi", "118,00 TL"], ["", "Hasan Çınar", "303,00 TL"], ["", "Beşinci Kişi", "119,00 TL"]], "satır, cari ve tutar kalır");
    assert.equal((await oku("muhasebe-dar", `${W}/report-center/taksit-banka-hareketleri?preset=all`)).rows[1][2], "GİZLİKART", "Finans Raporları yetkisi olan bugünkü gibi");
  });

  it("sayılar aynı: bakiye, Gecikmiş Borç, hareket satırlarının tutarı; satırların toplamı bakiyeyi tutar", async () => {
    const kalan = ({ planTotal, planRemaining, overdueInstallments, overdue, overdueCount, ...rest }) => rest;
    for (const cari of [v.hasan, v.fatma, v.ucuncu, v.dorduncu, v.besinci, v.altinci, v.yedinci, v.sekizinci, v.adas]) {
      const [tam, dar] = [await oku("goren", `${W}/accounts/${cari}`), await oku("personel-dar", `${W}/accounts/${cari}`)];
      assert.deepEqual(dar.totals, kalan(tam.totals));
      assert.deepEqual(dar.ledger.map(line => [line.id, line.date, line.label, line.debit, line.credit, line.balance]), tam.ledger.map(line => [line.id, line.date, line.label, line.debit, line.credit, line.balance]));
      assert.equal(Math.round(dar.ledger.reduce((sum, line) => sum + (line.debit - line.credit) * 100, 0)), Math.round(dar.totals.balance * 100));
      assert.deepEqual([dar.plans, dar.plansHidden, "plansHidden" in tam], [[], true, false]);
    }
    const [tam, dar] = [await oku("goren", `${W}/accounts`), await oku("personel-dar", `${W}/accounts`)];
    const satir = item => [item.id, item.name, item.debit, item.credit, item.balance, item.overdue, item.overdueCount];
    assert.deepEqual([dar.accounts.map(satir), dar.totals.balance, dar.totals.overdue, dar.total], [tam.accounts.map(satir), tam.totals.balance, tam.totals.overdue, tam.total]);
    assert.ok(tam.totals.planRemaining > 0 && !("planRemaining" in dar.totals), "sayfa toplamı da gitmez");
    assert.deepEqual(Object.keys(tam.accounts[0]).filter(key => !(key in dar.accounts[0])).sort(), ["activePlans", "next", "overdueInstallmentCount", "overdueInstallments", "planCount", "planOverdueCount", "planOwnRemaining", "planRemaining"]);
  });

  it("satırın açıklaması: ad gider, taksit sayısı kalır; kart adı cari adıyla aynıysa cari adı yerinde", async () => {
    const not = async (ad, cari) => (await oku(ad, `${W}/accounts/${cari}`)).ledger.filter(line => line.kind === "plan").map(line => line.note);
    assert.deepEqual(await not("goren", v.hasan), ["GİZLİKART · 2 taksit", "SAKLIKART · 2 taksit · 4.440,00 TL borç taksitlendirildi"]);
    assert.deepEqual(await not("personel-dar", v.hasan), ["2 taksit", "2 taksit"]);
    const indirim = async ad => (await oku(ad, `${W}/accounts/${v.sekizinci}`)).ledger.filter(line => line.credit).map(line => [line.note, line.credit]);
    assert.deepEqual([await indirim("goren"), await indirim("personel-dar")], [[["Taksit indirimi: İNDİRİMLİKART", 346]], [["Taksit indirimi", 346]]]);
    const adas = await oku("personel-dar", `${W}/accounts/${v.adas}`);
    assert.deepEqual([adas.name, adas.ledger.map(line => line.note)], ["Aynı Adlı", ["2 taksit"]]);
    const pdf = await roller["personel-dar"].client.raw("GET", `${W}/accounts/${v.adas}/ekstre.pdf`);
    assert.match(pdfText(pdf.buffer), /Cari Ekstre · Aynı Adlı/);
  });

  it("süzgeç, arama ve sütunlar: kimin kartı olduğu anlaşılmaz", async () => {
    const adlar = async (ad, ek) => (await oku(ad, `${W}/accounts${ek}`)).accounts.map(item => item.name);
    const hepsi = await adlar("personel-dar", "");
    assert.deepEqual([await adlar("personel-dar", "?plan=has"), await adlar("personel-dar", "?plan=none")], [hepsi, hepsi]);
    assert.ok((await adlar("goren", "?plan=none")).length < hepsi.length);
    const cek = async (ad, q) => (await oku(ad, `${W}/cheques?q=${q}`)).total;
    assert.deepEqual([await cek("goren", "gizlikar"), await cek("avukat-dar", "gizlikar"), await cek("avukat-dar", "77")], [1, 0, 1]);
    const basliklar = async (ad, url) => Object.values(xlsxSheets((await roller[ad].client.raw("GET", url)).buffer))[0].find(row => row.length > 5);
    const fark = async url => { const dar = await basliklar("avukat-dar", url); return (await basliklar("goren", url)).filter(ad => !dar.includes(ad)); };
    assert.deepEqual([await fark(`${W}/accounts/export.xlsx`), await fark(`${W}/accounts/group-summary.xlsx?period=thisMonth`), await fark(`${W}/cheques/export.xlsx`)], [["Taksitten Kalan"], ["Taksitlerden Kalan", "Geciken Taksit"], ["Taksit Kartı"]]);
    for (const url of [`${W}/accounts/liste.pdf`, `${W}/accounts/group-summary.pdf`, `${W}/accounts/${v.hasan}/ekstre.pdf`]) {
      const yazi = async ad => pdfText((await roller[ad].client.raw("GET", url)).buffer);
      assert.match(await yazi("goren"), /Taksit(ten|lerden) Kalan/, url);
      assert.doesNotMatch(await yazi("personel-dar"), /Taksit(ten|lerden) Kalan|Geciken Taksit/, url);
    }
    const grup = await oku("personel-dar", `${W}/accounts/group-summary`);
    assert.deepEqual([JSON.stringify(grup).includes("planRemaining"), JSON.stringify(grup).includes("lateInstallments"), grup.totals.overdue > 0], [false, false, true]);
  });

  it("fatura: kartın adı, tutarı ve ödeme planı gitmez; belgenin Kalan'ı ve durumu kalır; Düzenle'yi yapabilen planı alır", async () => {
    const [tam, dar, raporsuz] = [await oku("goren", `${W}/invoices/${v.satis}`), await oku("muhasebe-dar", `${W}/invoices/${v.satis}`), await oku("muhasebe-raporsuz", `${W}/invoices/${v.satis}`)];
    assert.equal(tam.plan.name, "ÖRTÜLÜKART");
    assert.deepEqual([dar.plan, dar.payment.installments], [{ status: "active" }, tam.payment.installments]);
    assert.deepEqual([raporsuz.plan, "installments" in raporsuz.payment], [{ status: "active" }, false]);
    for (const key of ["open", "paid", "payState", "payStateLabel", "dueDate"]) assert.equal(dar[key], tam[key], key);
    assert.match(tam.cancelNotice, /505,00 TL/);
    assert.match(dar.cancelNotice, /Taksit kartına alınan tahsilat iptalden sonra/);
  });

  it("faturayı içine almış kart: adı ve aldığı tutar gitmez, faturanın kartta olduğu kalır; iadenin kapattığı taksitin kart adı ve kapatılmış kartın adı gitmez", async () => {
    const [tam, dar] = [await oku("goren", `${W}/invoices/${v.kapsanan}`), await oku("muhasebe-dar", `${W}/invoices/${v.kapsanan}`)];
    assert.deepEqual([tam.inPlan, tam.inPlans.map(item => [item.name, item.amount]), tam.inCard], [4501, [["KAPSAYANKART", 4501]], undefined]);
    assert.deepEqual([dar.inCard, dar.inPlans, "inPlan" in dar, "ownOpen" in dar, "ownPayState" in dar, dar.open, dar.payState], [true, [], false, false, false, tam.open, tam.payState]);
    assert.match(tam.cancelNotice, /“KAPSAYANKART” taksit kartı iptalde kapanır; karta alınan 237,00 TL/);
    assert.match(dar.cancelNotice, /^Bu faturayı içine alan taksit kartı iptalde kapanır; karta alınan tahsilat carinin avansı olur/);
    const satir = async ad => (await oku(ad, `${W}/invoices`)).invoices.find(item => item.id === v.kapsanan);
    const [tamSatir, darSatir] = [await satir("goren"), await satir("muhasebe-dar")];
    assert.deepEqual([tamSatir.inPlan, "inPlan" in darSatir, "ownOpen" in darSatir, darSatir.inCard, darSatir.open], [4501, false, false, true, tamSatir.open]);
    const kapatan = async ad => (await oku(ad, `${W}/invoices/${v.iade}`)).closers.map(item => [item.label, item.note, item.amount]);
    assert.deepEqual([await kapatan("goren"), await kapatan("muhasebe-dar")], [[["Taksit Kartı · 1. taksit", "İADELİKART", 800]], [["Taksit Kartı · 1. taksit", "", 800]]]);
    // Mahsup Et'in yanıtı: görmeyende açık tutar gösterilen açıktır (farkı, karttaki pay olurdu).
    const mahsup = async ad => { const view = await oku(ad, `${W}/invoices/${v.kapsanan}/offsets`); return [view.open, view.suggest]; };
    assert.deepEqual([await mahsup("goren"), await mahsup("muhasebe-dar")], [[5274, 773], [773, 773]]);
    // Yetkili kişi kendi oturumunda iptali denerse kart adını, görmeyen adsız cümleyi okur; ikisinde de fatura durur.
    const iptal = async ad => { const res = await roller[ad].client.post(`${W}/invoices/${v.kilitliFatura}/cancel`, { reason: "deneme" }); return [res.status, res.error]; };
    assert.deepEqual([await iptal("goren"), await iptal("muhasebe-dar")], ["(“KİLİTLİKART”) ", ""].map(ad => [409, `Faturanın taksit kartı ${ad}kapatılmış ve 1 tahsilatı var; fatura iptal edilemez. Önce kartı Yeniden Aç ile açın.`]));
  });

  it("müşterinin belgesi basana göre değişmez: Fatura PDF'i ve toplu PDF yetkisiz kişide de aynı", async () => {
    for (const url of [`${W}/invoices/${v.satis}/fatura.pdf`, `${W}/invoices/toplu.pdf?ids=${v.satis},${v.kapsanan}`]) {
      const yazi = async ad => pdfText((await roller[ad].client.raw("GET", url)).buffer);
      const tam = await yazi("goren");
      assert.match(tam, /kalan 2 taksit \(ilk vade 06\.12\.2026\)/);
      for (const ad of ["muhasebe-dar", "muhasebe-raporsuz", "avukat-dar"]) assert.equal(await yazi(ad), tam, `${ad} ${url}`);
    }
  });

  it("bankada: hesabı atanmamış hareketin ve İşlem Kartı geçmişinin kart adı gitmez; hareket ve işlemi yapan kalır", async () => {
    const eski = async ad => (await oku(ad, `${W}/bank/legacy`)).rows.map(row => [row.partyName, row.amountMinor]);
    assert.deepEqual([await eski("goren"), await eski("muhasebe-dar")], [[["KAPSAYANKART", 11800]], [["", 11800]]]);
    const olay = side.db.prepare("SELECT event_id AS id FROM plan_entries WHERE amount = 303").get().id;
    const gecmis = async ad => (await oku(ad, `${W}/bank/events/${olay}`)).history;
    const [tam, dar] = [await gecmis("goren"), await gecmis("muhasebe-dar")];
    assert.equal(tam[0].payload.planName, "GİZLİKART");
    assert.deepEqual(dar, tam.map(row => ({ ...row, payload: {} })));
  });

  it("WhatsApp penceresi: görmeyenin hazırladığı ileti Cari Ekstre PDF'iyle aynı kurala uyar; görenin iletisi aynı", async () => {
    const alici = async (ad, kind) => {
      const { recipients, plansHidden } = await must(ad, roller[ad].client.post(`${W}/whatsapp/targets`, { ids: [v.hasan, v.besinci], kind, preset: "all" }));
      return { hasan: recipients.find(item => item.id === v.hasan), plansHidden, yazi: JSON.stringify(recipients) };
    };
    const tam = await alici("goren", "statement");
    assert.match(tam.hasan.statement, /GİZLİKART[\s\S]*Sıradaki taksit: \d\d\.\d\d\.\d{4}/);
    assert.deepEqual([Boolean(tam.hasan.next.dueDate), tam.plansHidden], [true, undefined]);
    for (const ad of ["muhasebe-dar", "avukat-gecmissiz", "personel-dar"]) for (const kind of ["statement", "message"]) {
      const dar = await alici(ad, kind);
      assert.deepEqual([izleri(dar.yazi), "next" in dar.hasan, dar.plansHidden, dar.hasan.balance, dar.hasan.overdue, dar.hasan.lastPayment], [[], false, true, tam.hasan.balance, tam.hasan.overdue, tam.hasan.lastPayment], `${ad} ${kind}`);
      if (kind === "statement") assert.equal(dar.hasan.statement, tam.hasan.statement.replace("GİZLİKART · ", "").replace("SAKLIKART · 2 taksit · 4.440,00 TL borç taksitlendirildi", "2 taksit").replace(/\nSıradaki taksit: .*/, ""), "yalnız kart adı ve sıradaki taksit çıkar");
    }
    // Yetkilinin gönderdiği iletinin metni cari kartının gönderim geçmişinde de görmeyene gitmez.
    await must("kayıt", roller.goren.client.post(`${W}/whatsapp/log`, { batchId: "b1", accountId: v.hasan, kind: "statement", phone: "905001112233", body: tam.hasan.statement, status: "sent" }));
    const gonderim = async ad => (await oku(ad, `${W}/whatsapp/history?accountId=${v.hasan}`)).map(row => [row.kind, row.status, row.body]);
    assert.deepEqual([await gonderim("goren"), await gonderim("personel-dar")], [[["statement", "sent", tam.hasan.statement]], [["statement", "sent", ""]]]);
  });

  it("yazma yanıtları ve hata iletileri: kart bilgisi taşımaz, kayıt doğru yazılır", async () => {
    const { client } = roller["muhasebe-dar"];
    const temiz = (ad, res, durum = 200) => { assert.equal(res.status, durum, `${ad}: ${JSON.stringify(res.data)}`); assert.deepEqual(izleri(JSON.stringify(res)), [], ad); return res; };
    temiz("cari tahsilat", await client.post(`${W}/accounts/${v.hasan}/entries`, { kind: "in", method: "cash", amount: "12", date: "2026-11-10", similarOk: true }));
    const cek = side.db.prepare("SELECT id, plan_id AS plan FROM cheques").get();
    const once = temiz("çek", await client.get(`${W}/cheques/${cek.id}`)).data;
    assert.equal(once.planId, cek.plan, "karşılıksız ve Düzenle bağı bilir");
    temiz("çek düzelt", await client.put(`${W}/cheques/${cek.id}`, { serialNo: "78", updatedAt: once.updatedAt }));
    assert.equal(side.db.prepare("SELECT plan_id AS plan FROM cheques WHERE id = ?").get(cek.id).plan, cek.plan, "evrakın kart bağı durur");
    const karta = govde => client.post(`${W}/plans/${v.sakli}/entries`, { kind: "in", method: "cash", date: "2026-11-10", similarOk: true, ...govde });
    assert.deepEqual(Object.keys(temiz("karttan", await karta({ amount: "13" })).data).sort(), ["entryId", "id"]);
    for (const [ad, govde, durum] of [["kalanı aşan", { amount: "99999" }, 409], ["fazla iade", { kind: "out", amount: "9999" }, 400]]) assert.doesNotMatch(temiz(ad, await karta(govde), durum).error, /TL|₺/, `${ad}: kartın kalanı yazmaz`);
    temiz("yeni kart sınırı", await client.post(`${W}/plans`, { name: "Yeni", total: "99999", accountId: v.dorduncu, coversBalance: true, registeredOn: "2026-11-10", mode: "manual" }), 400);
    temiz("sınır", await client.get(`${W}/plans/taksitlendirilebilir?account=${v.dorduncu}`));
    temiz("faturayı sil", await client.del(`${W}/invoices/${v.satis}`), 409);
    const kart = await must("kart", api.get(`${W}/plans/${v.sakli}`));
    assert.equal(kart.totals.ownPaid ?? kart.entries.reduce((sum, entry) => sum + entry.amount, 0), 13, "tahsilat kartın defterine yazıldı");
  });

  it("canlı olay kart bilgisi taşımaz; yetki geri verilince aynı oturum kartları görür, kaldırılınca görmez", async () => {
    const { client, id } = roller["personel-dar"];
    const akis = await fetch(`${side.server.base}/api/events`, { headers: { cookie: client.client.cookie } });
    const okuyucu = akis.body.getReader();
    await must("kart adı", api.put(`${W}/plans/${v.gizli}`, { note: "GİZLİNOT", total: "7778" }));
    let yazi = "";
    while (!yazi.includes('"plans"')) yazi += new TextDecoder().decode((await okuyucu.read()).value);
    await okuyucu.cancel();
    assert.deepEqual(izleri(yazi), []);
    const yetki = remove => api.client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove } });
    assert.equal((await yetki([])).status, 200);
    assert.equal((await oku("personel-dar", `${W}/accounts/${v.hasan}`)).plans.length, 2);
    assert.equal((await yetki(YALNIZ_GORME)).status, 200);
    assert.equal((await oku("personel-dar", `${W}/accounts/${v.hasan}`)).plans.length, 0);
  });

  it("ekran: Cari Listesi, Grup Özeti ve cari kartında taksit sütunu, kutusu, bölümü çizilmez; yetkilide çizilir", async () => {
    const kaynak = readFileSync(new URL("../client/assets/hof-accounts.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const ciz = (ad, view) => {
      const bas = kaynak.indexOf(`  function ${ad}() {`);
      const son = kaynak.indexOf("\n  }\n", bas);
      let html = "";
      const HOF = { can: () => true, formatDate: String, invoices: {}, swap: (_, yeni) => { html = yeni; } };
      const saf = { esc: String, money: String, HOF: new Proxy(HOF, { get: (hedef, key) => (key in hedef ? hedef[key] : bosluk()) }), body: () => ({ querySelector: () => null, querySelectorAll: () => [] }), view, LEDGER_FILTERS: [["all", "Tümü", () => true]], WAYS: [], OPENING_LABEL: "", swapPeriod: (_, yeni) => { html = yeni; }, groupColumns: null };
      const bosluk = () => new Proxy(() => "", { get: (_, key) => (key === Symbol.toPrimitive ? () => "" : key === "map" ? () => [] : key === "size" ? 0 : key === "has" ? () => false : bosluk()) });
      const ortam = new Proxy(saf, { has: (_, key) => typeof key === "string" && !(key in globalThis), get: (hedef, key) => (key === Symbol.unscopables ? undefined : key in hedef ? hedef[key] : bosluk()) });
      const sutunlar = /  const groupColumns = data => \[[\s\S]*?\n  \];/.exec(kaynak)[0].replace("const groupColumns =", "groupColumns =");
      vm.runInThisContext(`(function (ortam) { with (ortam) { ${sutunlar}\n${kaynak.slice(bas, son)}\n  }\n${ad}(); } })`)(ortam);
      return html;
    };
    const var_ = { list: /<th>Taksit<\/th>|Taksitlerden Kalan/, groups: /Taksitlerden Kalan|Geciken Taksit/, card: /Taksit Kartları|Taksitten Kalan|data-open-plan/ };
    for (const [ad, gorur] of [["goren", true], ["personel-dar", false]]) {
      const cizim = {
        list: ciz("renderList", { list: await oku(ad, `${W}/accounts`), selected: new Set(), excluded: new Set(), q: "" }),
        groups: ciz("renderGroups", { groups: await oku(ad, `${W}/accounts/group-summary`), openGroups: new Set(), q: "" }),
        card: ciz("renderCard", { account: await oku(ad, `${W}/accounts/${v.hasan}`), ledgerFilter: "all" }),
      };
      for (const [yer, html] of Object.entries(cizim)) {
        assert.ok(html.length > 300, `${yer} çizildi`);
        assert.equal(var_[yer].test(html), gorur, `${ad} ${yer}`);
        if (!gorur) { assert.deepEqual(izleri(html), [], yer); assert.doesNotMatch(html, /undefined|NaN/, yer); }
      }
      assert.match(cizim.card, /Gecikmiş Borç/);
    }
  });

  it("Vade Takip'in Kasa kalemi: tarihi gelmemiş kart hareketi görmeyende adsız; Finans Raporları olanda bugünkü gibi", async () => {
    // Bilgisayarın saati geri alınınca kartın hareketi ileri tarihli kalır (sonra yazılamaz: son sınav).
    s.gun("2026-11-20");
    await must("ileri tarihli tahsilat", api.post(`${W}/plans/${v.iadeli}/entries`, { kind: "in", method: "cash", amount: "122", date: "2026-11-20", similarOk: true }));
    s.gun("2026-11-10");
    const kalem = async ad => (await oku(ad, `${W}/overview/vade-takip?preset=next30&sources=cash`)).rows.filter(row => row.amount === 122).map(row => [row.party, row.ref.type]);
    assert.deepEqual([await kalem("goren"), await kalem("muhasebe-dar"), await kalem("raporcu")], [[["İADELİKART", "plan"]], [["İADELİKART", "plan"]], [["", "cash"]]]);
  });
});

describe("ekran: kart bilgisi gelmeyince cümleler", () => {
  const kaynak = ad => readFileSync(new URL(`../client/assets/${ad}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const kes = (yazi, bas, son) => { const a = yazi.indexOf(bas); const b = yazi.indexOf(son, a + bas.length); assert.ok(a >= 0 && b > a, bas); return yazi.slice(a, b); };

  it("fatura: kartta olduğu yazar, tutarı yazmaz; görende eski cümle", () => {
    const yazi = kaynak("hof-invoices.js");
    const saf = { esc: String, money: deger => `${deger} TL`, curMoney: deger => `${deger} TL`, HOF: { formatDate: String }, isReturn: () => false, totalLabel: () => "Toplam" };
    const { rakam, not } = vm.runInNewContext(`(() => { ${kes(yazi, "  const isPartial = doc =>", "\n  }\n")}\n  }\n${kes(yazi, "  const planNote = doc =>", "\n")}\nreturn { rakam: headAmountHtml, not: planNote }; })()`, saf);
    const doc = { status: "issued", kind: "sale", open: 773, paid: 0, payableTotal: 5511, tryPayable: 5511, currency: "TRY" };
    assert.match(rakam({ ...doc, inPlan: 4738 }), /<span>Kalan<\/span><strong>773 TL<\/strong>.*Toplam 5511 TL · taksit kartında 4738 TL</);
    assert.match(rakam({ ...doc, inCard: true }), /<span>Kalan<\/span><strong>773 TL<\/strong>.*Toplam 5511 TL · bir kısmı taksit kartında</);
    assert.deepEqual([not({ inPlan: 4738 }), not({ inCard: true }), not({})], [" Taksit kartındaki 4738 TL kartın taksitlerinden tahsil edilir.", " Taksit kartındaki kısım kartın taksitlerinden tahsil edilir.", ""]);
  });

  it("stok iadesi: kartın küçüldüğünü yazar, tutarlarını yalnız görene", () => {
    const kalip = /result\.trimmedPlans\?\.length \? (`; taksit kartı iade kadar küçüldü.*?` : ""\}`) : ""\}\. Mevcut/.exec(kaynak("hof-stock.js"))[1];
    const yaz = (gorur, trimmedPlans) => vm.runInNewContext(kalip, { HOF: { can: () => gorur }, money: deger => `${deger} TL`, result: { trimmedPlans } });
    assert.deepEqual([yaz(true, [{ id: "p", from: 5150, to: 0 }]), yaz(false, [{ id: "p" }])], ["; taksit kartı iade kadar küçüldü (5150 TL → 0 TL)", "; taksit kartı iade kadar küçüldü"]);
  });

  it("WhatsApp: {Sıradaki Taksit} görmeyende sunulmaz ve 'yok' yazılmaz; kartı olmayan caride görende 'yok'", () => {
    const yazi = kaynak("hof-whatsapp.js");
    const { render } = vm.runInNewContext(`(() => { ${kes(yazi, "  const money = ", "  const waUrl = ")}\nreturn { render }; })()`, { HOF: { formatMoney: deger => `${deger} TL`, formatDate: String } });
    const kisi = { name: "Nil Er", balance: 5 };
    assert.deepEqual([render("Taksit: {Sıradaki Taksit}", { ...kisi, next: null }, ""), render("Taksit: {Sıradaki Taksit}", kisi, ""), render("Taksit: {Sıradaki Taksit}", { ...kisi, next: { dueDate: "05.12", amount: 9 } }, "")], ["Taksit: yok", "Taksit:", "Taksit: 05.12 · 9 TL"]);
    const dugmeler = /VARIABLES\.filter\(.*?\)(?=\.map)/.exec(yazi)[0];
    const sun = data => [...vm.runInNewContext(dugmeler, { VARIABLES: ["{Ad}", "{Sıradaki Taksit}"], state: { data } })];
    assert.deepEqual([sun({}), sun({ plansHidden: true })], [["{Ad}", "{Sıradaki Taksit}"], ["{Ad}"]]);
  });
});

describe("yazma uçları: aynı istek aynı kaydı yazar, kart bilgisi yalnız görene döner", { concurrency: false }, () => {
  // Kart bilgisi taşıyan yanıt ya da ret iletisi verebilen istekler, elle kurulmuş gövdeleriyle; sonra bütün yazma uçları boş gövdeyle.
  const calistir = async grants => {
    const s = saat("2026-11-01");
    const side = await boot({ log: createLogger("silent"), now: s.now });
    try {
      const v = await taksitVerisi(side, s);
      const { client } = await kisi(side.server, side.api, "yazan", "muhasebe", { add: ["whatsapp.send", "records.delete"], ...grants });
      const { client: personel } = await kisi(side.server, side.api, "personel", "personel", grants);
      const cek = side.db.prepare("SELECT id FROM cheques").get().id;
      const satis = side.db.prepare("SELECT id FROM pos_sales").get().id;
      const kalem = id => side.db.prepare("SELECT id FROM invoice_lines WHERE invoice_id = ?").get(id).id;
      const bugun = "2026-11-10";
      const tahsilat = { kind: "in", method: "cash", date: bugun, similarOk: true };
      const excel = { matrix: [["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade"], ["Hasan Çınar", "100", "1", "15.12.2026"]], fileName: "a.xlsx" };
      const adimlar = [
        ["WhatsApp ekstre", "post", "whatsapp/targets", { all: true, kind: "statement", preset: "all" }],
        ["WhatsApp ileti", "post", "whatsapp/targets", { all: true, kind: "message" }],
        ["WhatsApp ön izleme", "post", "whatsapp/batches/preview", { all: true, kind: "reminder" }],
        ["cari borç", "post", `accounts/${v.hasan}/entries`, { kind: "debt", amount: "10", date: bugun, similarOk: true }],
        ["cari tahsilat", "post", `accounts/${v.hasan}/entries`, { ...tahsilat, amount: "10" }],
        ["cari düzelt", "put", `accounts/${v.hasan}`, { name: "Hasan Çınar", note: "x" }],
        ["stok iadesi", "post", `stock/${v.urun}/moves`, { kind: "in", reason: "return", qty: "1", unitPrice: "1000", pay: "account", accountId: v.ucuncu, date: bugun }],
        ["kapsanan faturanın iadesi", "post", "invoices", { kind: "sale_return", accountId: v.besinci, originalId: v.kapsanan, issueDate: bugun, lines: [{ originLineId: kalem(v.kapsanan), qty: 0.1 }], payment: {}, force: true }],
        ["taksitli faturanın iadesi", "post", "invoices", { kind: "sale_return", accountId: v.fatma, originalId: v.satis, issueDate: bugun, lines: [{ originLineId: kalem(v.satis), qty: 0.1 }], payment: {}, force: true }],
        ["fatura toplu iptal", "post", "invoices/bulk-cancel", { ids: [v.satis, v.kilitliFatura], reason: "d" }],
        ["fatura toplu sil", "post", "invoices/bulk-delete", { ids: [v.kilitliFatura] }],
        ["kapatılmış kartlı fatura iptal", "post", `invoices/${v.kilitliFatura}/cancel`, { reason: "d" }],
        ["kapsanan fatura iptal", "post", `invoices/${v.kapsanan}/cancel`, { reason: "d" }],
        ["kart tahsilat", "post", `plans/${v.gizli}/entries`, { ...tahsilat, amount: "5" }],
        ["karta fazla", "post", `plans/${v.gizli}/entries`, { ...tahsilat, amount: "99999" }],
        ["karta avans", "post", `plans/${v.gizli}/entries`, { ...tahsilat, amount: "99999", overpay: true }],
        ["karttan fazla iade", "post", `plans/${v.gizli}/entries`, { ...tahsilat, kind: "out", amount: "9999" }],
        ["kapalı karta", "post", `plans/${v.kapanan}/entries`, { ...tahsilat, amount: "5" }],
        ["kart düzelt", "put", `plans/${v.gizli}`, { note: "yeni" }],
        ["kart küçült", "put", `plans/${v.gizli}`, { total: "10" }],
        ["kart yeniden aç", "put", `plans/${v.kapanan}`, { status: "active" }],
        ["kart dağıt", "post", `plans/${v.sakli}/distribute`, { count: 2, firstDue: "2026-12-01", everyMonths: 1 }],
        ["indirim satırını değiştirmeden kaydet", "put", `accounts/${v.sekizinci}/entries/${v.indirimSatiri}`, { kind: "credit", amount: "346", date: "2026-11-06", note: grants.remove ? "Taksit indirimi" : "Taksit indirimi: İNDİRİMLİKART" }],
        ["indirimli kart sil", "del", `plans/${v.indirimli}`],
        ["kart Excel ön izleme", "post", "plans/import/preview", excel],
        ["toplu taksit", "post", "accounts/bulk-plan", { ids: [v.hasan, v.besinci, v.dorduncu], by: "balance", count: 2, firstDue: "2026-12-01", dryRun: true }],
        ["çek tahsil", "post", `cheques/${cek}/actions`, { action: "cashed", date: bugun }],
        ["çek karşılıksız", "post", `cheques/${cek}/actions`, { action: "bounced", date: bugun }],
        ["çek geri al", "post", `cheques/${cek}/undo`, {}],
        ["POS iade", "post", `bank/pos/sales/${satis}/refund`, { amount: "1", date: bugun }],
        ["POS iptal", "post", `bank/pos/sales/${satis}/void`, {}],
        ["banka ters", "post", `bank/events/${side.db.prepare("SELECT event_id AS id FROM plan_entries WHERE amount = 303").get().id}/reverse`, {}],
        ["cari sil", "del", `accounts/${v.hasan}`],
      ];
      const sizan = [];
      const durum = {};
      for (const [ad, yontem, yol, govde] of adimlar) {
        const res = await client[yontem](`${W}/${yol}`, govde);
        assert.ok(res.status < 500 || res.status === 503, `${ad}: ${res.status} ${JSON.stringify(res.data)}`);
        durum[ad] = res.status;
        if (izleri(JSON.stringify(res.data)).length) sizan.push(ad);
        if (ad === "stok iadesi") durum.kucuk = res.data.trimmedPlans.map(plan => Object.keys(plan).sort().join());
      }
      const personelin = await personel.post(`${W}/whatsapp/targets`, { all: true, kind: "statement", preset: "all" });
      durum.personel = [personelin.status, izleri(JSON.stringify(personelin.data)).length > 0];
      const defter = side.db.prepare("SELECT a.name, (SELECT COUNT(*) FROM account_entries e WHERE e.account_id = a.id) AS satir, (SELECT ROUND(SUM(e.amount), 2) FROM account_entries e WHERE e.account_id = a.id) AS tutar FROM accounts a ORDER BY a.name").all().map(row => ({ ...row }));
      const kartlar = side.db.prepare("SELECT name, total, status, (SELECT ROUND(SUM(e.amount), 2) FROM plan_entries e WHERE e.plan_id = p.id) AS tahsil FROM plans p ORDER BY name").all().map(row => ({ ...row }));
      durum.indirimNotu = side.db.prepare("SELECT note FROM account_entries WHERE id = ?").get(v.indirimSatiri).note;
      return { sizan, durum, defter, kartlar, hepsi: await yazmaTara(client, side, v, "2347") };
    } finally {
      await side.server.close();
    }
  };

  it("görenle aynı istekler aynı durumla biter, aynı defteri bırakır; kart bilgisi yalnız görenin yanıtında", { timeout: 300_000 }, async () => {
    const tam = await calistir({});
    const dar = await calistir({ remove: YALNIZ_GORME });
    const yalnizGoren = ["WhatsApp ekstre", "WhatsApp ileti", "cari tahsilat", "stok iadesi", "fatura toplu iptal", "kapatılmış kartlı fatura iptal", "kart tahsilat", "kart düzelt", "kart dağıt", "indirimli kart sil"];
    assert.deepEqual([yalnizGoren.filter(ad => !tam.sizan.includes(ad)), dar.sizan], [[], []], `görende: ${tam.sizan.join(", ")}`);
    const { kucuk: tamKucuk, personel: tamPersonel, ...tamDurum } = tam.durum;
    const { kucuk, personel, ...durum } = dar.durum;
    assert.deepEqual([durum, dar.defter, dar.kartlar], [tamDurum, tam.defter, tam.kartlar]);
    assert.deepEqual([tamKucuk, kucuk, tamPersonel, personel], [["cut,from,id,items,name,to"], ["id"], [200, true], [200, false]]);
    assert.ok(tam.hepsi.uc > 200 && tam.hepsi.sizan.size > 5 && dar.hepsi.tamam.size > 20, `${dar.hepsi.uc} yazma ucu, ${dar.hepsi.tamam.size} tamam, görende ${tam.hepsi.sizan.size}`);
    assert.deepEqual([...dar.hepsi.sizan], []);
  });
});

describe("devredilmiş dosya", { concurrency: false }, () => {
  it("yeni yılda ve arşivde de kart bilgisi gitmez; bakiye ve Gecikmiş Borç aynı", { timeout: 300_000 }, async () => {
    const s = saat("2026-11-01");
    const side = await boot({ log: createLogger("silent"), now: s.now });
    try {
      const sirket = (await must("şirket", side.api.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
      const { api, db } = sirketten(side, sirket);
      const v = await taksitVerisi({ api }, s);
      const { client, id } = await kisi(side.server, side.api, "personel-dar", "personel", { remove: YALNIZ_GORME });
      await must("şirket kutusu", side.api.put(`/api/companies/access/${id}`, { companies: [sirket] }));
      await must("taslak", api.del(`${W}/invoices/${v.taslak}`)); // taslak belge devri durdurur
      s.gun("2027-01-05");
      await devret(side.api, sirket, "2026-12-31");
      const dosya = db();
      const liste = adresler({ db: dosya }, v);
      dosya.close();
      // Kartın adı ve kartın kendisi olmadan, borç satırının tutarı olarak görünen: gecikmiş tek borç (2.575), kart toplamı (4.738), kapatılmış kartın devreden kalanı (2.967; yeni bulgu, soruldu).
      const YENI_YIL = "2575 4738 2967";
      for (const arsiv of ["", "2026"]) {
        const [dar, tam] = [sirketten({ api: client }, sirket, arsiv).api, sirketten(side, sirket, arsiv).api];
        const { sizan, okunan } = await tara(dar, liste, YENI_YIL);
        assert.deepEqual([okunan.size > 40, [...sizan]], [true, []], `${arsiv || "yeni yıl"}: ${okunan.size} uç okundu`);
        const oku = async kim => (await must("cari", kim.get(`${W}/accounts/${v.hasan}`))).totals;
        const [a, b] = [await oku(dar), await oku(tam)];
        assert.deepEqual([a.balance, a.overdueDebt, "planRemaining" in a, b.planRemaining > 0], [b.balance, b.overdueDebt, false, true]);
      }
    } finally {
      await side.server.close();
    }
  });
});

describe("telefon: ofis kapalıyken açılan son özet aynı kurala uyar", { concurrency: false }, () => {
  it("özet kişinin kendi yetkisiyle hazırlanır: kart bölümü ve kart bilgisi yok, cariler ve bakiyeler var", { timeout: 120_000 }, async () => {
    const ofis = await mobilOfis("2026-11-01T10:00:00+03:00");
    try {
      const s = { gun: gun => ofis.saat(`${gun}T10:00:00+03:00`) };
      const v = await taksitVerisi(ofis, s);
      const telefonlar = {};
      for (const [ad, grants] of [["goren", {}], ["gormeyen", { remove: YALNIZ_GORME }]]) {
        await kisi(ofis.server, ofis.api, ad, "personel", grants);
        telefonlar[ad] = await ofis.esle(ad, "Personel-2026!");
      }
      assert.equal((await ofis.sync.uploadNow()).ok, true);
      const oku = async ad => { const r = await ofis.ozet(telefonlar[ad]); assert.equal(r.status, 200, r.text); return Object.values(r.veri.sirketler)[0]; };
      const [tam, dar] = [await oku("goren"), await oku("gormeyen")];
      assert.ok("/plans" in tam && KARTLAR.some(ad => JSON.stringify(tam).includes(ad)));
      assert.deepEqual(["/plans" in dar, izleri(JSON.stringify(dar))], [false, []]);
      assert.deepEqual(dar["/accounts"], tam["/accounts"]);
      const kart = bolum => bolum[`/accounts/${v.hasan}`].totals;
      assert.deepEqual([kart(dar).balance, kart(dar).overdueDebt], [kart(tam).balance, kart(tam).overdueDebt]);
    } finally {
      await ofis.close();
    }
  });
});
