// 2.5.8 — tohumlu rastgele ikiz: sipariş ve faturaları iki dosyada aynı işlerle yürür (devirli / kilitli devirsiz); 05.01.2027 devri, 25.01.2027 Devri Yenile (ikizinde kilit açılıp aynı düzeltme), 05.01.2028 ikinci
// devir. Karşılaştırılan: her adımın yanıtı; okuma günlerinde siparişlerin durumu ve satır satır kalanı, carinin bakiyesi, gecikmişi, kartları, ürünün stoğu ve "Siparişte"si, Kasa ve Alıcılar hesabı; Mutabakat yeşil.
// Karışım değişen işlevi çağıran bütün işleri içerir (ders 64): parça fatura, taslak, düzenleme, iptal, silme, geri yükleme, faturadan ve stoktan iade, iade iptali, kapora, karttan ve çekle tahsilat, borç silme.
import assert from "node:assert/strict";
import { boot } from "../banka-210-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./d4c2-yenile-ortak.mjs";
import { at } from "./devir-d4b2-ortak.mjs";
import { devret } from "./ikiz-255-ortak.mjs";
import { islemler, saat } from "./para-254-ortak.mjs";
import { rng } from "../mutabakat/motor.mjs";
import { duzenleGovdesi } from "./siparis-fatura-258.mjs";
import { TAMAM, siparisIsleri } from "./siparis-devir-258.mjs";

