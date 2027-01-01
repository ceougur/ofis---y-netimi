// 2.5.8 ET-63 (S-258-37 = A) — hem mal satılan hem mal alınan, iki tarafın da ödediği ve iki yönde de iade yapılan caride ödenmiş faturalar "Ödendi" kalır; fark carinin bakiyesindedir.
// Eski davranış: satış 1.000, alış 800, ikisi de ödendi; 300 ve 200 iade → satış 100, alış 200 açık ve "Vadesi Geçti". Neden: bir tarafın kendi iadesi yüzünden boşta kalan para, öbür tarafın iadesinin
// geri ödemesi sayılıyordu. 25.10.2026 kararı (fazla para, borç kapatmış iadeyi geri öder) DURUR: yalnız iade olmasaydı da fazla kalacak para öyle sayılır.
// NASIL BOZULUR: iade ödemeden önce / sonra · önce alış iadesi · kısmi ödeme · para iki tarafta eşit değil · iade bedeli sonradan ödenir · gerçekten fazla para · taksitli satış · bir satışın iki kartı ·
//   çek · stoktan iade · Borç Yaz silinip geri yüklenir · vadeler farklı · ödeme faturaya bağlı · tek yönlü iade · iade iptali · yıl devri.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Kararı bütünüyle kaldıran kod "fazla para" hücrelerinde, yalnız bir yönü düzelten "önce alış iadesi" ve "para eşit değil" hücrelerinde, boşta kalan paranın tamamını
//   iadeye sayan "ikisi birden" hücresinde, kartı unutan kart hücrelerinde, yalnız fatura durumunu düzeltip takvimi unutan Gecikmiş sütununda düşer. Beklenen sayılar ELLE; rastgele diziler bağımsız modelle.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, alis, borcKarti, cek, elle, faturaya, g, iade, karttan, kos, odeme, once, parcaliFatura, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { diziler, yurut } from "./fixtures/iki-yonlu-rastgele-258.mjs";
import { settleLedger } from "../server/lib/invoice-settle.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { hucreKurus } from "./fixtures/para-254-ortak.mjs";

