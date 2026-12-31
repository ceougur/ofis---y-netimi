#!/usr/bin/env node
// Bağımsız TEKLİF / SİPARİŞ kâhini — kara kutu koşucusu (2.5.8). Olay dili ve beklenen çıktı OLAYLAR.md'de; beklenen her sayı model.py'den gelir (programın kodunu görmeden yazıldı), koşucu sayı HESAPLAMAZ.
//   node test/bagimsiz/siparis/kos.mjs [senaryo.json …] [--tohum 1-5 --islem 60] [--yolu-olan | --siparissiz] [--cikti <klasör>]
// Her senaryo ayrı, boş bir programda yürür; olaylar programın gerçek HTTP uçlarıyla gönderilir, her olaydan sonra durum programın KENDİ uçlarından okunup modelinkiyle karşılaştırılır.
// Programda daha olmayan yol (ör. Devri Yenile) senaryoyu orada durdurur: "YOL YOK" sayılır, geçti sayılmaz (ders 62). Modelin sustuğu (sus / null) alanlar da sayılır.
// --yolu-olan: programda daha olmayan yolların olayları diziden baştan çıkarılır (model de kısaltılmış diziyi okur); çıkarılan olay sayısı yazılır.
// --siparissiz: siparişten kesilen fatura, aynı satırlarla siparişsiz fatura olur (paranın sırası, taksit ve bakiye bugünkü programla; kapora kutusu işaretsiz); sonra --yolu-olan gibi.
// Çıkış 0: fark yok. Son satır "N/M denetim geçti".
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const PROGRAM = process.env.KAHIN_PROGRAM_KOKU ? path.resolve(process.env.KAHIN_PROGRAM_KOKU) : ROOT;
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(PROGRAM, "test", "helpers.mjs")).href);
const PYTHON = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
const argv = process.argv.slice(2);
const opt = (name, fallback = "") => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
const CIKTI = opt("--cikti");
if (CIKTI) mkdirSync(CIKTI, { recursive: true });
const ARA = mkdtempSync(path.join(tmpdir(), "kahin-siparis-"));
const py = (dosya, args) => JSON.parse(execFileSync(PYTHON, ["-I", path.join(HERE, dosya), ...args], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] }));

const W = "/api/workspace";
const T = `${W}/offers`;
class YolYok extends Error {}
// Programda yolu olan olaylar (surucu OLAY).
const YOLU_OLAN = new Set(["fatura_geri_yukle", "iade", "iade_iptal", "gun_gecti", "cari_ac", "teklif_yaz", "teklif_duzenle", "teklif_sil", "teklif_geri_yukle", "teklif_reddet", "ret_geri_al", "teklif_kabul", "siparis_yaz", "siparis_duzenle", "siparis_sil", "siparis_geri_yukle", "kalani_kapat", "yeniden_ac", "tahsilat", "borc", "tahsilat_degistir", "tahsilat_sil", "borc_degistir", "borc_sil", "taksit_karti", "fatura_yaz", "taslagi_kaydet", "fatura_duzenle", "fatura_kopyala", "fatura_iptal", "fatura_sil"]);
class Red extends Error {
  constructor(status, body) {
    super(`${status} ${body?.error || body?.message || ""}`);
    Object.assign(this, { status, code: body?.code || body?.details?.code || "", body });
  }
}
let kutuElle = 0;
const kurus = value => Math.round((Number(value) || 0) * 100);
const lira = value => (value / 100).toFixed(2);
const sayi = value => String(Math.round((Number(value) || 0) * 1000) / 1000);

