// 2.5.5 para-1 (docs/devir/2.5.5-DEVAM/para-1-girdi.md) — İKİZ DOSYA sürücüsü: AYNI adımlar iki dosyada, yalnız programın kendi API'siyle. Biri devredilmez (05.01.2027'de Dönem Kilidi 31.12.2026'ya
// konur), öbürü aynı gün programın KENDİ devriyle devredilir. Beklenen sayılar testlerde ELLE yazılıdır; iki dosya ayrıca birbiriyle karşılaştırılır.
// Adım: [gün, işlev(p, o), { once: devirden / kilitten önce }]; o.C cari, o.k kartlar, o.f faturalar, o.c çekler (açılış sırasıyla). Tutarlar TL.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { boot } from "../banka-210-ortak.mjs";
import { previewOf } from "./devir-d4b1-ortak.mjs";
import { waitJob } from "./devir-d4b2-ortak.mjs";
import { liveOf } from "./devir-d4c1-ortak.mjs";
import { islemler, kurus, raporSatirlari, saat } from "./para-254-ortak.mjs";
import { createLogger } from "../../server/lib/logger.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const DEVIR_GUNU = "2027-01-05";
export const SON_GUN = "2026-12-31";
export const [OCAK, SUBAT, MAYIS] = ["2027-01-20", "2027-02-20", "2027-05-12"];
/** "10.12" → 2026-12-10, "08.01" → 2027-01-08 (kasım, aralık 2026; öbür aylar 2027). */
export const g = kisa => {
  const [gun, ay] = kisa.split(".");
  return `${Number(ay) >= 9 ? "2026" : "2027"}-${ay}-${gun}`;
};