const KESIM = { "2027-01-05": "2026-12-31", "2028-01-05": "2027-12-31" };
const YENILEME = "2027-01-25";
const OKUMA = ["2027-01-04", "2027-01-24", YENILEME, "2027-04-15", "2028-01-05", "2028-02-10"];
const gunEkle = (gun, n) => new Date(Date.parse(`${gun}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** Ağırlıklı karışım; sipariş ve faturası öndedir. */
const KARISIM = Object.entries({ siparis: 8, kes: 18, taslak: 5, taslakKaydet: 8, duzenle: 6, iptal: 6, faturaSil: 5, geriYukle: 8, iade: 9, iadeIptal: 9, kapora: 9, borc: 6, borcSil: 6, karttan: 12, cek: 6, cekTahsil: 9, stokIade: 4, kapat: 2, yenidenAc: 4 }).flatMap(([ad, n]) => Array(n).fill(ad));

function uret(tohum, islem, cari) {
  const R = rng(tohum);
  const adim = [];
  // [ilk gün, gün sayısı, pay]: Aralık 2026, devirden önceki Ocak günleri, 2027, devirden sonra 2027 sonu, 2028.
  const donemler = [["2026-12-01", 31, 0.4], ["2027-01-01", 4, 0.08], ["2027-01-06", 18, 0.15], ["2027-01-26", 75, 0.17], ["2027-12-05", 27, 0.1], ["2028-01-01", 30, 0.1]];
  for (const [ilk, uzunluk, pay] of donemler)
    for (let n = Math.round(islem * pay); n > 0; n -= 1) adim.push({ gun: gunEkle(ilk, R.int(0, uzunluk - 1)), c: R.int(0, cari - 1), tur: R.pick(KARISIM), r: Array.from({ length: 6 }, () => R.int(0, 999)) });
  // Sıralama kararlıdır: aynı günün işleri üretim sırasıyla.
  return adim.sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : 0));
}

async function yurut({ adimlar, devirli, cari, ikinci, yenile, say }) {
  const s = saat("2026-12-01");
  const side = await boot({ now: s.now });
  try {
    const { api } = side;
    const company = (await api.post("/api/companies", { name: "Sipariş Rastgele" })).data.company.id;
    const p = islemler(api, company);
    const i = siparisIsleri(p);
    const urun = (await p.ok("ürün", api.post(p.w("stock"), { name: "Sandalye", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id;
    await p.ok("giriş", api.post(p.w(`stock/${urun}/moves`), { pay: "none", note: "giriş", kind: "in", qty: "100000", unitPrice: "1", date: "2026-12-01" }));
    await p.ok("kasa", api.post(p.w("cash"), { kind: "in", amount: "9000000", method: "cash", description: "Açılış", date: "2026-12-01" }));
    const O = [];
    for (let n = 0; n < cari; n += 1) O.push({ C: await p.cari(`Cari ${n}`), siparis: [], fatura: [], taslak: [], iade: [], borc: [], cek: [], silinen: [], oku: {} });
    let taban = "";
    /** Yanıt: "ok" ya da "ret <kod>"; sunucu hatası koşuyu durdurur (ders 3). */
    const dene = async (ad, istek, sonra = () => {}) => {
      const res = await istek;
      if (res.status >= 200 && res.status < 300) { await sonra(res.data); return "ok"; }
      assert.ok([400, 404, 409].includes(res.status), `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
      return `ret ${res.status} ${res.data?.code || res.code || String(res.data?.error || "").slice(0, 80)}`;
    };
    const sec = (liste, r) => (liste.length ? liste[r % liste.length] : null);
    const acik = f => f.durum === "issued" && f.gun > taban;
    const silinenId = async (kind, id) => {
      const data = await p.ok("Silinenler", api.get(at("/api/admin/trash", company)));
      return (Array.isArray(data) ? data : data.items).find(row => row.kind === kind && (row.ref === id || row.id.endsWith(id)))?.id || "";
    };
    const kaydet = async (o, data, gun, sip) => {
      const f = await i.bitmis(data.id);
      o.fatura.push({ ...f, gun, sip, durum: "issued", iadeli: false });
    };
    const ISLER = {
      siparis: (o, a) => {
        const satir = k => ({ name: k ? "Montaj" : "Sandalye", ...(k ? {} : { itemId: urun }), qty: 5 + (a.r[k] % 60), unit: "Adet", unitPrice: 10 * (1 + (a.r[k + 2] % 9)), vatRate: 0 });
        return dene("sipariş", api.post(p.w("offers"), { kind: "order", accountId: o.C, issueDate: a.gun, lines: a.r[4] % 2 ? [satir(0), satir(1)] : [satir(a.r[5] % 2)] }), d => { o.siparis.push(d); });
      },
      async kes(o, a, taslak = false) {
        // Satırların kalanından en çok tamamı; onda birinde kalan aşılır ("Yine de Kaydet").
        const s0 = sec(o.siparis, a.r[0]);
        if (!s0) return "sipariş yok";
        const d = await i.oku(s0.id);
        const asar = a.r[5] % 10 === 0;
        const miktarlar = d.lines.map((line, k) => (k && a.r[4] % 3 === 0 ? 0 : asar ? Math.ceil(line.remaining) + 1 : line.remaining > 0 ? 1 + (a.r[1 + k] % line.remaining) : 0));
        if (!miktarlar.some(Boolean)) return "kalan yok";
        const taksit = [0, 0, 1, 3, 5][a.r[3] % 5];
        const ek = { taksit, ilkVade: gunEkle(a.gun, 10 + (a.r[3] % 40)), ...(taksit ? { avans: a.r[2] % 4 !== 0 } : {}), ...(asar ? { orderForce: true } : {}) };
        return dene("siparişten fatura", api.post(p.w("invoices"), { ...i.govde(d, miktarlar, a.gun, ek), ...(taslak ? { status: "draft" } : {}) }), data => (taslak ? void o.taslak.push({ id: data.id, gun: a.gun, sip: d.id }) : kaydet(o, data, a.gun, d.id)));
      },
      // K ve öncesi tarihli taslak devri durdurur (program nedenini yazar): taslak yalnız Ocak'tan sonra.
      taslak: (o, a) => (a.gun > "2026-12-31" && a.gun.slice(5) < "12" ? ISLER.kes(o, a, true) : "taslak yazılmaz"),
      taslakKaydet: (o, a) => {
        const t = sec(o.taslak, a.r[0]);
        if (!t) return "taslak yok";
        const bitti = () => { o.taslak = o.taslak.filter(x => x !== t); };
        if (a.r[1] % 3 === 0) return dene("taslak sil", api.del(p.w(`invoices/${t.id}`)), bitti);
        return dene("taslağı kaydet", api.post(p.w(`invoices/${t.id}/issue`), { ...TAMAM, orderForce: true }), () => (bitti(), kaydet(o, t, t.gun, t.sip)));
      },
      async duzenle(o, a, q = p, adaylar = o.fatura.filter(f => acik(f) && !f.iadeli)) {
        const f = sec(adaylar, a.r[0]);
        if (!f) return "fatura yok";
        const govde = duzenleGovdesi(await q.ok("fatura oku", api.get(q.w(`invoices/${f.id}`))));
        const line = govde.lines[a.r[1] % govde.lines.length];
        line.qty = q === p && a.r[2] % 3 === 0 ? line.qty + 1 : 1 + (a.r[2] % line.qty);
        return dene("düzenle", api.post(q.w(`invoices/${f.id}/edit`), { ...govde, ...TAMAM, orderForce: true }), async () => Object.assign(f, await q.ok("fatura oku", api.get(q.w(`invoices/${f.id}`))).then(d => ({ line: d.lines[0].id, kart: d.planId || "" }))));
      },
      iptal: (o, a, q = p, adaylar = o.fatura.filter(acik)) => {
        const f = sec(adaylar, a.r[0]);
        return f ? dene("iptal", api.post(q.w(`invoices/${f.id}/cancel`), { reason: "vazgeçildi", ...TAMAM }), () => { f.durum = "cancelled"; }) : "fatura yok";
      },
      faturaSil: (o, a) => {
        const f = sec(o.fatura.filter(acik), a.r[0]);
        return f ? dene("fatura sil", api.del(p.w(`invoices/${f.id}?cashForce=1&force=1&reason=deneme`)), () => { f.durum = "silindi"; o.silinen.push(f); }) : "fatura yok";
      },
      async geriYukle(o, a) {
        const f = sec(o.silinen.filter(x => x.gun > taban), a.r[0]);
        if (!f) return "silinen yok";
        const id = await silinenId("invoice", f.id);
        if (!id) return "Silinenler'de yok";
        return dene("geri yükle", api.post(at("/api/admin/trash/restore", company), { id, cashForce: true, orderForce: true }), () => { f.durum = "issued"; o.silinen = o.silinen.filter(x => x !== f); });
      },
      iade: (o, a) => {
        const f = sec(o.fatura.filter(x => x.durum === "issued" && x.gun <= a.gun), a.r[0]);
        if (!f) return "fatura yok";
        return dene("iade", api.post(p.w("invoices"), { kind: "sale_return", accountId: o.C, originalId: f.arsiv || f.id, issueDate: a.gun, lines: [{ originLineId: f.line, qty: 1 + (a.r[1] % 6) }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, ...TAMAM }), d => { f.iadeli = true; o.iade.push({ id: d.id, gun: a.gun, durum: "issued" }); });
      },
      iadeIptal: (o, a) => {
        const x = sec(o.iade.filter(acik), a.r[0]);
        return x ? dene("iade iptali", api.post(p.w(`invoices/${x.id}/cancel`), { reason: "yanlış", ...TAMAM }), () => { x.durum = "cancelled"; }) : "iade yok";
      },
      kapora: (o, a) => dene("kapora", api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: String(50 * (1 + (a.r[0] % 20))), method: "cash", date: a.gun, note: "kapora", cashForce: true, similarOk: true })),
      borc: (o, a) => dene("borç", api.post(p.w(`accounts/${o.C}/entries`), { kind: "debt", amount: String(50 * (1 + (a.r[0] % 12))), method: "cash", date: a.gun, note: "borç", cashForce: true, similarOk: true }), d => { o.borc.push({ id: d.entryId, gun: a.gun, durum: "issued" }); }),
      borcSil: (o, a) => {
        const b = sec(o.borc.filter(acik), a.r[0]);
        return b ? dene("borç sil", api.del(p.w(`accounts/${o.C}/entries/${b.id}?cashForce=1`)), () => { b.durum = "silindi"; }) : "borç yok";
      },
      async karttan(o, a) {
        const acikKart = (await p.ok("cari oku", api.get(p.w(`accounts/${o.C}`)))).plans.filter(row => row.totals.remaining > 0.004).sort((x, y) => (x.id < y.id ? -1 : 1));
        const f = sec(o.fatura.filter(x => x.kart && acikKart.some(row => row.id === x.kart)), a.r[0]);
        const kart = f?.kart;
        if (f) f.tahsilli = true;
        return kart ? dene("karttan", api.post(p.w(`plans/${kart}/entries`), { kind: "in", amount: String(20 * (1 + (a.r[1] % 30))), method: "cash", date: a.gun, overpay: true, similarOk: true, cashForce: true })) : "kart yok";
      },
      cek: (o, a) => dene("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(100 * (1 + (a.r[0] % 9))), issueDate: a.gun, dueDate: gunEkle(a.gun, a.r[1] % 40), serialNo: `${O.indexOf(o)}-${o.cek.length + 1}`, bank: "Ziraat" }), d => { o.cek.push({ id: d.id, durum: "portfoy" }); }),
      cekTahsil: (o, a) => {
        // Bulgu (docs/devir/2.5.8-DEVAM/teklif-devir/RAPOR.md 7.2; v2.5.7'de de var): devreden çek 1 Ocak'ta tahsil edilir ya da karşılıksız çıkarsa İKİNCİ devir 101.01 farkıyla durur. Karar gelene kadar o gün seçilmez.
        if (a.gun.endsWith("-01-01")) return "1 Ocak";
        const c = sec(o.cek.filter(x => x.durum === "portfoy"), a.r[0]);
        return c ? dene("çek tahsil", api.post(p.w(`cheques/${c.id}/actions`), { action: a.r[1] % 4 ? "collect" : "bounce", date: a.gun, method: "cash", cashForce: true }), () => { c.durum = "bitti"; }) : "çek yok";
      },
      stokIade: (o, a) => dene("stoktan iade", api.post(p.w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(1 + (a.r[0] % 5)), unitPrice: "20", pay: "account", accountId: o.C, date: a.gun, force: true })),
      kapat: (o, a) => { const x = sec(o.siparis, a.r[0]); return x ? dene("kapat", api.post(p.w(`offers/${x.id}/close`), {})) : "sipariş yok"; },
      yenidenAc: (o, a) => { const x = sec(o.siparis, a.r[0]); return x ? dene("yeniden aç", api.post(p.w(`offers/${x.id}/open`), {})) : "sipariş yok"; },
    };
    const genel = {};
    const oku = async gun => {
      await p.mutabakat(`${devirli ? "devirli" : "devirsiz"} ${gun}`);
      const { items } = await p.ok("stok", api.get(p.w("stock")));
      genel[gun] = [...items.filter(x => x.id === urun).map(x => [x.qty, x.ordered ?? 0]), await p.hesap("100"), await p.hesap("120")];
      for (const o of O) {
        const sip = [];
        for (const x of o.siparis) sip.push(`${x.number} ${await i.ozet(x.id)}`);
        o.oku[gun] = { ...(await p.oku(o.C)), sip };
      }
    };
    /** Aralık faturaları: iadesi ve kartına tahsilatı olmayan (program ikisinde nedenini yazıp durur) ilk uygun fatura her ikinci caride iptal edilir ya da azaltılır. */
    const duzeltmeler = async q => {
      for (const [n, o] of O.entries()) {
        const adaylar = o.fatura.filter(f => f.durum === "issued" && f.gun <= "2026-12-31" && !f.iadeli && !f.tahsilli);
        const a = { r: [n * 7, n, n * 13 + 5] };
        if (n % 3 === 2 || !adaylar.length) continue;
        const sonuc = n % 3 ? await ISLER.iptal(o, a, q, adaylar) : await ISLER.duzenle(o, a, q, adaylar);
        o.yol.push(`${YENILEME} düzeltme ${sonuc}`);
        say.duzeltme += sonuc === "ok" ? 1 : 0;
      }
    };
    for (const o of O) o.yol = [];
    const gunler = [...new Set([...adimlar.map(a => a.gun), ...OKUMA, ...Object.keys(KESIM)])].filter(gun => ikinci || gun < "2028").sort();
    for (const gun of gunler) {
      s.gun(gun);
      if (KESIM[gun]) {
        // K ve öncesi tarihli taslak devri durdurur; programın söylediği yol: taslak silinir.
        for (const o of O) for (const t of o.taslak.filter(x => x.gun <= KESIM[gun])) await p.ok("taslak sil", api.del(p.w(`invoices/${t.id}`)));
        for (const o of O) o.taslak = o.taslak.filter(x => x.gun > KESIM[gun]);
        if (devirli) await devret(api, company, KESIM[gun]);
        else await p.kilit(KESIM[gun]);
        taban = KESIM[gun];
        if (devirli) for (const o of O) for (const f of o.fatura) if (f.gun <= taban) f.arsiv ||= `arsiv:${f.gun.slice(0, 4)}:${f.id}`;
      }
      if (gun === YENILEME && yenile) {
        if (devirli) {
          const job = await yenileBaslat(api, company);
          const q = islemler(api, company, url => oturum(url, company, job));
          await q.ok("oturumun kilidi", api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-11-30", force: true }));
          await duzeltmeler(q);
          const son = await bitir(api, job);
          assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify((son.nedenler || []).map(x => [x.kod, x.neOldu, x.neden])).slice(0, 1200)}`);
        } else {
          await p.kilit("2026-11-30");
          await duzeltmeler(p);
          await p.kilit(KESIM["2027-01-05"]);
        }
      }
      for (const a of adimlar) if (a.gun === gun) {
        // Yapılacak kaydı olmayan iş (fatura yokken iptal) boşa geçmez: yerine siparişten fatura, o da olmazsa sipariş yazılır.
        for (const tur of [a.tur, "kes", "siparis"]) {
          const sonuc = await ISLER[tur](O[a.c], a);
          O[a.c].yol.push(`${gun} ${tur} ${sonuc}`);
          if (sonuc !== "ok" && !sonuc.startsWith("ret")) continue;
          say[sonuc === "ok" ? "ok" : "ret"] += 1;
          const ad = sonuc === "ok" ? tur : `${tur} ${sonuc}`;
          say.tur[ad] = (say.tur[ad] || 0) + 1;
          break;
        }
      }
      if (OKUMA.includes(gun)) await oku(gun);
    }
    return { genel, O: O.map(({ yol, oku: okunan }) => ({ yol, okunan })) };
  } finally {
    await side.server.close();
  }
}

/** Dönüş: { fark: [ilk ayrılan adım ya da okuma], say }. */
export async function siparisDevirIkizi({ tohum, islem = 60, cari = 6, ikinci = true, yenile = true }) {
  const adimlar = uret(tohum, islem, cari).filter(a => ikinci || a.gun < "2028");
  const bos = () => ({ ok: 0, ret: 0, duzeltme: 0, tur: {} });
  const say = bos();
  const devirsiz = await yurut({ adimlar, devirli: false, cari, ikinci, yenile, say: bos() });
  const devirli = await yurut({ adimlar, devirli: true, cari, ikinci, yenile, say });
  const fark = [];
  for (let n = 0; n < cari; n += 1) {
    const [a, b] = [devirsiz.O[n], devirli.O[n]];
    const k = a.yol.findIndex((satir, sira) => satir !== b.yol[sira]);
    if (k >= 0) fark.push(`cari ${n} adım: ${a.yol[k]} ↔ ${b.yol[k]}`);
    for (const gun of Object.keys(a.okunan)) if (JSON.stringify(a.okunan[gun]) !== JSON.stringify(b.okunan[gun])) { fark.push(`cari ${n} ${gun}: ${JSON.stringify(a.okunan[gun])} ↔ ${JSON.stringify(b.okunan[gun])}`); break; }
  }
  for (const gun of Object.keys(devirsiz.genel)) if (JSON.stringify(devirsiz.genel[gun]) !== JSON.stringify(devirli.genel[gun])) { fark.push(`genel ${gun}: ${JSON.stringify(devirsiz.genel[gun])} ↔ ${JSON.stringify(devirli.genel[gun])}`); break; }
  return { fark, say, yollar: [devirsiz, devirli] };
}