/** Bir programı bir senaryoyla yürüten sürücü. ad → programdaki kayıt eşlemesi burada tutulur. */
async function surucu(ilkGun) {
  const server = await startTestServer({ now: { time: `${ilkGun}T09:00:00`, fixed: true } });
  const api = await loginAdmin(server);
  const ac = { cari: new Map(), urun: new Map(), teklif: new Map(), siparis: new Map(), fatura: new Map(), para: new Map(), kart: new Map() };
  const iste = async (method, url, body) => {
    const cevap = await api[method](url, ...(body === undefined ? [] : [body]));
    const govde = cevap.data ?? cevap.body;
    if (cevap.status !== 200) throw new Red(cevap.status, govde);
    return govde?.data ?? govde;
  };
  const al = (harita, ad) => {
    if (!harita.has(ad)) throw new Error(`koşucu: "${ad}" bu senaryoda açılmamış`);
    return harita.get(ad);
  };
  const urunNo = async (ad, birim = "Adet") => {
    if (!ad) return "";
    const anahtar = `${ad}|${birim}`;
    if (!ac.urun.has(anahtar)) ac.urun.set(anahtar, iste("post", `${W}/stock`, { name: birim === "Adet" ? ad : `${ad} ${birim}`, unit: birim, kind: "product", openingQty: 1_000_000 }).then(urun => urun.id));
    return ac.urun.get(anahtar);
  };
  /** Olaydaki satırlar → istek satırları; belgenin kayıtlı satırları kendi kimliğiyle gider. */
  const satirlar = async (liste, belge) =>
    Promise.all(
      liste.map(async s => ({
        ...(belge?.satir.has(s.satir) ? { id: belge.satir.get(s.satir) } : {}),
        itemId: await urunNo(s.urun, s.birim),
        name: s.urun || `Serbest ${s.satir}`,
        unit: s.birim || "Adet",
        qty: Number(s.miktar),
        unitPrice: Number(s.birimFiyat),
        vatRate: 20,
      })),
    );
  // girdi: satırların olaydaki hâli (siparişten fatura ürünü, birimi ve fiyatı buradan alır).
  const eslesme = (ayrinti, liste) => ({ id: ayrinti.id, accountId: ayrinti.accountId, girdi: new Map(liste.map(s => [s.satir, s])), satir: new Map(liste.map((s, i) => [s.satir, ayrinti.lines[i].id])), ad: new Map(ayrinti.lines.map((line, i) => [line.id, liste[i].satir])) });
  const oku = async id => iste("get", `${T}/${id}`);
  const cariNo = ad => (ad === null || ad === undefined ? "" : ac.cari.get(ad) || "acc-yok");
  const listeyeYaz = async (tur, ad, body, liste) => {
    const belge = await iste("post", T, { kind: tur, currency: "TRY", pricesIncludeVat: true, ...body, lines: await satirlar(liste) });
    ac[tur === "offer" ? "teklif" : "siparis"].set(ad, eslesme(belge, liste));
  };
  const duzenle = async (harita, ad, body, liste) => {
    const eski = al(harita, ad);
    const belge = await oku(eski.id);
    const yeni = await iste("put", `${T}/${eski.id}`, { updatedAt: belge.updatedAt, ...body, ...(liste ? { lines: await satirlar(liste, eski) } : {}) });
    if (liste) harita.set(ad, eslesme(yeni, liste));
    else eski.accountId = yeni.accountId;
  };
  const gec = async (harita, ad, yol) => iste("post", `${T}/${al(harita, ad).id}/${yol}`, {});
  const geriYukle = async (tur, id) => iste("post", "/api/admin/trash/restore", { type: tur, id: `${tur}:${id}` });

  // KDV dahil fiyat, %20, iskontosuz kâğıt fatura (OLAYLAR.md §1); force: fatura uyarıları, cashForce: Kasa eksiye düşer — ikisi de bu modelin konusu değildir.
  // g.lines: istek satırları (faturaSatirlari); g.onceAvansiDus yazılı değilse kutunun getirdiği hâle dokunulmaz.
  const faturaGovdesi = async g => ({
    kind: "sale", profile: "KAGIT", accountId: g.accountId, issueDate: g.tarih, pricesIncludeVat: true, lines: g.lines.map(({ ad, ...satir }) => satir), force: true, cashForce: true, stockForce: true,
    ...(g.onay ? { orderForce: true } : {}),
    payment: {
      cash: Number(g.pesin) > 0 ? [{ amount: g.pesin, method: "cash" }] : [], cheques: [], endorse: [],
      ...(typeof g.onceAvansiDus === "boolean" ? { deductAdvance: g.onceAvansiDus } : {}),
      ...(g.taksit ? { rest: "installments", installments: { count: g.taksit.adet, firstDue: g.taksit.ilkVade, everyMonths: g.taksit.aralik } } : { rest: "open", ...(g.vade ? { dueDate: g.vade } : {}) }),
    },
  });
  /** Fatura satırları: siparişin satırı bağıyla gider (ürün, birim, fiyat yazılı değilse siparişinki); satir: null siparişe bağlı olmayan satırdır. */
  const faturaSatirlari = async (liste, siparisAdi) => {
    const kaynak = s => (s.satir === null ? null : al(ac.siparis, s.siparis || siparisAdi));
    const dolu = liste.map(s => ({ ...kaynak(s)?.girdi.get(s.satir), ...s }));
    return (await satirlar(dolu)).map(({ id, ...satir }, i) => ({ ...satir, ad: liste[i].satir, ...(kaynak(liste[i]) ? { orderLineId: kaynak(liste[i]).satir.get(liste[i].satir) || "satir-yok" } : {}) }));
  };
  const copte = async id => {
    const veri = await iste("get", "/api/admin/trash");
    return (Array.isArray(veri) ? veri : veri.items).find(oge => oge.kind === "invoice" && (oge.ref === id || oge.id.endsWith(id)))?.id || `invoice:${id}`;
  };
  const taksitleri = async planId => {
    const { items } = await iste("get", `${W}/plans/${planId}`);
    return items.map(item => ({ vade: item.dueDate, tutar: lira(kurus(item.amount)), kalan: lira(kurus(item.remaining)) }));
  };
  const paraDegistir = async (ad, o) => {
    const kayit = al(ac.para, ad);
    const yeni = { ...kayit.girdi, ...(o.tutar ? { amount: o.tutar } : {}), ...(o.tarih ? { date: o.tarih } : {}), ...("vade" in o ? { dueDate: o.vade || "" } : {}) };
    await iste("put", `${W}/accounts/${al(ac.cari, kayit.cari)}/entries/${kayit.id}`, yeni);
    kayit.girdi = yeni;
  };
  const paraYaz = async (o, girdi) => {
    const kart = await iste("post", `${W}/accounts/${al(ac.cari, o.cari)}/entries`, girdi);
    ac.para.set(o.ad, { id: kart.entryId, cari: o.cari, girdi });
  };

  const OLAY = {
    gun_gecti: async () => {},
    cari_ac: async o => ac.cari.set(o.cari, (await iste("post", `${W}/accounts`, { name: `Müşteri ${o.cari}`, type: "customer" })).id),
    teklif_yaz: async o =>
      listeyeYaz("offer", o.ad, { ...(o.cari === null ? { party: { name: `Yazılan ${o.ad}` } } : { accountId: cariNo(o.cari) }), issueDate: o.tarih, validUntil: o.gecerlilik || "" }, o.satirlar),
    teklif_duzenle: async o =>
      duzenle(ac.teklif, o.teklif, { ...(o.tarih ? { issueDate: o.tarih } : {}), ...("gecerlilik" in o ? { validUntil: o.gecerlilik || "" } : {}), ...("cari" in o ? { accountId: cariNo(o.cari) } : {}) }, o.satirlar),
    teklif_sil: async o => iste("del", `${T}/${al(ac.teklif, o.teklif).id}`),
    teklif_geri_yukle: async o => geriYukle("offer", al(ac.teklif, o.teklif).id),
    teklif_reddet: async o => gec(ac.teklif, o.teklif, "reject"),
    ret_geri_al: async o => gec(ac.teklif, o.teklif, "reopen"),
    teklif_kabul: async o => {
      const teklif = al(ac.teklif, o.teklif);
      const body = {
        orderDate: o.tarih,
        ...(o.miktarlar ? { lines: Object.entries(o.miktarlar).map(([satir, miktar]) => ({ id: al(teklif.satir, satir), qty: Number(miktar) })) } : {}),
        ...(o.cari && !o.yeniCari ? { accountId: cariNo(o.cari) } : {}),
        ...(o.onay ? { expiredOk: true } : {}),
      };
      const kabul = ek => iste("post", `${T}/${teklif.id}/accept`, { ...body, ...ek });
      // Adı benzeyen cari sorulursa olayın dediği yapılır: yeni cari açılır.
      const sonuc = await kabul({}).catch(error => {
        if (error.code !== "account-candidates" || !o.yeniCari) throw error;
        return kabul({ newAccount: true, seen: (error.body.candidates || error.body.details?.candidates || []).map(aday => aday.id) });
      });
      const siparis = sonuc.order;
      ac.siparis.set(o.siparis, { id: siparis.id, accountId: siparis.accountId, girdi: teklif.girdi, satir: new Map(siparis.lines.map(line => [teklif.ad.get(line.sourceLineId), line.id])), ad: new Map(siparis.lines.map(line => [line.id, teklif.ad.get(line.sourceLineId)])) });
      if (o.yeniCari) ac.cari.set(o.cari, sonuc.account.id);
    },
    siparis_yaz: async o => listeyeYaz("order", o.ad, { accountId: cariNo(o.cari), issueDate: o.tarih }, o.satirlar),
    siparis_duzenle: async o =>
      duzenle(ac.siparis, o.siparis, { ...(o.tarih ? { issueDate: o.tarih } : {}), ...("cari" in o ? { accountId: cariNo(o.cari) } : {}), ...(o.paraBirimi ? { currency: o.paraBirimi, rate: o.paraBirimi === "TRY" ? 1 : 40 } : {}) }, o.satirlar),
    siparis_sil: async o => iste("del", `${T}/${al(ac.siparis, o.siparis).id}`),
    siparis_geri_yukle: async o => geriYukle("order", al(ac.siparis, o.siparis).id),
    kalani_kapat: async o => gec(ac.siparis, o.siparis, "close"),
    yeniden_ac: async o => gec(ac.siparis, o.siparis, "open"),
    tahsilat: async o => paraYaz(o, { kind: "in", method: "cash", amount: o.tutar, date: o.tarih }),
    // Süren taksit kartı kendi borcunu taşır (cariye borç yazar).
    taksit_karti: async o => {
      const kart = await iste("post", `${W}/plans`, { name: `Kart ${o.ad}`, registeredOn: o.tarih, total: o.tutar, accountId: al(ac.cari, o.cari), mode: "auto", count: String(o.taksit.adet), firstDue: o.taksit.ilkVade, everyMonths: o.taksit.aralik });
      ac.kart.set(o.ad, { id: kart.id ?? kart.plan.id });
    },
    fatura_yaz: async o => {
      // Formda yalnız BAŞKA siparişin satırı kalırsa istekte formun siparişi görünmez; denenen iki siparişin karışması olduğu için formun kendi siparişinden bir satır eklenir (istek zaten reddedilir).
      if (o.siparis && o.satirlar?.length && o.satirlar.every(satir => satir.siparis && satir.siparis !== o.siparis)) {
        const kendi = [...al(ac.siparis, o.siparis).satir.keys()][0];
        o = { ...o, satirlar: [{ satir: kendi, miktar: "0.001" }, ...o.satirlar] };
      }
      // Siparişten açılıp bütün satırları koparılmış faturada kutu İŞARETSİZ gelir (karar N28: sıradan faturadır); model işaretli okur. Kutu burada elle işaretlenir, düşen tutar yine karşılaştırılır.
      if (o.siparis && o.taksit && !("onceAvansiDus" in o) && o.satirlar?.every(satir => satir.satir === null)) {
        kutuElle += 1;
        o = { ...o, onceAvansiDus: true };
      }
      const girdi = { accountId: o.accountId || (o.cari ? cariNo(o.cari) : al(ac.siparis, o.siparis).accountId), siparis: o.siparis || "", tarih: o.tarih, lines: o.lines || (await faturaSatirlari(o.satirlar, o.siparis)), taksit: o.taksit || null, pesin: o.pesin || "0", vade: o.vade || "", onceAvansiDus: o.onceAvansiDus, onay: o.onay };
      const fatura = await iste("post", `${W}/invoices`, { ...(await faturaGovdesi(girdi)), ...(o.tur === "taslak" ? { status: "draft" } : {}) });
      ac.fatura.set(o.ad, { id: fatura.id, girdi, taslak: o.tur === "taslak" });
    },
    taslagi_kaydet: async o => {
      const kayit = al(ac.fatura, o.fatura);
      const okunan = await iste("get", `${W}/invoices/${kayit.id}`);
      await iste("post", `${W}/invoices/${kayit.id}/issue`, { force: true, cashForce: true, stockForce: true, updatedAt: okunan.updatedAt, ...(o.onay ? { orderForce: true } : {}) });
      kayit.taslak = false;
    },
    // Kopyala: form kaynağın satırlarıyla dolu açılır, yeni fatura olarak kaydedilir; peşin ve taksit planı kopyalanmaz (OLAYLAR.md §2). Tekrarla ayrı bir iştir (belirli aralıkla taslak üretir).
    fatura_kopyala: async o => {
      if (o.yol === "tekrar") throw new YolYok("Tekrarla");
      // Form kaynağın kartından dolar: satırda sipariş bağı varsa (yalnız iptal edilmiş faturada) o da gelir.
      const kayit = al(ac.fatura, o.fatura);
      const kart = await iste("get", `${W}/invoices/${kayit.id}`);
      const lines = kart.lines.map((line, i) => ({ ad: kayit.girdi.lines[i].ad, itemId: line.itemId, name: line.name, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, vatRate: line.vatRate, ...(kart.status === "cancelled" && line.orderLineId ? { orderLineId: line.orderLineId } : {}) }));
      await OLAY.fatura_yaz({ ...o, siparis: null, cari: null, lines, accountId: kart.accountId });
      ac.fatura.get(o.ad).girdi.siparis = kayit.girdi.siparis;
    },
    fatura_duzenle: async o => {
      const kayit = al(ac.fatura, o.fatura);
      const girdi = {
        ...kayit.girdi, onceAvansiDus: o.onceAvansiDus, onay: o.onay, ...Object.fromEntries(["tarih", "pesin", "taksit", "vade"].filter(alan => alan in o).map(alan => [alan, o[alan]])),
        ...("cari" in o ? { accountId: cariNo(o.cari) } : {}), ...(o.satirlar ? { lines: await faturaSatirlari(o.satirlar, kayit.girdi.siparis) } : {}),
      };
      const okunan = await iste("get", `${W}/invoices/${kayit.id}`);
      const govde = { ...(await faturaGovdesi(girdi)), updatedAt: okunan.updatedAt };
      if (kayit.taslak) await iste("put", `${W}/invoices/${kayit.id}`, { ...govde, status: "draft" });
      else await iste("post", `${W}/invoices/${kayit.id}/edit`, govde);
      kayit.girdi = girdi;
    },
    fatura_iptal: async o => iste("post", `${W}/invoices/${al(ac.fatura, o.fatura).id}/cancel`, { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true }),
    fatura_sil: async o => iste("del", `${W}/invoices/${al(ac.fatura, o.fatura).id}?force=1&cashForce=1&stockForce=1`),
    fatura_geri_yukle: async o => {
      const kayit = al(ac.fatura, o.fatura);
      await iste("post", "/api/admin/trash/restore", { id: await copte(kayit.id), ...(o.onay ? { orderForce: true } : {}) });
      if (!kayit.taslak) throw new YolYok("silinen kaydedilmiş faturanın etkisiyle geri dönmesi (S-258-31)");
    },
    iade: async o => {
      const kayit = al(ac.fatura, o.fatura);
      const asil = await iste("get", `${W}/invoices/${kayit.id}`);
      // Aynı sipariş satırı faturada iki kalemse iade miktarı kalemlere sırayla dağıtılır.
      const lines = o.satirlar.flatMap(s => {
        let kalan = Number(s.miktar);
        return kayit.girdi.lines.flatMap((line, i) => {
          const qty = line.ad === s.satir ? Math.round(Math.min(kalan, Number(line.qty)) * 1000) / 1000 : 0;
          kalan -= qty;
          return qty > 0 ? [{ originLineId: asil.lines[i].id, qty }] : [];
        });
      });
      const iade = await iste("post", `${W}/invoices`, { kind: "sale_return", profile: "KAGIT", originalId: kayit.id, issueDate: o.tarih, status: "issued", lines, payment: { cash: [] }, force: true, cashForce: true, stockForce: true });
      ac.fatura.set(o.ad, { id: iade.id, girdi: { lines } });
    },
    iade_iptal: async o => iste("post", `${W}/invoices/${al(ac.fatura, o.iade).id}/cancel`, { reason: "yanlış", force: true, cashForce: true, stockForce: true }),
    tahsilat_degistir: async o => paraDegistir(o.tahsilat, o),
    borc_degistir: async o => paraDegistir(o.borc, o),
    tahsilat_sil: async o => iste("del", `${W}/accounts/${al(ac.cari, al(ac.para, o.tahsilat).cari)}/entries/${al(ac.para, o.tahsilat).id}`),
    borc_sil: async o => iste("del", `${W}/accounts/${al(ac.cari, al(ac.para, o.borc).cari)}/entries/${al(ac.para, o.borc).id}`),
    borc: async o => paraYaz(o, { kind: "debt", amount: o.tutar, date: o.tarih, dueDate: o.vade || "" }),
  };

  let sira = 0;
  async function durum(beklenen) {
    const out = { teklifler: {}, siparisler: {}, sipariste: {}, cariler: {}, faturalar: {}, digerBorclar: {} };
    const [teklifler, siparisler, stok] = await Promise.all([iste("get", `${T}?kind=offer`), iste("get", `${T}?kind=order`), iste("get", `${W}/stock`)]);
    const satir = new Map([...teklifler.items, ...siparisler.items].map(row => [row.id, row]));
    const no = number => ({ yil: Number(number.slice(3, 7)), sira: Number(number.slice(7)) });
    for (const [ad, { id }] of ac.teklif) out.teklifler[ad] = satir.has(id) ? { durum: satir.get(id).stateLabel, no: no(satir.get(id).number) } : { durum: "Silindi" };
    for (const [ad, kayit] of ac.siparis) {
      if (!satir.has(kayit.id)) {
        out.siparisler[ad] = { durum: "Silindi" };
        continue;
      }
      const belge = await oku(kayit.id);
      out.siparisler[ad] = { durum: belge.stateLabel, no: no(belge.number), satirlar: Object.fromEntries(belge.lines.map(line => [kayit.ad.get(line.id), { miktar: sayi(line.qty), faturalanan: sayi(line.invoiced), taslakta: sayi(line.draft), kalan: sayi(line.remaining) }])) };
    }
    const adlar = new Map(await Promise.all([...ac.urun].map(async ([anahtar, id]) => [await id, anahtar.split("|")[0]])));
    for (const urun of stok.items || stok) if (Number(urun.ordered) > 0 && adlar.has(urun.id)) out.sipariste[adlar.get(urun.id)] = sayi((Number(out.sipariste[adlar.get(urun.id)]) || 0) + Number(urun.ordered));
    const borclar = new Map();
    for (const ad of Object.keys(beklenen.cariler || {})) {
      if (!ac.cari.has(ad)) continue;
      const kart = await iste("get", `${W}/accounts/${ac.cari.get(ad)}`);
      out.cariler[ad] = { borc: lira(kurus(kart.totals.balance)) };
      for (const satir of kart.entries) borclar.set(satir.id, satir);
    }
    for (const [ad, b] of Object.entries(beklenen.digerBorclar || {})) {
      if (!b || "sus" in b) continue;
      if (ac.kart.has(ad)) out.digerBorclar[ad] = { taksitler: await taksitleri(ac.kart.get(ad).id) };
      else if (ac.para.has(ad)) out.digerBorclar[ad] = { kalan: lira(kurus(borclar.get(ac.para.get(ad).id)?.remaining)) };
    }
    for (const [ad, b] of Object.entries(beklenen.faturalar || {})) {
      if (!b || "sus" in b || !ac.fatura.has(ad)) continue;
      const cevap = await api.get(`${W}/invoices/${ac.fatura.get(ad).id}`);
      if (cevap.status === 404) {
        out.faturalar[ad] = { durum: "Silindi" };
        continue;
      }
      const f = cevap.data?.data ?? cevap.data;
      const durumAdi = { draft: "Taslak", issued: "Fatura", cancelled: "İptal" }[f.status];
      out.faturalar[ad] = { durum: durumAdi, siparis: f.order ? [...ac.siparis].find(([, kayit]) => kayit.id === f.order?.id)?.[0] || "?" : null };
      if (f.status !== "issued") continue;
      if (Array.isArray(b.taksitler)) {
        out.faturalar[ad].taksitler = f.plan ? await taksitleri(f.plan.id) : [];
        const dusen = kurus(f.payment.advance);
        Object.assign(out.faturalar[ad], { dusenAvans: lira(dusen), taksitlenecek: lira(kurus(f.payment.rest) - dusen) });
        // Düşen kısmın açık kalanı: faturanın açığı − taksitlerin kalanı.
        out.faturalar[ad].dusenKisimKalan = lira(kurus(f.open) - out.faturalar[ad].taksitler.reduce((toplam, t) => toplam + kurus(t.kalan), 0));
      }
      else if ("kalan" in b) out.faturalar[ad].kalan = lira(kurus(f.open));
    }
    return out;
  }
  return {
    async yurut(olay) {
      // Saat her olayda ilerler: aynı gün yazılan kayıtların sırası yazıldıkları andır; sabit saatte düzenlenen fatura yerini kaybetmiş görünür (ders 14).
      sira += 1;
      server.clock.set(new Date(new Date(`${olay.bugun}T09:00:00`).getTime() + sira * 1000));
      if (!OLAY[olay.olay]) throw new YolYok(olay.olay);
      await OLAY[olay.olay](olay);
    },
    durum,
    kapat: () => server.close(),
  };
}