const satis = (tutar = 1000, vade = "") => parcaliFatura("02.11", tutar, vade);
const alim = (tutar = 800, vade = "", gun = "03.11") => elle(gun, async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), tutar / 10, { rest: "open" }, { kind: "purchase", fiyat: 10, vade: vade ? g(vade) : "" })); });
const S = (gun, tutar) => iade(gun, 0, tutar);
const A = (gun, tutar) => iade(gun, 1, tutar);
const odendi = [tahsilat("05.11", 1000), odeme("06.11", 800)];
const stoktan = (gun, yon, tutar) => elle(gun, async (p, o) => {
  o.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: `Mal ${o.ad}`, unit: "Adet", unitPrice: "10", openingQty: "1000", openingCash: false, openingDate: g("01.11") }))).id;
  await p.ok("stoktan iade", p.api.post(p.w(`stock/${o.urun}/moves`), { ...(yon === "S" ? { kind: "in", reason: "return" } : { kind: "out", reason: "preturn" }), qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g(gun) }));
});
const borc = (gun, tutar) => elle(gun, async (p, o) => { o.b = (await p.kayit(o.C, "debt", tutar, g(gun))).entryId; });
const borcSil = gun => elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b}`))));
const geriYukle = gun => elle(gun, async (p, o) => {
  const cop = url => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
  const satir = (await p.ok("Silinenler", p.api.get(cop("")))).find(row => row.ref === o.b || row.id.endsWith(`:${o.b}`));
  await p.ok("geri yükle", p.api.post(cop("/restore"), { id: satir.id, force: true, cashForce: true }));
});
const alisaOdeme = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "out", tutar, g(gun), { invoiceId: o.f[1].id }));
const satisaTahsilat = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "in", tutar, g(gun), { invoiceId: o.f[0].id }));
const ikiKart = [borcKarti("02.11", "02.11", 500, 1, "20.01"), borcKarti("02.11", "02.11", 500, 1, "20.02")];

// bekle: [satışın açığı, alışın açığı, bakiye, Gecikmiş Borç (20.11), kartların Kalan'ı]. eski: taban kodun verdiği (yalnız bilgi; kırmızı kanıtı raporda).
const H = {
  "sorudaki örnek": { adim: [satis(), alim(), ...odendi, S("10.11", 300), A("11.11", 200)], bekle: [0, 0, -100, 0] },
  "önce alış iadesi": { adim: [satis(), alim(), ...odendi, A("10.11", 200), S("11.11", 300)], bekle: [0, 0, -100, 0] },
  "iadeler ödemeden önce": { adim: [satis(), alim(), S("04.11", 300), A("04.11", 200), ...odendi], bekle: [0, 0, -100, 0] },
  "kısmi ödeme: kalanlar gerçek": { adim: [satis(), alim(), tahsilat("05.11", 500), odeme("06.11", 400), S("10.11", 300), A("11.11", 150)], bekle: [200, 250, -50, 0] },
  "para eşit değil (alış büyük)": { adim: [satis(800), alim(1000), tahsilat("05.11", 800), odeme("06.11", 700), S("10.11", 200), A("11.11", 300)], bekle: [0, 0, -200, 0] },
  "iki iade eşit: bakiye 0": { adim: [satis(), alim(), ...odendi, S("10.11", 200), A("11.11", 200)], bekle: [0, 0, 0, 0] },
  "iade bedeli sonradan ödenir, sonra geri alınır": { adim: [satis(), alim(), ...odendi, S("10.11", 300), A("11.11", 200), odeme("15.11", 100), tahsilat("16.11", 50)], bekle: [0, 0, -50, 0] },
  // 25.10.2026 kararı: 1.300 tahsilatın 300'ü iadesiz de fazlaydı; alış iadesinin 200'ünü geri öder, alışın o 200'ü yeniden açılır (800 − 500).
  "fazla para: karar durur": { adim: [satis(), alim(), tahsilat("05.11", 1300), odeme("06.11", 500), S("10.11", 300), A("11.11", 200)], bekle: [0, 300, -700, 0] },
  "fazla ve iade parası birlikte: yalnız 50'si fazla": { adim: [satis(), alim(), tahsilat("05.11", 1050), odeme("06.11", 500), S("10.11", 300), A("11.11", 200)], bekle: [0, 150, -450, 0] },
  "taksitli satış": { adim: [taksitliFatura("02.11", 1000, 2, "20.01"), alim(), ...odendi, S("10.11", 300), A("11.11", 200)], bekle: [null, 0, -100, 0, 0] },
  // Alışın yalnız 600'ü ödendi, 200'ü iade edildi: kapanmıştır. Taksitli satışın iadesinden boşta kalan 300, o iadeyi geri ödemiş sayılmaz.
  "taksitli satış, alışın iade dışı kısmı ödendi": { adim: [taksitliFatura("02.11", 1000, 2, "20.01"), alim(), tahsilat("05.11", 1000), odeme("06.11", 600), S("10.11", 300), A("11.11", 200)], bekle: [null, 0, -300, 0, 0] },
  // 1.000 satış iki karta bölündü, birinden 400 alındı, 300 iade: satıştan 300 kalır. Alıştan dönen 200 ayrıca alacaktır, satışın borcunu büyütmez.
  "bir satışın iki kartı": { adim: [satis(), alim(), ...ikiKart, karttan("05.11", 0, 400), odeme("06.11", 800), S("10.11", 300), A("11.11", 200)], bekle: [null, 0, 500, 200, 300] },
  "kartı bitmiş satış": { adim: [satis(), alim(), borcKarti("02.11", "02.11", 1000, 2, "20.01"), karttan("05.11", 0, 1000), odeme("06.11", 800), S("10.11", 300), A("11.11", 200)], bekle: [null, 0, -100, 0, 0] },
  // Karttan 1.000, cariden 200 alındı; 300 iade. Cariden alınan 200 iadesiz de fazlaydı (iadenin boşa çıkardığı para karttan alınandır): alış iadesini geri öder, alış 800 − 500 = 300.
  "kartı bitmiş satışta ayrıca fazla para": { adim: [satis(), alim(), borcKarti("02.11", "02.11", 1000, 2, "20.01"), karttan("05.11", 0, 1000), tahsilat("05.11", 200), odeme("06.11", 500), S("10.11", 300), A("11.11", 200)], bekle: [null, 300, -600, 0, 0], ayni: true },
  // 550 satış iki kartta; 450 satışa bağlı, 250 karttan alındı, 300 iade: satış fazlasıyla ödenmiş, kartlarda borç kalmaz. Ona fazla ödenen 50 ayrı alacaktır.
  "iki kartı da bitmiş satış": { adim: [parcaliFatura("02.09", 550), borcKarti("02.09", "02.09", 275, 2, "02.10"), borcKarti("02.09", "02.09", 275, 2, "01.11"), alim(400, "", "05.09"), odeme("06.09", 450), satisaTahsilat("13.09", 450), odeme("15.09", 150), A("21.09", 300), karttan("26.09", 0, 250), S("04.10", 300)], bekle: [null, 0, 50, 50, 0], ayni: true },
  "çekle": { adim: [satis(), alim(), cek("05.11", 1000, "20.12"), cek("06.11", 800, "20.12", { direction: "out" }), S("10.11", 300), A("11.11", 200)], bekle: [0, 0, -100, 0] },
  "stoktan iade": { adim: [satis(), alim(), ...odendi, stoktan("10.11", "S", 300), stoktan("11.11", "A", 200)], bekle: [0, 0, -100, 0] },
  "Borç Yaz silinip geri yüklenir": { adim: [satis(), alim(), borc("04.11", 150), tahsilat("05.11", 1150), odeme("06.11", 800), S("10.11", 300), A("11.11", 200), borcSil("12.11"), geriYukle("13.11")], bekle: [0, 0, -100, 0] },
  // S-258-122 = A: 800 ödememiz önce kendi borcumuzu (vadesi 10.12 olsa da alışı) kapatır, müşterinin boşta kalan 300'ü fazla parasıdır; 200 alış iadesi düşülünce 100 kalır. Önce S98 = A'nın vade sırası
  // uygulanıyordu: 300'ü o paraya, 500'ü alışa; alış 100 açık görünüyordu.
  "vadeler farklı": { adim: [satis(1000, "20.01"), alim(800, "10.12"), ...odendi, S("10.11", 300), A("11.11", 200)], bekle: [0, 0, -100, 0] },
  "alış iadesi iptal": { adim: [satis(), alim(), ...odendi, S("10.11", 300), A("11.11", 200), elle("12.11", (p, o) => p.iptal(o.i[1]))], bekle: [0, 0, -300, 0] },
  // Değişmeyenler (eski kodda da yeşil): ödemesi faturasına bağlı; tek yönlü iade.
  "ödemeler faturasına bağlı": { adim: [satis(), alim(), faturaya("05.11", 0, 1000), alisaOdeme("06.11", 800), S("10.11", 300), A("11.11", 200)], bekle: [0, 0, -100, 0], ayni: true },
  "yalnız satış iadesi": { adim: [satis(), alim(), ...odendi, S("10.11", 300), odeme("15.11", 100)], bekle: [0, 0, -200, 0], ayni: true },
  "yalnız alış iadesi": { adim: [satis(), alim(), ...odendi, A("10.11", 200)], bekle: [0, 0, 200, 200], ayni: true },
};

async function oku(p, o) {
  const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`);
  const acik = new Map(rows.map(row => [row[headers.indexOf("Fatura No")], hucreKurus(row[headers.indexOf("Kalan")]) / 100]));
  const { bakiye, gecikmis } = await p.oku(o.C);
  let kart = 0;
  for (const id of o.k) kart += (await p.taksitler(id)).kalan / 100;
  return [...o.f.map(f => (o.k.length && f.kind === "sale" ? null : acik.get(f.no) || 0)), bakiye / 100, Number(gecikmis.split("/")[0]) / 100, ...(o.k.length ? [kart] : [])];
}

