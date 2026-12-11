// hayalet8 (11.12.2026; ana oturum, ders 6 — fark251'in p1 bulgularının hedefli yeniden üretimi, son aday ↔ v2.5.1 GERÇEK kodu): sabit senaryolar, fark251'in yardımcıları AYNEN
// (bu dosya fark251-ana.test.mjs'ten üretildi: OP_NOW ile karşılaştırma arası kopya). Sınıflar: A — kilitten sonra iade → karta tahsilat → kilit kaldır (→ o tahsilatı sil → yeniden kilit);
// B — iadeden ÖNCE yazılmış kart tahsilatı kilitliyken / kilit kalkıkken silinir; C — kilit iadelerin tarihini kapsayacak şekilde İLERİ alınır. Beklenti yok (yeniden üretim + kök neden).
import assert from "node:assert/strict";
import { appendFileSync as eklemeYaz, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const OP_NOW = { time: "2027-02-20T10:00:00+03:00", fixed: true };
const BAKIS = ["2027-03-15T10:00:00+03:00", "2027-04-15T10:00:00+03:00"];
const F_GUN = "2026-12-01";
const kurus = v => Math.round((Number(v) || 0) * 100);
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const aralik = s => s.split(",").filter(Boolean).flatMap(p => { const [a, b] = p.split("-").map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i); });
const ADIM = Number(process.env.FARK_ADIM || 16);
const CARI = Number(process.env.FARK_CARI || 3);
const OUT = process.env.HAYALET_OUT;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Tohumdan işlem dizisi (iki sürüm için AYNI). Hedefler soyut (carinin kaçıncı iadesi / tahsilatı); koşucu sürüm başına kimliğe çevirir.
function uret(tohum) {
  const r = mulberry32(tohum * 7919 + 17);
  const sec = arr => arr[Math.floor(r() * arr.length)];
  const agir = pairs => { const top = pairs.reduce((s, [, w]) => s + w, 0); let x = r() * top; for (const [v, w] of pairs) if ((x -= w) < 0) return v; return pairs.at(-1)[0]; };
  const cariler = Array.from({ length: CARI }, () => ({
    eski: agir([[0, 3], [200, 2], [500, 2], [1000, 3]]), adet: sec([2, 3, 4]), birim: sec([300, 250]), taksit: sec([2, 3]),
    ilkVade: sec(["2027-01-01", "2027-02-01"]), onTahsil: agir([[0, 4], [100, 2], [300, 3], [450, 1]]),
  }));
  const ilkKilit = r() < 0.85 ? "2026-12-31" : null;
  // Kilitten önceki kart tahsilatı (onTahsil) tahsilat 0'dır — silme adımı onu da hedefleyebilir (BEKLENEN.txt'teki 'önceden bilinmeyen olası sınıf'ın yolu).
  const iadeSay = Array(CARI).fill(0), tahsilSay = cariler.map(cfg => (cfg.onTahsil ? 1 : 0)), adimlar = [];
  for (let k = 0; k < ADIM; k++) {
    const tur = agir([["iade", 5], ["iptal", 2], ["kilit", 3], ["tahsil", 3], ["sil", 1]]);
    const c = Math.floor(r() * CARI);
    if (tur === "iade") adimlar.push({ tur, c, tarih: agir([["2027-01-05", 2], ["2027-01-10", 2], ["2027-01-20", 2], ["2027-02-05", 2], ["2027-02-15", 1], ["2026-12-20", 1]]), adet: agir([[1, 6], [2, 2], [3, 1]]), no: iadeSay[c]++ });
    else if (tur === "iptal") adimlar.push({ tur, c, hedef: iadeSay[c] ? Math.floor(r() * iadeSay[c]) : -1 });
    else if (tur === "kilit") adimlar.push({ tur, gun: agir([[null, 3], ["2026-12-31", 3], ["2026-11-30", 1], ["2026-12-15", 1], ["2027-01-15", 1]]) });
    else if (tur === "tahsil") adimlar.push({ tur, c, tarih: agir([["2027-01-12", 2], ["2027-01-25", 2], ["2027-02-10", 2], ["2026-12-22", 1]]), tutar: agir([[100, 2], [150, 1], [300, 3], [600, 2], [900, 1]]), fazla: r() < 0.3, no: tahsilSay[c]++ });
    else adimlar.push({ tur, c, hedef: tahsilSay[c] ? Math.floor(r() * tahsilSay[c]) : -1 });
  }
  return { cariler, ilkKilit, adimlar };
}
const opAd = op => op.tur === "kilit" ? `kilit ${op.gun || "kaldır"}` : op.tur === "iade" ? `c${op.c} iade#${op.no} ${op.tarih} ${op.adet} adet`
  : op.tur === "tahsil" ? `c${op.c} tahsil#${op.no} ${op.tarih} ${op.tutar}${op.fazla ? " fazla" : ""}` : `c${op.c} ${op.tur} #${op.hedef}`;
