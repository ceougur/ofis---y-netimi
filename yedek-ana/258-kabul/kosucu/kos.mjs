#!/usr/bin/env node
// Bağımsız TEKLİF / SİPARİŞ kâhini — kara kutu koşucusu (2.5.8). Olay dili ve beklenen çıktı OLAYLAR.md'de; beklenen her sayı model.py'den gelir (programın kodunu görmeden yazıldı), koşucu sayı HESAPLAMAZ.
//   node test/bagimsiz/siparis/kos.mjs [senaryo.json …] [--tohum 1-5 --islem 60] [--yolu-olan] [--cikti <klasör>]
// Her senaryo ayrı, boş bir programda yürür; olaylar programın gerçek HTTP uçlarıyla gönderilir, her olaydan sonra durum programın KENDİ uçlarından okunup modelinkiyle karşılaştırılır.
// Programda daha olmayan yol (ör. siparişten fatura) senaryoyu orada durdurur: "YOL YOK" sayılır, geçti sayılmaz (ders 62). Modelin sustuğu (sus / null) alanlar da sayılır.
// --yolu-olan: programda daha olmayan yolların olayları diziden baştan çıkarılır (model de kısaltılmış diziyi okur); çıkarılan olay sayısı yazılır.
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
// Programda yolu olan olaylar (surucu OLAY); siparişten fatura paketi gelince büyür.
const YOLU_OLAN = new Set(["gun_gecti", "cari_ac", "teklif_yaz", "teklif_duzenle", "teklif_sil", "teklif_geri_yukle", "teklif_reddet", "ret_geri_al", "teklif_kabul", "siparis_yaz", "siparis_duzenle", "siparis_sil", "siparis_geri_yukle", "kalani_kapat", "yeniden_ac", "tahsilat", "borc", "tahsilat_degistir", "tahsilat_sil", "borc_degistir", "borc_sil"]);
class Red extends Error {
  constructor(status, body) {
    super(`${status} ${body?.error || body?.message || ""}`);
    Object.assign(this, { status, code: body?.code || body?.details?.code || "", body });
  }
}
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
  const eslesme = (ayrinti, liste) => ({ id: ayrinti.id, satir: new Map(liste.map((s, i) => [s.satir, ayrinti.lines[i].id])), ad: new Map(ayrinti.lines.map((line, i) => [line.id, liste[i].satir])) });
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
  };
  const gec = async (harita, ad, yol) => iste("post", `${T}/${al(harita, ad).id}/${yol}`, {});
  const geriYukle = async (tur, id) => iste("post", "/api/admin/trash/restore", { type: tur, id: `${tur}:${id}` });

  const paraDegistir = async (ad, o) => {
    const kayit = al(ac.para, ad);
    const yeni = { ...kayit.girdi, ...(o.tutar ? { amount: o.tutar } : {}), ...(o.tarih ? { date: o.tarih } : {}), ...(o.vade ? { dueDate: o.vade } : {}) };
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
      const sonuc = await iste("post", `${T}/${teklif.id}/accept`, body);
      const siparis = sonuc.order;
      ac.siparis.set(o.siparis, { id: siparis.id, satir: new Map(siparis.lines.map(line => [teklif.ad.get(line.sourceLineId), line.id])), ad: new Map(siparis.lines.map(line => [line.id, teklif.ad.get(line.sourceLineId)])) });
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
    tahsilat_degistir: async o => paraDegistir(o.tahsilat, o),
    borc_degistir: async o => paraDegistir(o.borc, o),
    tahsilat_sil: async o => iste("del", `${W}/accounts/${al(ac.cari, al(ac.para, o.tahsilat).cari)}/entries/${al(ac.para, o.tahsilat).id}`),
    borc_sil: async o => iste("del", `${W}/accounts/${al(ac.cari, al(ac.para, o.borc).cari)}/entries/${al(ac.para, o.borc).id}`),
    borc: async o => paraYaz(o, { kind: "debt", amount: o.tutar, date: o.tarih, dueDate: o.vade || o.tarih }),
  };

  async function durum(beklenen) {
    const out = { teklifler: {}, siparisler: {}, sipariste: {}, cariler: {} };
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
    for (const ad of Object.keys(beklenen.cariler || {})) {
      if (!ac.cari.has(ad)) continue;
      const kart = await iste("get", `${W}/accounts/${ac.cari.get(ad)}`);
      out.cariler[ad] = { borc: lira(kurus(kart.totals.balance)) };
    }
    return out;
  }
  return {
    async yurut(olay) {
      server.clock.set(`${olay.bugun}T09:00:00`);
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
  if (code === "offer-state") return /reddedilmiş değil/.test(metin) ? "reddedilmis_degil" : "durum_uygun_degil";
  if (/yeniden kabul edilmiş/.test(metin)) return "baska_siparis_yasiyor";
  return `? ${metin}`;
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
    out.denetim += 1;
    const ayni = typeof b === "string" && /^-?\d+(\.\d+)?$/.test(b) ? Number(b) === Number(o ?? "x") : JSON.stringify(b) === JSON.stringify(o);
    if (!ayni) out.farklar.push(`${yol}: beklenen ${JSON.stringify(b)}, program ${JSON.stringify(o)}`);
  };
  for (const [ad, b] of Object.entries(beklenen.teklifler || {})) bak(`teklif ${ad}`, b?.durum === "Silindi" ? { durum: "Silindi" } : b, okunan.teklifler[ad]);
  for (const [ad, b] of Object.entries(beklenen.siparisler || {})) bak(`sipariş ${ad}`, b?.durum === "Silindi" ? { durum: "Silindi" } : b, okunan.siparisler[ad]);
  if (beklenen.sipariste && !("sus" in beklenen.sipariste)) for (const ad of new Set([...Object.keys(beklenen.sipariste), ...Object.keys(okunan.sipariste)])) bak(`siparişte ${ad}`, ad in beklenen.sipariste ? beklenen.sipariste[ad] : "0", okunan.sipariste[ad] ?? "0");
  for (const [ad, b] of Object.entries(beklenen.cariler || {})) if (b && !("sus" in b)) bak(`cari ${ad}`, { borc: b.borc }, okunan.cariler[ad]);
  return out;
}