// Yazma yolları (kartın hedefi, iadenin kestiği kart) kapama defterini okur: aynı kural orada da (lib/invoice-settle.mjs). Aynı sayılar iki defterde, ekran olmadan.
const satirlar = ({ tahsil = 1000, odenen = 800, bagli = false, kartli = false } = {}) => ({
  invoices: [["S", "sale", 1000, ""], ["A", "purchase", 800, ""], ["SI", "sale_return", 300, "S"], ["AI", "purchase_return", 200, "A"]].map(([id, kind, payable, originalId], i) => ({ id, kind, payable, originalId, status: "issued", dueDate: `2026-11-0${i + 1}`, issuedAt: `2026-11-0${i + 1}T10:00:00` })),
  lines: [
    { id: "lS", origin: "invoice", kind: "debt", sourceId: "S", date: "2026-11-01", debit: 1000, credit: 0 },
    { id: "lA", origin: "invoice", kind: "credit", sourceId: "A", date: "2026-11-02", debit: 0, credit: 800 },
    ...(kartli ? [{ id: "lK", origin: "plan", planId: "K", kind: "plan", covers: true, coverTotal: 1000, coverGross: 1000, coverSale: "", date: "2026-11-02", at: "2026-11-02T11:00:00", debit: 0, credit: 0 }, { id: "lKi", origin: "plan", planId: "K", kind: "plan-in", date: "2026-11-02", at: "2026-11-02T12:00:00", debit: 0, credit: 1000 }] : []),
    { id: "lIn", origin: "account", kind: "in", date: "2026-11-03", debit: 0, credit: tahsil },
    { id: "lOut", origin: "account", kind: "out", date: "2026-11-04", debit: odenen, credit: 0 },
    { id: "lSI", origin: "invoice", kind: "credit", sourceId: "SI", date: "2026-11-05", debit: 0, credit: 300 },
    { id: "lAI", origin: "invoice", kind: "debt", sourceId: "AI", date: "2026-11-06", debit: 200, credit: 0 },
  ].map(line => ({ at: `${line.date}T10:00:00`, ...line })),
  links: new Map(bagli ? [["lIn", "S"]] : []), today: "2026-11-20",
});
describe("2.5.8 ET-63 — kapama defteri kuyrukla aynı", () => {
  for (const [ad, girdi, bekle, yalniz] of [
    ["sorudaki örnek", {}, [0, 0]],
    ["1.300 tahsilat, 500 ödeme: 300 fazla, alıştan 300 açık", { tahsil: 1300, odenen: 500 }, [0, 300]],
    ["1.050 tahsilat, 500 ödeme: 50 fazla, alıştan 150 açık", { tahsil: 1050, odenen: 500 }, [0, 150]],
    // Satışa bağlı 1.000'i iade geri almaz: 300 iade açık kalır ve bağsız ödemeden karşılanır (25.10.2026 kararı K-b): 800 ödemenin 600'ü alışa, 200'ü iadeye.
    ["tahsilat satışa bağlı", { bagli: true }, [0, 0]],
    // Satış kartından ödendi (kuyrukta aynı hücre aşağıda, ekrandan): iadenin boşa çıkardığı para karttan alınandır, cariden alınan 200 iadesiz de fazladır.
    ["kartı bitmiş satış, cariden 200 fazla", { kartli: true, tahsil: 200, odenen: 500 }, [0, 300], ["kapama defteri"]],
  ]) it(ad, () => {
    for (const [defter, hesap] of [["kapama defteri", settleLedger], ["kuyruk", buildObligations]].filter(([x]) => !yalniz || yalniz.includes(x))) { const sonuc = hesap(satirlar(girdi)); assert.deepEqual(["S", "A"].map(id => sonuc.invoices.get(id).open), bekle, defter); }
  });
});