const ok = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const sonucOf = res => ({ durum: res.status >= 200 && res.status < 300 ? "2xx" : String(res.status), kod: (res.status >= 300 && res.data && typeof res.data === "object" && res.data.code) || "" });
const girdiler = p => (p.entries || p.plan?.entries || []).map(e => e.id);

async function tahsilYaz(api, x, tarih, tutar, fazla) {
  const once = new Set(girdiler(await ok("kart", api.get(`/api/workspace/plans/${x.P}`))));
  await bekle();
  const res = await api.post(`/api/workspace/plans/${x.P}/entries`, { kind: "in", amount: tutar, method: "cash", date: tarih, cashForce: true, ...(fazla ? { overpay: true } : {}) });
  await bekle();
  const id = res.status >= 200 && res.status < 300 ? girdiler(await ok("kart", api.get(`/api/workspace/plans/${x.P}`))).find(e => !once.has(e)) || null : null;
  return { ...sonucOf(res), id };
}
async function kur(api, plan, iz) {
  const ids = { c: [] };
  // Önce bütün carilerin eski borcu (01.11.2026), sonra taksitli faturalar (01.12.2026): belge serisinde tarih sırası (p0'da tohum 2 'chronology' ile kurulumda durdu — test düzeni hatası).
  for (const [i, cfg] of plan.cariler.entries()) {
    const x = { iadeler: [], tahsiller: [], e2: false };
    x.C = (await ok(`cari ${i}`, api.post("/api/workspace/accounts", { name: `Fark Cari ${i + 1}`, type: "customer", registeredOn: "2026-10-01" }))).id;
    if (cfg.eski) x.D = (await ok("eski borç", api.post("/api/workspace/invoices", { kind: "sale", accountId: x.C, issueDate: "2026-11-01", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: cfg.eski, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }))).id;
    ids.c.push(x);
  }
  for (const [i, cfg] of plan.cariler.entries()) {
    const x = ids.c[i];
    const f = await ok("taksitli fatura", api.post("/api/workspace/invoices", {
      kind: "sale", accountId: x.C, issueDate: F_GUN, lines: [{ name: "Hizmet", qty: cfg.adet, unitPrice: cfg.birim, discountRate: 0, vatRate: 0 }],
      payment: { ...pay, rest: "installments", installments: { count: cfg.taksit, firstDue: cfg.ilkVade } }, force: true, cashForce: true,
    }));
    x.F = f.id;
    x.P = f.planId || f.plan?.id;
    assert.ok(x.P, "faturanın kendi kartı açıldı");
    x.line = f.lines?.[0]?.id || (await ok("fatura", api.get(`/api/workspace/invoices/${x.F}`))).lines[0].id;
    if (cfg.onTahsil) {
      const t = await tahsilYaz(api, x, "2026-12-10", cfg.onTahsil, false);
      assert.equal(t.durum, "2xx", `ön tahsilat ${JSON.stringify(t)}`);
      x.tahsiller.push(t.id);
    }
  }
  iz.kilit = null;
  if (plan.ilkKilit) {
    await bekle();
    await ok("ilk kilit", api.put("/api/admin/period-lock", { lockedUntil: plan.ilkKilit, force: true }));
    iz.kilit = plan.ilkKilit;
    await bekle();
  }
  return ids;
}
// E1 / E2 sınıfı (yalnız işlem geçmişinden — iki sürümde aynı dizi; kabulü YENİ koşunun sonucundan).
const kilitliYazilmisEtkin = x => x.iadeler.filter(r => r && r.kilitliYazildi && !r.iptal);
const e1Of = (x, kilit) => Boolean(kilit && kilit >= F_GUN && kilitliYazilmisEtkin(x).length > 0);