const dosyalar = argv.filter((a, i) => a.endsWith(".json") && argv[i - 1] !== "--cikti");
const isler = [];
if (opt("--tohum")) {
  const [bas, son = bas] = opt("--tohum").split("-").map(Number);
  for (let tohum = bas; tohum <= son; tohum += 1) isler.push({ ad: `tohum ${tohum}`, metin: JSON.stringify(py("uretici.py", ["--tohum", String(tohum), "--islem", opt("--islem", "60"), ...(argv.includes("--devirsiz") ? ["--devirsiz"] : [])])) });
} else for (const dosya of dosyalar.length ? dosyalar : readdirSync(path.join(HERE, "senaryolar")).filter(ad => ad.endsWith(".json")).sort().map(ad => path.join(HERE, "senaryolar", ad))) isler.push({ ad: path.basename(dosya, ".json"), metin: readFileSync(dosya, "utf8") });

const toplam = { senaryo: 0, olay: 0, kalanOlay: 0, denetim: 0, fark: 0, susan: 0, yolYok: new Map(), tam: 0, cikarilan: 0, susanOlay: new Map() };
for (const is of isler) {
  const senaryo = JSON.parse(is.metin);
  if (argv.includes("--yolu-olan")) {
    const once = senaryo.olaylar.length;
    senaryo.olaylar = senaryo.olaylar.filter(olay => YOLU_OLAN.has(olay.olay));
    toplam.cikarilan += once - senaryo.olaylar.length;
  }
  const girdi = path.join(ARA, "senaryo.json");
  let kayitlar = null;
  while (!kayitlar) {
    writeFileSync(girdi, JSON.stringify(senaryo));
    try {
      kayitlar = py("model.py", [girdi]);
    } catch (error) {
      // Kısaltılmış dizide sırası bozulan olay (ör. artık silinebilen siparişe yazma) da çıkarılır; başka hata koşuyu durdurur.
      const sira = argv.includes("--yolu-olan") ? /SenaryoHatasi: olay (\d+) /.exec(String(error.stderr))?.[1] : null;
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
if (toplam.yolYok.size) console.log(`programda daha olmayan yolda duran: ${[...toplam.yolYok].map(([ad, n]) => `${ad} ${n}`).join(" · ")}`);
console.log(`${toplam.denetim - toplam.fark}/${toplam.denetim} denetim geçti`);
rmSync(ARA, { recursive: true, force: true });
process.exit(toplam.fark ? 1 : 0);
