// dk-duz — MM-1 / O-1 dar kontrol, 002 şirketi, GERÇEK program (programın API'si; HUKUK_LICENSE_URL kapalı). Sonuçlar JSON'a yazılır (iddia yalnız ön koşullarda).
// (B) Geç aşamada (yeni yıl üretildikten SONRA, Mutabakat önce / sonra) duran Bitir: oturum dosyası değişmedi mi, çalışma klasöründe ne kaldı, ikinci Bitir'in sonucu
//     AYNI düzeltmelerin TEK Bitir'le uygulanmasıyla aynı mı (açılışlar + yeni arşiv sayıları). Zorlama: test kancası boz = 'yenile-kasa' (yalnız iş parçacığının yeni yıl kopyasını bozar).
// (E) Oturumda Aralık mahsubu Geri Al, yeniden mahsup YOK → Bitir: hangi neden, iletinin adımları Yenile bağlamına uyuyor mu (devrin cümleleri kalıyor mu).
// (O) MM-1 × O-1: oturumda Aralık alışı iptal (İndirilecek −60, mahsuptan sonra) → Bitir durur (O-1) → oturum açık → oturumda Geri Al + yeniden mahsup → Bitir → yeni yılın KDV
//     açılışları, AYNI son verinin (alış iptal, Aralık mahsubu 100) doğrudan devriyle aynı mı.
import "../../../../test/fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, it } from "node:test";
import { removeTestDir } from "../../../../test/helpers.mjs";
import { NOW, at, boot, dataDigest, must, takas } from "../../../../test/fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, liveOf } from "../../../../test/fixtures/devir-d4c1-ortak.mjs";
import { YIL, acilislar, duzeltmeler, oturum, read, yenileBaslat, yenileBekle, yenileVerisi } from "../../../../test/fixtures/d4c2-yenile-ortak.mjs";
import { archiveFileOf } from "../../../../server/lib/devir/archives.mjs";

const routes = await import("../../../../server/routes/devir.mjs");
const hooks = routes.__devirUygulamaTest;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), `mm1-002-${process.env.ETIKET || "x"}-${(process.env.TZ || "yerel").replace(/\//g, "-")}.json`);
const servers = [];
const roots = [];
const R = {};
after(async () => {
  writeFileSync(OUT, JSON.stringify(R, null, 1));
  for (const s of servers) await s.app.close().catch(() => {});
  for (const dir of roots) removeTestDir(dir);
});
const track = side => {
  servers.push(side.server);
  roots.push(side.server.root);
  return side;
};
const KEYS = ["cari", "kasa", "stok", "kdv", "fis", "kdvDetay"];
const workOf = (side, company) => {
  const dir = path.join(dataDirOf(side, company), "devir-calisma");
  const list = existsSync(dir) ? readdirSync(dir) : [];
  return list.length === 1 ? path.join(dir, list[0]) : list.length ? `ÇOK:${list.join(",")}` : "";
};
async function bitirBekle(api, job) {
  const started = await api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
  assert.equal(started.status, 200, `bitir ${started.status} ${JSON.stringify(started.data).slice(0, 300)}`);
  return yenileBekle(api, job.id);
}
const ozet = j => ({ state: j.state, asama: j.asama, nedenler: (j.nedenler || []).map(n => ({ kod: n.kod, ozet: n.ozet === true, baslik: n.baslik, neOldu: n.neOldu, neYapmali: n.neYapmali, nereye: n.nereye?.ekran, guvence: n.guvence })), oturum: Boolean(j.oturum?.adres) });
const arsivSay = (side, company) => {
  const f = archiveFileOf(dataDirOf(side, company), YIL);
  return { fatura: read(f, "SELECT COUNT(*) n, MAX(issue_date) son FROM invoices")[0], kdvMahsup: read(f, "SELECT month, status, payable_minor FROM vat_offsets ORDER BY month, created_at") };
};
async function kur002(side, name) {
  return (await must("002", side.api.post("/api/companies", { name }))).company.id;
}

describe("(B) geç aşamada duran Bitir → oturum açık → ikinci Bitir = tek Bitir", () => {
  it("002", async () => {
    // Tek Bitir (karşılaştırma)
    const s1 = track(await boot({ now: NOW }));
    const c1 = await kur002(s1, "İkinci Şirket");
    const ids1 = await yenileVerisi(s1.api, c1);
    assert.equal((await takas(s1.api, { company: c1 })).job.state, "done");
    const j1 = await yenileBaslat(s1.api, c1);
    await duzeltmeler(s1.api, c1, ids1, j1);
    const d1 = await bitirBekle(s1.api, j1);
    R.B = { tek: { state: d1.state, nedenler: (d1.nedenler || []).map(n => n.kod) } };
    const tek = acilislar(liveOf(s1, c1));
    R.B.tekArsiv = arsivSay(s1, c1);
    // Durmalı iki Bitir
    const s2 = track(await boot({ now: NOW }));
    const c2 = await kur002(s2, "İkinci Şirket");
    const ids2 = await yenileVerisi(s2.api, c2);
    assert.equal((await takas(s2.api, { company: c2 })).job.state, "done");
    const canliOnce = dataDigest(liveOf(s2, c2));
    const j2 = await yenileBaslat(s2.api, c2);
    await duzeltmeler(s2.api, c2, ids2, j2);
    const work = workOf(s2, c2);
    const kaynak = path.join(work, "yenile-kaynak.sqlite");
    const kOnce = dataDigest(kaynak);
    R.B.listeOnce = readdirSync(work).sort();
    hooks.boz = "yenile-kasa";
    let dur;
    try {
      dur = await bitirBekle(s2.api, j2);
    } finally {
      hooks.boz = "";
    }
    R.B.durma = ozet(dur);
    R.B.listeSonra = existsSync(work) ? readdirSync(work).sort() : null;
    R.B.kaynakAyni = existsSync(kaynak) ? dataDigest(kaynak) === kOnce : "YOK";
    R.B.canliAyni = dataDigest(liveOf(s2, c2)) === canliOnce;
    R.B.oturumFatura = (await s2.api.get(oturum("/api/workspace/invoices?tab=sale", c2, j2))).status;
    const bakim = await must("bakım", s2.api.get("/api/admin/maintenance"));
    R.B.bakim = bakim.active.map(x => x.companyId);
    const d2 = await bitirBekle(s2.api, j2);
    R.B.ikinci = { state: d2.state, nedenler: (d2.nedenler || []).map(n => n.kod) };
    const iki = acilislar(liveOf(s2, c2));
    R.B.ikiArsiv = arsivSay(s2, c2);
    R.B.esit = Object.fromEntries(KEYS.map(k => [k, JSON.stringify(tek[k]) === JSON.stringify(iki[k])]));
    R.B.arsivEsit = JSON.stringify(R.B.tekArsiv) === JSON.stringify(R.B.ikiArsiv);
    R.B.bakimSon = (await must("bakım", s2.api.get("/api/admin/maintenance"))).active.length;
  });
});