async function uygula(api, ids, op, iz) {
  if (op.tur === "kilit") {
    await bekle();
    const res = await api.put("/api/admin/period-lock", { lockedUntil: op.gun, force: true });
    await bekle();
    if (res.status >= 200 && res.status < 300) iz.kilit = op.gun;
    return sonucOf(res);
  }
  const x = ids.c[op.c];
  if (op.tur === "iade") {
    await bekle();
    const res = await api.post("/api/workspace/invoices", { kind: "sale_return", accountId: x.C, originalId: x.F, issueDate: op.tarih, lines: [{ originLineId: x.line, qty: op.adet }], payment: {}, force: true, cashForce: true });
    await bekle();
    const s = sonucOf(res);
    x.iadeler[op.no] = s.durum === "2xx" ? { id: res.data.id, kilitliYazildi: Boolean(iz.kilit && iz.kilit >= F_GUN && op.tarih > iz.kilit), iptal: false } : null;
    return s;
  }
  if (op.tur === "iptal") {
    const r = op.hedef >= 0 ? x.iadeler[op.hedef] : null;
    if (!r) return { durum: "atlandı", kod: "" };
    const etkinKilitli = kilitliYazilmisEtkin(x).length;
    await bekle();
    const res = await api.post(`/api/workspace/invoices/${r.id}/cancel`, { reason: "fark251", cashForce: true });
    await bekle();
    const s = sonucOf(res);
    if (s.durum === "2xx") {
      if (r.kilitliYazildi && !r.iptal && etkinKilitli >= 2) x.e2 = true;
      r.iptal = true;
    }
    return s;
  }
  if (op.tur === "tahsil") {
    const t = await tahsilYaz(api, x, op.tarih, op.tutar, op.fazla);
    x.tahsiller[op.no] = t.id;
    return { durum: t.durum, kod: t.kod };
  }
  const eid = op.hedef >= 0 ? x.tahsiller[op.hedef] : null;
  if (!eid) return { durum: "atlandı", kod: "" };
  await bekle();
  const res = await api.del(`/api/workspace/plans/${x.P}/entries/${eid}?cashForce=1`);
  await bekle();
  return sonucOf(res);
}
async function durum(api, ids, iz) {
  const out = [];
  for (const x of ids.c) {
    const p = await ok("kart", api.get(`/api/workspace/plans/${x.P}`));
    const totals = p.totals || p.plan?.totals || {};
    const items = p.items || p.plan?.items || [];
    const acikOf = async id => { const v = await ok("fatura", api.get(`/api/workspace/invoices/${id}`)); return kurus("ownOpen" in v ? v.ownOpen : v.open); };
    const acc = (await ok("cari", api.get(`/api/workspace/accounts/${x.C}`))).totals;
    out.push({
      bakiye: kurus(acc.balance), gecikmis: kurus(acc.overdueDebt), f: await acikOf(x.F), d: x.D ? await acikOf(x.D) : null,
      kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
      acik: items.filter(it => kurus(it.remaining) > 0).map(it => `${it.dueDate}:${kurus(it.remaining)}`).join(" "),
      e1: e1Of(x, iz.kilit), e2: x.e2,
    });
  }
  return out;
}
async function kos(surum, plan, dirs) {
  const iz = {};
  const kayit = [];
  let ids;
  const a = await bootVersion(surum, { ...dirs, now: OP_NOW, integrityScan: false });
  try {
    const api = await a.login();
    ids = await kur(api, plan, iz);
    kayit.push({ adim: "kurulum", durum: await durum(api, ids, iz) });
    for (const [k, op] of plan.adimlar.entries()) {
      const sonuc = await uygula(api, ids, op, iz);
      kayit.push({ adim: k, op: opAd(op), sonuc, kilit: iz.kilit, durum: await durum(api, ids, iz) });
    }
  } finally {
    await a.close();
  }
  for (const gun of BAKIS) {
    const b = await bootVersion(surum, { ...dirs, now: { time: gun, fixed: true }, integrityScan: false });
    try {
      const api = await b.login();
      kayit.push({ adim: `bakış ${gun.slice(0, 10)}`, kilit: iz.kilit, durum: await durum(api, ids, iz) });
    } finally {
      await b.close();
    }
  }
  return kayit;
}