/** Programın yanıtı → modelin red sınıfı (OLAYLAR.md §3). Bilinmeyen ileti "?" kalır ve fark sayılır. */
function redSinifi(olay, error) {
  const { code } = error;
  const metin = error.message;
  if (code === "offer-expired") return "sure_onayi";
  if (code === "offer-accepted") return "siparise_donmus";
  if (code === "offer-rejected") return "reddedilmis_teklif";
  if (code === "accept-qty") return /artırılamaz/.test(metin) ? "miktar_artisi" : "bos_kabul";
  if (code === "order-account-required") return olay.cari ? "cari_yok" : "cari_zorunlu";
  if (code === "order-closed") return "siparis_kapali";
  if (code === "order-exceeds") return "fazla_onayi";
  if (code === "order-mixed") return "karisik_siparis";
  if (code === "order-deleted") return "siparis_silinmis";
  if (code === "order-account") return "cari_degistirilemez";
  if (code === "offer-state") return /reddedilmiş değil/.test(metin) ? "reddedilmis_degil" : "durum_uygun_degil";
  if (/yeniden kabul edilmiş/.test(metin)) return "baska_siparis_yasiyor";
  if (code === "order-invoiced") {
    if (/carisi değiştirilemez/.test(metin)) return "cari_degistirilemez";
    if (/para birimi değiştirilemez/.test(metin)) return "para_birimi_degistirilemez";
    if (/siparişten çıkarılamaz/.test(metin)) return "faturali_satir_silinemez";
    if (/(ürünü|birimi) değiştirilemez/.test(metin)) return "faturali_satir_urunu";
    if (/bundan az olamaz/.test(metin)) return "faturalananin_altinda";
    return "yasayan_fatura";
  }
  if (code === "invoice-cancelled") return "zaten_iptal";
  if (code === "invoice-draft") return "taslak_iptal";
  if (code === "invoice-has-returns" || (code === "invoice-locked" && /iade faturası var/.test(metin))) return "iade_var";
  if (code === "invoice-not-issued" || code === "repeat-invalid" || (code === "invoice-locked" && /iptali Ana Defter'e yazıldı/.test(metin))) return "iptal_edilmis";
  if (code === "chronology" || code === "invoice-restore-chronology") return "numara_tarih_sirasi";
  if (code === "due-before-start" || code === "due-date-before") return "vade_once";
  if (code === "invoice-paid-elsewhere") return "odeme_sayilmis";
  if (/^\d+ Geçerlilik .* teklif tarihinden .* önce olamaz/.test(metin)) return "gecerlilik_once";
  return `? ${metin}`;
}

/** Siparişten kesilen faturaları, kesildikleri andaki sipariş satırlarıyla siparişsiz faturaya çevirir. Reddedilen düzenleme satırları değiştirmez: hüküm, modelin kısaltılmamış dizideki kaydından okunur. */
function siparissiz(olaylar, kayitlar) {
  const siparis = new Map();
  const teklif = new Map();
  const fatura = new Map();
  const satirlariYaz = (kayit, liste) => (kayit.satir = new Map(liste.map(s => [s.satir, s])));
  const cevir = (liste, s) => liste.map(satir => (satir.satir === null ? satir : { satir: null, urun: satir.urun ?? s?.satir.get(satir.satir)?.urun ?? null, miktar: satir.miktar, birimFiyat: satir.birimFiyat ?? s?.satir.get(satir.satir)?.birimFiyat }));
  const out = [];
  for (const [i, olay] of olaylar.entries()) {
    const o = structuredClone(olay);
    delete o.bekle;
    const oldu = kayitlar[i].sonuc === "kabul";
    if (o.olay === "teklif_yaz") satirlariYaz(teklif.set(o.ad, { cari: o.cari }).get(o.ad), o.satirlar);
    if (o.olay === "teklif_duzenle" && o.satirlar && oldu) satirlariYaz(teklif.get(o.teklif), o.satirlar);
    if (o.olay === "teklif_kabul" && oldu) siparis.set(o.siparis, { cari: o.cari || teklif.get(o.teklif).cari, satir: teklif.get(o.teklif).satir });
    if (o.olay === "siparis_yaz") satirlariYaz(siparis.set(o.ad, { cari: o.cari }).get(o.ad), o.satirlar);
    if (o.olay === "siparis_duzenle" && oldu) {
      if (o.satirlar) satirlariYaz(siparis.get(o.siparis), o.satirlar);
      if (o.cari) siparis.get(o.siparis).cari = o.cari;
    }
    if (o.olay === "fatura_yaz") {
      const s = o.siparis ? siparis.get(o.siparis) : null;
      if (s) Object.assign(o, { siparis: null, cari: s.cari, satirlar: cevir(o.satirlar, s) });
      delete o.onceAvansiDus;
      delete o.onay;
      fatura.set(o.ad, s);
    }
    if (o.olay === "fatura_duzenle") {
      if (o.satirlar) o.satirlar = cevir(o.satirlar, fatura.get(o.fatura));
      delete o.onceAvansiDus;
      delete o.onay;
    }
    if (o.olay === "fatura_kopyala") {
      delete o.onceAvansiDus;
      delete o.onay;
      fatura.set(o.ad, fatura.get(o.fatura));
    }
    out.push(o);
  }
  return out;
}

/** Beklenen ↔ okunan; { denetim, susan, farklar }. Beklenendeki her yazılı alan karşılaştırılır; sus / null sayılır. */
function karsilastir(beklenen, okunan) {
  const out = { denetim: 0, susan: 0, farklar: [] };
  const bak = (yol, b, o) => {
    if (b === null || (b && typeof b === "object" && "sus" in b)) return void (out.susan += 1);
    if (b && typeof b === "object" && !Array.isArray(b)) {
      for (const key of Object.keys(b)) bak(`${yol}.${key}`, b[key], o?.[key]);
      return;
    }
    if (Array.isArray(b) && b.some(oge => oge && typeof oge === "object")) {
      // Taksit listesi: önce sayısı, sonra öğe öğe; modelin sustuğu (null) alan sayılır, öbürleri karşılaştırılır.
      out.denetim += 1;
      if (!Array.isArray(o) || o.length !== b.length) return void out.farklar.push(`${yol}: beklenen ${b.length} öğe, program ${Array.isArray(o) ? o.length : JSON.stringify(o)}`);
      b.forEach((oge, i) => bak(`${yol}[${i + 1}]`, oge, o[i]));
      return;
    }
    out.denetim += 1;
    const ayni = typeof b === "string" && /^-?\d+(\.\d+)?$/.test(b) ? Number(b) === Number(o ?? "x") : JSON.stringify(b) === JSON.stringify(o);
    if (!ayni) out.farklar.push(`${yol}: beklenen ${JSON.stringify(b)}, program ${JSON.stringify(o)}`);
  };
  for (const [ad, b] of Object.entries(beklenen.teklifler || {})) bak(`teklif ${ad}`, b?.durum === "Silindi" ? { durum: "Silindi" } : b, okunan.teklifler[ad]);
  for (const [ad, b] of Object.entries(beklenen.siparisler || {})) bak(`sipariş ${ad}`, b?.durum === "Silindi" ? { durum: "Silindi" } : b, okunan.siparisler[ad]);
  if (beklenen.sipariste && !("sus" in beklenen.sipariste)) for (const ad of new Set([...Object.keys(beklenen.sipariste), ...Object.keys(okunan.sipariste)])) bak(`siparişte ${ad}`, ad in beklenen.sipariste ? beklenen.sipariste[ad] : "0", okunan.sipariste[ad] ?? "0");
  for (const [ad, b] of Object.entries(beklenen.cariler || {})) if (b && !("sus" in b)) bak(`cari ${ad}`, { borc: b.borc }, okunan.cariler[ad]);
  for (const [ad, b] of Object.entries(beklenen.digerBorclar || {})) bak(`borç ${ad}`, b, okunan.digerBorclar[ad]);
  for (const [ad, b] of Object.entries(beklenen.faturalar || {})) {
    if (!b || "sus" in b) bak(`fatura ${ad}`, b, null);
    else bak(`fatura ${ad}`, Object.fromEntries(["durum", "siparis", ...(b.durum === "Fatura" ? ["taksitler", "dusenAvans", "taksitlenecek", "dusenKisimKalan", "kalan"] : [])].filter(alan => alan in b && !(b.durum === "Silindi" && alan !== "durum")).map(alan => [alan, b[alan]])), okunan.faturalar[ad]);
  }
  return out;
}

const dosyalar = argv.filter((a, i) => a.endsWith(".json") && argv[i - 1] !== "--cikti");
const KISALT = argv.includes("--yolu-olan") || argv.includes("--siparissiz");
const isler = [];
if (opt("--tohum")) {
  const [bas, son = bas] = opt("--tohum").split("-").map(Number);
  for (let tohum = bas; tohum <= son; tohum += 1) isler.push({ ad: `tohum ${tohum}`, metin: JSON.stringify(py("uretici.py", ["--tohum", String(tohum), "--islem", opt("--islem", "60"), ...(argv.includes("--devirsiz") ? ["--devirsiz"] : [])])) });
} else for (const dosya of dosyalar.length ? dosyalar : readdirSync(path.join(HERE, "senaryolar")).filter(ad => ad.endsWith(".json")).sort().map(ad => path.join(HERE, "senaryolar", ad))) isler.push({ ad: path.basename(dosya, ".json"), metin: readFileSync(dosya, "utf8") });

const toplam = { senaryo: 0, olay: 0, kalanOlay: 0, denetim: 0, fark: 0, susan: 0, yolYok: new Map(), tam: 0, cikarilan: 0, susanOlay: new Map() };
for (const is of isler) {
  const senaryo = JSON.parse(is.metin);
  const girdi = path.join(ARA, "senaryo.json");
  if (argv.includes("--siparissiz")) {
    writeFileSync(girdi, is.metin);
    senaryo.olaylar = siparissiz(senaryo.olaylar, py("model.py", [girdi]));
  }
  if (KISALT) {
    const once = senaryo.olaylar.length;
    // Tekrarla ve silinmiş KAYDEDİLMİŞ faturanın geri yüklenmesi (bugün etkisiz döner; S-258-31) de çıkar; taslağın geri yüklenmesi yürür.
    const taslak = new Set();
    senaryo.olaylar = senaryo.olaylar.filter(olay => {
      if (olay.tur === "taslak") taslak.add(olay.ad);
      if (olay.olay === "taslagi_kaydet") taslak.delete(olay.fatura);
      return YOLU_OLAN.has(olay.olay) && olay.yol !== "tekrar" && !(olay.olay === "fatura_geri_yukle" && !taslak.has(olay.fatura));
    });
    toplam.cikarilan += once - senaryo.olaylar.length;
  }
  let kayitlar = null;
  while (!kayitlar) {
    writeFileSync(girdi, JSON.stringify(senaryo));
    try {
      kayitlar = py("model.py", [girdi]);
    } catch (error) {
      // Kısaltılmış dizide sırası bozulan olay (ör. artık silinebilen siparişe yazma) da çıkarılır; başka hata koşuyu durdurur.
      const sira = KISALT ? /SenaryoHatasi: olay (\d+) /.exec(String(error.stderr))?.[1] : null;
      if (!sira) throw error;
      senaryo.olaylar.splice(Number(sira) - 1, 1);
      toplam.cikarilan += 1;
    }
  }
  const program = await surucu(senaryo.olaylar[0].bugun);
  const farklar = [];
  let durdu = "";
  try {
    for (const [i, olay] of senaryo.olaylar.entries()) {
      const b = kayitlar[i];
      let sonuc = "kabul";
      let neden = "";
      try {
        await program.yurut(olay);
      } catch (error) {
        if (error instanceof YolYok) {
          durdu = error.message;
          toplam.yolYok.set(durdu, (toplam.yolYok.get(durdu) || 0) + 1);
          toplam.kalanOlay += senaryo.olaylar.length - i;
          break;
        }
        if (!(error instanceof Red)) {
          if (b.sonuc !== "sus" && !/açılmamış/.test(error.message)) throw error;
          durdu = `modelin sustuğu belgeye bağlı olay (${olay.olay})`;
          toplam.kalanOlay += senaryo.olaylar.length - i;
          break;
        }
        sonuc = "red";
        neden = redSinifi(olay, error);
      }
      toplam.olay += 1;
      const yer = `${i + 1}. ${olay.olay}`;
      if (b.sonuc === "sus") {
        const ne = `${olay.olay} (${b.nedenler}) → program ${sonuc}`;
        toplam.susanOlay.set(ne, (toplam.susanOlay.get(ne) || 0) + 1);
      } else toplam.denetim += 1;
      if (b.sonuc === "sus") {
        // Model susuyor: programın yanıtı karşılaştırılmaz, yazılır.
      } else if (b.sonuc !== sonuc) farklar.push(`${yer}: beklenen ${b.sonuc}${b.nedenler?.length ? ` (${b.nedenler})` : ""}, program ${sonuc}${neden ? ` (${neden})` : ""}`);
      else if (sonuc === "red" && !b.nedenler.includes(neden)) farklar.push(`${yer}: ret nedeni beklenen ${b.nedenler}, program ${neden}`);
      const k = karsilastir(b.durum, await program.durum(b.durum));
      toplam.denetim += k.denetim;
      toplam.susan += k.susan;
      farklar.push(...k.farklar.map(satir => `${yer}: ${satir}`));
      if (farklar.length) break; // ilk ayrılan olaydan sonrası aynı farkın izidir
    }
  } finally {
    await program.kapat();
  }
  toplam.senaryo += 1;
  toplam.fark += farklar.length;
  if (!durdu && !farklar.length) toplam.tam += 1;
  console.log(`${farklar.length ? "✗" : durdu ? "…" : "✓"} ${is.ad}${durdu ? ` · durdu: ${durdu}` : ""}`);
  for (const satir of farklar.slice(0, 12)) console.log(`    ${satir}`);
  if (CIKTI && farklar.length) writeFileSync(path.join(CIKTI, `${is.ad.replaceAll(" ", "-")}.json`), JSON.stringify({ senaryo, farklar }, null, 1));
}
console.log(`\n${toplam.senaryo} senaryo (${toplam.tam} baştan sona) · ${toplam.olay} olay yürütüldü, ${toplam.kalanOlay} olay yürütülmedi · modelin sustuğu alan ${toplam.susan}${toplam.cikarilan ? ` · yolu olmadığı için diziden çıkarılan ${toplam.cikarilan}` : ""}`);
for (const [ne, n] of toplam.susanOlay) console.log(`  model sustu: ${ne} · ${n} kez`);
if (kutuElle) console.log(`kutusu elle işaretlenen (bütün satırları kopuk ilk kayıt, N28): ${kutuElle}`);
if (toplam.yolYok.size) console.log(`programda daha olmayan yolda duran: ${[...toplam.yolYok].map(([ad, n]) => `${ad} ${n}`).join(" · ")}`);
console.log(`${toplam.denetim - toplam.fark}/${toplam.denetim} denetim geçti`);
rmSync(ARA, { recursive: true, force: true });
process.exit(toplam.fark ? 1 : 0);