describe("(E) oturumda Aralık mahsubu Geri Al, yeniden mahsup yok → Bitir", () => {
  it("002", async () => {
    const s = track(await boot({ now: NOW }));
    const c = await kur002(s, "İkinci Şirket");
    const ids = await yenileVerisi(s.api, c);
    assert.equal((await takas(s.api, { company: c })).job.state, "done");
    const j = await yenileBaslat(s.api, c);
    await must("Aralık mahsubu Geri Al (oturum)", s.api.post(oturum(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`, c, j), {}));
    const dur = await bitirBekle(s.api, j);
    R.E = { durma: ozet(dur) };
    await must("Aralık yeniden (oturum)", s.api.post(oturum("/api/workspace/tax/vat-offset", c, j), { month: "2026-12" }));
    const d = await bitirBekle(s.api, j);
    R.E.ikinci = { state: d.state, nedenler: (d.nedenler || []).map(n => n.kod) };
  });
});

describe("(O) MM-1 × O-1 — oturumda Aralık alışı iptal → O-1 durması → oturumda Geri Al + yeniden → Bitir", () => {
  const veri = async (api, c, { iptalOnce = false } = {}) => {
    const p = (l, u, b) => must(l, api.post(at(u, c), b));
    const m = (await p("müşteri", "/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" })).id;
    const t = (await p("tedarikçi", "/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" })).id;
    const inv = (kind, acc, d, price, no) => p(`${kind} ${d}`, "/api/workspace/invoices", { kind, accountId: acc, number: no, issueDate: d, lines: [{ name: "Kalem", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true });
    await inv("sale", m, "2026-11-10", 1000);
    await p("Kasım mahsup", "/api/workspace/tax/vat-offset", { month: "2026-11" });
    await inv("sale", m, "2026-12-10", 500);
    const alis = (await inv("purchase", t, "2026-12-11", 300, "A-1")).id;
    if (iptalOnce) await must("iptal", api.del(at(`/api/workspace/invoices/${alis}?reason=hata&force=1&cashForce=1`, c)));
    const mahsup = (await p("Aralık mahsup", "/api/workspace/tax/vat-offset", { month: "2026-12" })).offset.id;
    return { alis, mahsup };
  };
  it("002", async () => {
    // Kâhin: son veri (alış iptal, Aralık mahsubu 100) doğrudan devir.
    const sk = track(await boot({ now: NOW }));
    const ck = await kur002(sk, "KDV Şirketi");
    await veri(sk.api, ck, { iptalOnce: true });
    assert.equal((await takas(sk.api, { company: ck })).job.state, "done");
    const kahin = acilislar(liveOf(sk, ck));
    const s = track(await boot({ now: NOW }));
    const c = await kur002(s, "KDV Şirketi");
    const ids = await veri(s.api, c);
    assert.equal((await takas(s.api, { company: c })).job.state, "done");
    const once = acilislar(liveOf(s, c));
    const j = await yenileBaslat(s.api, c);
    await must("oturumda alış iptal", s.api.del(oturum(`/api/workspace/invoices/${ids.alis}?reason=hata&force=1&cashForce=1`, c, j)));
    const dur = await bitirBekle(s.api, j);
    R.O = { durma: ozet(dur) };
    await must("oturumda Aralık Geri Al", s.api.post(oturum(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`, c, j), {}));
    const yeni = (await must("oturumda Aralık yeniden", s.api.post(oturum("/api/workspace/tax/vat-offset", c, j), { month: "2026-12" }))).offset;
    R.O.aralikYeni = yeni.payableMinor;
    const d = await bitirBekle(s.api, j);
    R.O.ikinci = { state: d.state, nedenler: (d.nedenler || []).map(n => n.kod) };
    const son = acilislar(liveOf(s, c));
    R.O.kdvOnce = once.kdv;
    R.O.kdvKahin = kahin.kdv;
    R.O.kdvSon = son.kdv;
    R.O.esit = Object.fromEntries(KEYS.map(k => [k, JSON.stringify(kahin[k]) === JSON.stringify(son[k])]));
    R.O.esitDegil = Object.fromEntries(KEYS.filter(k => JSON.stringify(kahin[k]) !== JSON.stringify(son[k])).map(k => [k, { kahin: kahin[k], son: son[k] }]));
  });
});