const kartIstegi = (p, o, sira, url, body, method = "post") => p.ok(`kart ${url}`, p.api[method](p.w(`plans/${o.k[sira]}${url}`), body));
const taksitNo = async (p, o, sira, no) => (await p.ok("kart", p.api.get(p.w(`plans/${o.k[sira]}`)))).items[no - 1].id;
export const fatura = (gun, tutar, vade = "") => [g(gun), async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), 1, { rest: "open" }, { fiyat: tutar, vade: vade ? g(vade) : "" })); }];
export const alis = (gun, tutar, vade = "") => [g(gun), async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), 1, { rest: "open" }, { kind: "purchase", fiyat: tutar, vade: vade ? g(vade) : "" })); }];
/** 100'lük kalemlerle açık fatura (iadeye uygun). */
export const parcaliFatura = (gun, tutar, vade = "") => [g(gun), async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), tutar / 10, { rest: "open" }, { fiyat: 10, vade: vade ? g(vade) : "" })); }];
/** Taksitli fatura (faturanın kendi kartı). */
export const taksitliFatura = (gun, tutar, adet, ilkVade) => [g(gun), async (p, o) => {
  const f = await p.fatura(o.C, g(gun), tutar / 10, { cash: [], rest: "installments", installments: { count: adet, firstDue: g(ilkVade), everyMonths: 1 } }, { fiyat: 10 });
  o.f.push(f);
  o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
}];
/** Elle açılan yeni borç kartı: adet × tutar, aylık. */
export const kart = (gun, adet, tutar, ilkVade) => [g(gun), async (p, o) => { o.k.push(await p.kart(o.C, g(gun), adet * tutar, adet, g(ilkVade))); }];
/** Taksitleri elle yazılan yeni borç kartı: [[vade, tutar] …]; toplamdan artan taksitlere bölünmemiş kalandır. */
export const elleKart = (gun, toplam, taksitler) => [g(gun), async (p, o) => {
  const { id, plan } = await p.ok("kart", p.api.post(p.w("plans"), { accountId: o.C, name: "Kart", total: String(toplam), mode: "manual", registeredOn: g(gun) }));
  o.k.push(id ?? plan.id);
  for (const [vade, tutar] of taksitler) await kartIstegi(p, o, o.k.length - 1, "/items", { dueDate: g(vade), amount: String(tutar) });
}];
export const borcKarti = (gun, kayit, toplam, adet, ilkVade) => [g(gun), async (p, o) => { o.k.push(await p.borcKarti(o.C, g(kayit), toplam, adet, g(ilkVade))); }];
export const tahsilat = (gun, tutar) => [g(gun), (p, o) => p.kayit(o.C, "in", tutar, g(gun))];
export const odeme = (gun, tutar) => [g(gun), (p, o) => p.kayit(o.C, "out", tutar, g(gun))];
export const borcYaz = (gun, tutar, vade = "") => [g(gun), (p, o) => p.kayit(o.C, "debt", tutar, g(gun), vade ? { dueDate: g(vade) } : {})];
export const supheli = (gun, tutar) => [g(gun), (p, o) => p.supheli(o.C, tutar, g(gun))];
/** Şüpheliden Çıkar: tutar verilirse o tutardaki kayıt, yoksa ilk açık kayıt. */
export const supheliyiCoz = (gun, tutar = 0) => [g(gun), async (p, o) => {
  const { records } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
  const kayit = records.find(row => row.status === "open" && (!tutar || kurus(row.amount) === tutar * 100));
  await p.ok("Şüpheliden Çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${kayit.id}/release`), { date: g(gun), reason: "other", note: "x" }));
}];
export const karttan = (gun, sira, tutar) => [g(gun), (p, o) => p.karttan(o.C, tutar, g(gun), o.k[sira])];
/** Kartın no'lu taksitine (1'den) yazılan tahsilat. */
export const taksite = (gun, sira, no, tutar) => [g(gun), async (p, o) => { await kartIstegi(p, o, sira, "/entries", { kind: "in", amount: String(tutar), method: "cash", date: g(gun), itemId: await taksitNo(p, o, sira, no), similarOk: true, cashForce: true }); }];
export const taksitIadesi = (gun, sira, tutar) => [g(gun), (p, o) => kartIstegi(p, o, sira, "/entries", { kind: "out", amount: String(tutar), method: "cash", date: g(gun), similarOk: true, cashForce: true })];
export const dagit = (gun, sira, adet, ilkVade) => [g(gun), (p, o) => kartIstegi(p, o, sira, "/distribute", { count: adet, firstDue: g(ilkVade), everyMonths: 1 })];
/** Tek taksitin vadesi değişir. */
export const taksitVadesi = (gun, sira, no, vade) => [g(gun), async (p, o) => p.ok("taksit", p.api.put(p.w(`plans/${o.k[sira]}/items/${await taksitNo(p, o, sira, no)}`), { dueDate: g(vade) }))];
/** Kartı Kapat — Borçta Kalsın. */
export const kartiKapat = (gun, sira) => [g(gun), (p, o) => kartIstegi(p, o, sira, "", { status: "closed" }, "put")];
/** + Tahsilat, 'Kapatılacak Fatura' = sira'ncı fatura (devirli dosyada onun devir kalemi); beklenenKod verilirse isteğin o kodla reddi. */
export const faturaya = (gun, sira, tutar, { red = "" } = {}) => [g(gun), async (p, o) => {
  const aday = (await p.secici(o.C)).find(row => row.no === o.f[sira].no);
  assert.ok(aday, `Kapatılacak Fatura listesinde ${o.f[sira].no} yok`);
  const istek = { kind: "in", amount: String(tutar), date: g(gun), note: `bağlı ${tutar}`, method: "cash", similarOk: true, cashForce: true, invoiceId: aday.id };
  const res = await p.api.post(p.w(`accounts/${o.C}/entries`), istek);
  (o.yanit ||= []).push({ status: res.status, code: res.code || "", ileti: res.error || res.data?.error || "" });
  if (red) return assert.equal(res.code || res.data?.code, red, JSON.stringify(res.data).slice(0, 300));
  assert.equal(res.status, 200, `faturaya bağlı ${tutar}: ${JSON.stringify(res.data).slice(0, 400)}`);
}];
/** Satıştan iade: 10'luk birimlerle tutar. */
export const iade = (gun, sira, tutar) => [g(gun), async (p, o) => { o.i = [...(o.i || []), await p.iade(o.C, o.f[sira], g(gun), tutar / o.f[sira].fiyat)]; }];
export const cek = (gun, tutar, vade, ek = {}) => [g(gun), async (p, o) => {
  o.c = [...(o.c || []), (await p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(tutar), issueDate: g(gun), dueDate: g(vade), serialNo: `${o.ad}-${(o.c || []).length}`, bank: "Ziraat", ...ek }))).id];
}];
export const karsiliksiz = (gun, sira) => [g(gun), (p, o) => p.ok("karşılıksız", p.api.post(p.w(`cheques/${o.c[sira]}/actions`), { action: "bounce", date: g(gun), method: "cash", cashForce: true }))];
/** Aynı gün yazılan iki belgenin kayıt anı kesin ayrılsın. */
export const araVer = gun => [g(gun), () => new Promise(resolve => { setTimeout(resolve, 20); })];
export const once = adim => [adim[0], adim[1], { once: true }];
export const elle = (gun, f) => [g(gun), f];

// Sunucunun uyarı günlüğü: devir beklenmeyen bir hatayla durursa ekrandaki cümle nedeni söylemez, asıl hata günlüktedir.
const uyarilar = [];
const gunluk = () => Object.assign(createLogger("silent"), { warn: (...x) => uyarilar.push(x.map(String).join(" ")) });
export async function devret(api, company, cutoff = SON_GUN, option = "borc-alacak") {
  const govde = { company, cutoff, option };
  const onizleme = await previewOf(api, govde);
  assert.equal(onizleme.state, "done", `ön izleme ${cutoff}: ${JSON.stringify(onizleme.error || {}).slice(0, 400)}`);
  const basla = await api.post("/api/admin/devir/uygula", { ...govde, previewId: onizleme.id });
  assert.equal(basla.status, 200, `devir ${cutoff}: ${JSON.stringify(basla.data).slice(0, 600)}`);
  const is = await waitJob(api, basla.data.id);
  assert.equal(is.state, "done", `devir ${cutoff}: ${uyarilar.length ? `${uyarilar.at(-1).slice(0, 700)} · ` : ""}${JSON.stringify(is.nedenler || is.error || is).slice(0, 900)}`);
  return is;
}