/** Aynı carinin öbür ekranları: Fatura listesindeki durum, takvim / Vade Takip kalemleri, Alacak Yaşlandırma satırı (ilk sütundan sonraki hücreler). */
async function ekranlar(p, o) {
  const { invoices } = await p.ok("fatura listesi", p.api.get(p.w(`invoices?tab=all&limit=200&account=${o.C}`)));
  const takvim = (await p.ok("takvim", p.api.get(p.w("dues")))).items.filter(i => i.person === o.ad).map(i => `${i.label} ${i.amount}`);
  const yas = (await p.rapor("alacak-yaslandirma")).rows.filter(row => row.includes(o.ad));
  return { durum: o.f.map(f => invoices.find(row => row.id === f.id).payStateLabel), takvim, yas };
}

describe("2.5.8 ET-63 — iki yönlü iadede ödenmiş fatura açık görünmez", { timeout: 600_000 }, () => {
  for (const devirli of [false, true]) describe(devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş", () => {
    const r = {};
    before(async () => {
      const hucreler = Object.fromEntries(Object.entries(H).map(([ad, h]) => [ad, { adim: [...h.adim.map(once), once(elle("20.11", async (p, o) => { r[ad] = { kasim: await oku(p, o), ekran: await ekranlar(p, o) }; }))] }]));
      await kos({ devirli, hucreler, okumalar: [], raporlu: false, sonra: async ({ p, O }) => { for (const [ad, o] of Object.entries(O)) r[ad].ocak = await oku(p, o); await p.mutabakat("sonunda"); } });
    });
    it("Fatura listesi, takvim ve Yaşlandırma aynı şeyi söyler", () => {
      for (const ad of ["sorudaki örnek", "önce alış iadesi", "iki iade eşit: bakiye 0", "stoktan iade", "çekle"]) assert.deepEqual([ad, r[ad].ekran.durum, r[ad].ekran.takvim], [ad, ["Ödendi", "Ödendi"], []]);
      assert.deepEqual([r["sorudaki örnek"].ekran.yas, r["bir satışın iki kartı"].ekran.yas.length], [[], 1], "Alacak Yaşlandırma: alacağı olmayan cari yok, olan var");
    });
    for (const [ad, { bekle }] of Object.entries(H)) it(ad, () => {
      assert.deepEqual(r[ad].kasim, bekle, "20.11: [satış, alış, bakiye, Gecikmiş, kartlar]");
      assert.deepEqual(r[ad].ocak.filter((_, i) => i !== 3), bekle.filter((_, i) => i !== 3), "yıl dönünce: [satış, alış, bakiye, kartlar]");
    });
  });

  // Bağımsız model (test/fixtures/iki-yonlu-rastgele-258.mjs): her adımdan sonra her belgenin kalanı, bakiye ve Gecikmiş. Çoğaltma: IKIYON_TOHUM, IKIYON_CARI.
  const adet = Number(process.env.IKIYON_CARI || 12);
  for (const tohum of (process.env.IKIYON_TOHUM || "1,12").split(",").map(Number)) for (const devirli of [false, true]) it(`rastgele dizi, tohum ${tohum}, ${devirli ? "devirli" : "devredilmemiş"}: her belgenin kalanı modelle aynı`, async t => {
    const sonuc = await yurut({ dizi: diziler(tohum, adet, { vadeli: tohum % 2 === 1 }), devirli });
    const farklar = [];
    let [okunan, ikiYon, reddedilen, ikinci] = [0, 0, 0, 0];
    for (const [no, { okuma, yanit }] of Object.entries(sonuc)) {
      reddedilen += yanit.filter(y => !y.endsWith("oldu")).length;
      for (const o of okuma) {
        okunan += o.belgeler.length;
        ikiYon += o.ikiYon ? 1 : 0;
        const yanlis = o.belgeler.filter(b => ![b.model, b.avanssiz].includes(b.program) || (b.liste !== null && b.liste !== b.program));
        ikinci += o.belgeler.filter(b => b.program !== b.model).length;
        // Bugün yazılan işlemin boşa çıkardığı para bugün vadelidir, Gecikmiş'e yarın girer: eksik en çok o işlemin tutarıdır.
        const eksik = o.modelGecikmis - o.gecikmis;
        if (yanlis.length || o.bakiye !== o.modelBakiye || eksik < 0 || eksik > o.bugunYazilan) farklar.push(`#${no} ${o.ad}: ${yanlis.map(b => `#${b.no} ${b.program} ≠ ${b.model}`).join(", ")} bakiye ${o.bakiye}/${o.modelBakiye} Gecikmiş ${o.gecikmis}/${o.modelGecikmis} · ${o.dokum}`);
      }
    }
    t.diagnostic(`${okunan} belge okundu, ${ikiYon} okuma iki yönde iadeli, ${reddedilen} istek reddedildi, ${ikinci} belgede modelin ikinci okuması (kapanmış yılın parası)`);
    assert.ok(ikinci * 100 <= okunan, `ikinci okuma ${ikinci} / ${okunan}`);
    assert.ok(ikiYon >= adet, `iki yönde iadeli okuma ${ikiYon}`);
    assert.equal(reddedilen, 0, "karışımda reddedilen istek");
    assert.deepEqual(farklar, []);
  });
});