const I = (c, no, tarih, adet) => ({ tur: "iade", c, no, tarih, adet });
const TH = (c, no, tarih, tutar, fazla = false) => ({ tur: "tahsil", c, no, tarih, tutar, fazla });
const SIL = (c, hedef) => ({ tur: "sil", c, hedef });
const IPT = (c, hedef) => ({ tur: "iptal", c, hedef });
const K = gun => ({ tur: "kilit", gun });
const SENARYO = [
  ["A1-fazla-sil", { cariler: [{ eski: 0, adet: 3, birim: 300, taksit: 2, ilkVade: "2027-01-01", onTahsil: 100 }], ilkKilit: "2026-12-31",
    adimlar: [I(0, 0, "2027-01-10", 3), TH(0, 1, "2027-01-12", 300, true), K(null), SIL(0, 1), K("2026-12-31")] }],
  ["A2-kismi-sil", { cariler: [{ eski: 1000, adet: 3, birim: 300, taksit: 3, ilkVade: "2027-01-01", onTahsil: 0 }], ilkKilit: "2026-12-31",
    adimlar: [I(0, 0, "2027-01-10", 1), TH(0, 0, "2027-01-12", 300), K(null), SIL(0, 0), K("2026-12-31")] }],
  ["A3-kismi-iptal", { cariler: [{ eski: 1000, adet: 3, birim: 300, taksit: 3, ilkVade: "2027-01-01", onTahsil: 0 }], ilkKilit: "2026-12-31",
    adimlar: [I(0, 0, "2027-01-10", 1), TH(0, 0, "2027-01-12", 300), K(null), IPT(0, 0), K("2026-12-31")] }],
  ["B1-sonra-tarihli-tahsil-sil", { cariler: [{ eski: 0, adet: 2, birim: 250, taksit: 3, ilkVade: "2027-01-01", onTahsil: 0 }], ilkKilit: "2026-12-15",
    adimlar: [TH(0, 0, "2027-02-10", 100), I(0, 0, "2027-02-05", 1), SIL(0, 0), K(null)] }],
  ["B2-on-tahsil-kaldir-sil-koy", { cariler: [{ eski: 500, adet: 3, birim: 300, taksit: 3, ilkVade: "2027-01-01", onTahsil: 450 }], ilkKilit: "2026-12-31",
    adimlar: [I(0, 0, "2027-01-10", 1), K(null), SIL(0, 0), K("2026-12-31")] }],
  ["C1-iki-iade-ileri-kilit", { cariler: [{ eski: 500, adet: 3, birim: 300, taksit: 3, ilkVade: "2027-02-01", onTahsil: 450 }], ilkKilit: "2026-12-31",
    adimlar: [I(0, 0, "2027-01-05", 1), K("2026-12-15"), I(0, 1, "2027-01-10", 2), K("2027-01-15"), K("2026-12-31"), K(null)] }],
  ["C2-tek-iade-ileri-kilit", { cariler: [{ eski: 1000, adet: 3, birim: 300, taksit: 3, ilkVade: "2027-02-01", onTahsil: 0 }], ilkKilit: "2026-12-31",
    adimlar: [I(0, 0, "2027-01-10", 1), K("2027-01-15"), K("2026-12-31")] }],
  ["C3-tahsilli-tek-iade-ileri-kilit", { cariler: [{ eski: 500, adet: 3, birim: 300, taksit: 3, ilkVade: "2027-02-01", onTahsil: 450 }], ilkKilit: "2026-12-31",
    adimlar: [I(0, 0, "2027-01-10", 2), K("2027-01-15"), K("2026-12-31")] }],
  ["C4-asan-iade-ileri-kilit", { cariler: [{ eski: 500, adet: 3, birim: 300, taksit: 3, ilkVade: "2027-02-01", onTahsil: 0 }], ilkKilit: "2026-12-31",
    adimlar: [I(0, 0, "2027-01-10", 3), K("2027-01-15"), K("2026-12-31")] }],
  ["D1-on-tahsil-kilitsiz", { cariler: [{ eski: 0, adet: 2, birim: 300, taksit: 2, ilkVade: "2027-02-01", onTahsil: 450 }], ilkKilit: null, adimlar: [K("2026-12-31"), K("2026-11-30"), K("2026-12-09"), K("2026-12-10"), K("2027-02-01"), K(null)] }],
  ["D2-on-tahsil-ocak", { cariler: [{ eski: 0, adet: 2, birim: 300, taksit: 2, ilkVade: "2027-01-01", onTahsil: 450 }], ilkKilit: null, adimlar: [K("2026-12-31"), K("2027-01-15"), K(null)] }],
  ["D3-tahsil-ileri-kilit", { cariler: [{ eski: 0, adet: 3, birim: 300, taksit: 2, ilkVade: "2027-02-01", onTahsil: 100 }], ilkKilit: "2026-11-30", adimlar: [TH(0, 1, "2026-12-22", 600, true), K("2026-12-31"), K(null)] }],
];
const yaz = d => `bakiye ${d.bakiye / 100} gecikmiş ${d.gecikmis / 100} F ${d.f / 100} D ${d.d === null ? "-" : d.d / 100} kart ${d.kart.map(v => v / 100).join("/")} açık [${d.acik}]`;
describe("ana oturum — hayalet8: fark251 p1 sınıflarının hedefli yeniden üretimi (son aday ↔ v2.5.1)", () => {
  for (const [ad, plan] of SENARYO) {
    it(ad, { timeout: 300_000 }, async t => {
      const kok = mkdtempSync(path.join(tmpdir(), "hayalet8-"));
      try {
        const yeni = await kos(CURRENT, plan, { dataDir: path.join(kok, "y", "data"), backupDir: path.join(kok, "y", "backups") });
        const eski = await kos("v2.5.1", plan, { dataDir: path.join(kok, "e", "data"), backupDir: path.join(kok, "e", "backups") });
        const satirlar = yeni.map((y, k) => {
          const e = eski[k];
          const ys = y.sonuc ? `${y.sonuc.durum}:${y.sonuc.kod}` : "", es = e.sonuc ? `${e.sonuc.durum}:${e.sonuc.kod}` : "";
          return { adim: y.adim, op: y.op || "", kilit: y.kilit ?? null, sonuc: ys === es ? ys : `${ys} | v251 ${es}`, yeni: yaz(y.durum[0]), v251: yaz(e.durum[0]), ayni: yaz(y.durum[0]) === yaz(e.durum[0]) && ys === es };
        });
        for (const s of satirlar) t.diagnostic(`${s.adim} ${s.op} kilit ${s.kilit} ${s.sonuc}${s.ayni ? " = AYNI " + s.yeni : "\n   yeni " + s.yeni + "\n   v251 " + s.v251}`);
        if (OUT) eklemeYaz(OUT, JSON.stringify({ senaryo: ad, tz: process.env.TZ || "", satirlar, yeni, eski }) + "\n");
      } finally {
        rmSync(kok, { recursive: true, force: true });
      }
    });
  }
});