export const sorgu = (dosya, sql, ...args) => {
  const db = new DatabaseSync(dosya, { readOnly: true });
  try {
    return db.prepare(sql).all(...args).map(row => ({ ...row }));
  } finally {
    db.close();
  }
};

/** Her carinin bütün ekranlarda ve raporlarda görünen hâli. */
export async function gorunum(p, O, { raporlu = true } = {}) {
  const raporlar = {};
  const adlar = Object.values(O).map(o => o.ad);
  if (raporlu) for (const [id, sorgular] of [["alacak-yaslandirma", [""]], ["taksit-kartlari", ["planStatus=all"]], ["taksit-vadeleri", ["from=2026-01-01&to=2027-03-31", "from=2027-04-01&to=2030-12-31"]], ["geciken-taksitler", [""]]]) {
    const satirlar = [];
    for (const s of sorgular) {
      const rapor = await p.rapor(id, s);
      assert.equal(rapor.rows.length, rapor.total, `${id}: rapor kesilmemiş`);
      satirlar.push(...raporSatirlari(id, rapor));
    }
    raporlar[id] = Object.fromEntries(adlar.map(ad => [ad, satirlar.filter(row => row.includes(ad)).map(row => row.map(String))]));
  }
  const liste = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts;
  const sonuc = {};
  for (const [no, o] of Object.entries(O)) {
    const cari = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
    const t = cari.totals;
    const kartlar = [];
    for (const id of o.k) kartlar.push(await p.taksitler(id));
    const { records } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
    const satir = liste.find(row => row.id === o.C);
    sonuc[no] = {
      bakiye: kurus(t.balance), gecikmis: kurus(t.overdueDebt), geciken: t.overdueDebtCount, supheli: records.filter(row => row.status === "open").reduce((sum, row) => sum + row.remainingMinor, 0), kuyrukSupheli: kurus(t.doubtfulQueue),
      kartlar, acikFaturalar: (await p.acikFaturalar(o.C)).satirlar, liste: { bakiye: kurus(satir.balance), gecikmis: kurus(satir.overdueDebt ?? satir.overdue) },
      ...Object.fromEntries(Object.entries(raporlar).map(([id, satirlar]) => [id, satirlar[o.ad]])),
    };
  }
  return sonuc;
}
const taksitler = kart => kart.satirlar.map(row => Number(row.split("→")[1]) / 100).join(",");
/** Okuma → "gecikmiş · kart / kart" (TL). */
export const ozet = r => `${r.gecikmis / 100}${r.kartlar.length ? ` · ${r.kartlar.map(taksitler).join(" / ")}` : ""}`;

/**
 * Hücreler: { no: { ad, adim, … } }. devirli: 05.01.2027'de programın kendi devri; değilse aynı gün Dönem Kilidi (kilit: false → kilitsiz). okumalar: görünümün okunduğu günler.
 * sonra(p, O, { side, dosya, s }): son okumadan sonra çalışır (sunucu açıkken). Dönüş: { gün: { no: görünüm } } + dosya'dan okunanlar (ek).
 */
export async function kos({ devirli, hucreler, okumalar = [OCAK, SUBAT], kilit = true, option = "borc-alacak", devirdenSonra = null, sonra = null, raporlu = true, mutabakat = true, bootAyar = {}, bootIle = null }) {
  const s = saat("2026-09-01");
  const side = bootIle ? await bootIle({ ...bootAyar, now: s.now }) : await boot({ log: gunluk(), ...bootAyar, now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "İkiz" })).data.company.id;
    const p = islemler(side.api, company);
    const dosya = liveOf(side, company);
    const O = Object.fromEntries(Object.keys(hucreler).map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }]));
    for (const o of Object.values(O)) o.C = await p.cari(o.ad);
    const gunler = [...new Set([...Object.values(hucreler).flatMap(h => h.adim.map(([gun]) => gun)), ...okumalar, DEVIR_GUNU])].sort();
    const kosAdim = async (gun, secim) => {
      for (const [no, h] of Object.entries(hucreler)) for (const [adimGunu, f, ek] of h.adim) if (adimGunu === gun && Boolean(ek?.once) === secim) await f(p, O[no]);
    };
    const sonuc = {};
    for (const gun of gunler) {
      s.gun(gun);
      await kosAdim(gun, true);
      if (gun === DEVIR_GUNU) {
        if (devirli) {
          await devret(side.api, company, SON_GUN, option);
          for (const o of Object.values(O)) for (const f of o.f) f.arsiv ||= `arsiv:2026:${f.id}`;
          await devirdenSonra?.({ p, O, side, dosya, company });
        } else if (kilit) await p.kilit(SON_GUN);
      }
      await kosAdim(gun, false);
      if (okumalar.includes(gun)) {
        sonuc[gun] = await gorunum(p, O, { raporlu });
        if (mutabakat) await p.mutabakat(`${devirli ? "devirli" : "devredilmemiş"} ${gun}`);
      }
    }
    if (sonra) sonuc.ek = await sonra({ p, O, side, dosya, company, s });
    return sonuc;
  } finally {
    await side.server.close();
  }
}
