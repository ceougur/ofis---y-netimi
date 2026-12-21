// Dar kontrol dk-msuxc — kâhin ↔ oturum karşılaştırma ortağı. DEPO=<kod kopyası>. Kâhin: aynı adımlar devirden ÖNCE çalışma yılında; oturum: Devri Yenile düzeltme oturumunda.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const DEPO = process.env.DEPO || "/home/user/ofis---y-netimi/.claude/worktrees/agent-a4231b6d698a83921";
const im = p => import(pathToFileURL(path.join(DEPO, p)).href);
export const { K, NOW, at, boot, takas, restart, startTakas } = await im("test/fixtures/devir-d4b2-ortak.mjs");
export const { dataDirOf, liveOf, must, geriAl } = await im("test/fixtures/devir-d4c1-ortak.mjs");
export const { acilislar, bitir, oturum, read, yenileBaslat, yenileBekle } = await im("test/fixtures/d4c2-yenile-ortak.mjs");
export const { archiveFileOf } = await im("server/lib/devir/archives.mjs");
export const { DEVIR_SOURCE_FILE } = await im("server/lib/devir/renew.mjs");
const { removeTestDir } = await im("test/helpers.mjs");
export const YIL = K.slice(0, 4);
const acik = [];
export async function kapat() { for (const s of acik) { await s.server.app.close().catch(() => {}); removeTestDir(s.server.root); } }
export async function ac(options = {}) {
  const side = await boot({ now: NOW, ...options });
  acik.push(side);
  side.company = (await must("002", side.api.post("/api/companies", { name: "Sirket" }))).company.id;
  return side;
}
export const ACIK = { cash: [], cheques: [], endorse: [], rest: "open" };
/** Ortak veri: 3 ürün (girişli), hizmet, müşteri, taksitli fatura, açık fatura, Ocak hareketleri; ilk kilit K. */
export async function veri(side, { ilkKilit = K } = {}) {
  const post = (l, u, b) => must(l, side.api.post(at(u, side.company), b));
  const ids = (side.ids = { inv: [], mv: [] });
  ids.c = (await post("cari", "/api/workspace/accounts", { name: "Müşteri A", type: "customer" })).id;
  ids.t = (await post("tedarikçi", "/api/workspace/accounts", { name: "Tedarikçi B", type: "supplier" })).id;
  await post("kasa", "/api/workspace/cash/opening", { amount: "500000", date: "2026-01-01" });
  for (const [k, fiyat, adet] of [["u1", 100, 10], ["u2", 40, 25], ["u3", 7, 100]]) {
    ids[k] = (await post(k, "/api/workspace/stock", { name: `Ürün ${k}`, unit: "Adet", minQty: "", unitPrice: String(fiyat), openingQty: "", openingCash: false, openingDate: "" })).id;
    await post(`${k} giriş`, `/api/workspace/stock/${ids[k]}/moves`, { pay: "none", note: "sayım", kind: "in", qty: String(adet), date: "2026-06-01" });
  }
  await post("alış", `/api/workspace/stock/${ids.u2}/moves`, { pay: "cash", note: "alış", kind: "in", qty: "5", unitPrice: "44", date: "2026-08-10", cashForce: true });
  const f = await post("taksitli fatura", "/api/workspace/invoices", { kind: "sale", accountId: ids.c, issueDate: "2026-09-05", lines: [{ name: "Ürün u1", itemId: ids.u1, qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...ACIK, rest: "installments", installments: { count: 3, firstDue: "2026-10-15" } }, force: true, cashForce: true });
  ids.f = f.id; ids.plan = f.planId || f.plan?.id;
  ids.fs = (await must("fatura", side.api.get(at(`/api/workspace/invoices/${f.id}`, side.company)))).lines[0].id;
  await post("kart tahsilatı", `/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-10-16", cashForce: true });
  await post("borç", `/api/workspace/accounts/${ids.c}/entries`, { kind: "debt", amount: "700", date: "2026-11-10", note: "Kasım" });
  await post("Ocak gideri", "/api/workspace/cash", { kind: "out", amount: "75", date: "2027-01-04", description: "Ocak gideri" });
  await post("Ocak giriş", `/api/workspace/stock/${ids.u2}/moves`, { pay: "none", note: "Ocak", kind: "in", qty: "2", unitPrice: "100", date: "2027-01-03" });
  if (ilkKilit) await must("ilk kilit", side.api.put(at("/api/admin/period-lock", side.company), { lockedUntil: ilkKilit }));
}
/** Adım yürütücü; dönüş: durum kodları (iki tarafta aynı olmalı). */
export async function yurut(side, adimlar, job, { bekle = true } = {}) {
  const url = p => (job ? oturum(p, side.company, job) : at(p, side.company));
  const { api, ids } = side;
  const out = [];
  for (const [tur, ...a] of adimlar) {
    let r;
    if (tur === "kilit") r = await api.put(url("/api/admin/period-lock"), { lockedUntil: a[0] });
    else if (tur === "gider") r = await api.post(url("/api/workspace/cash"), { kind: "out", amount: String(a[1] || 40), date: a[0], description: `Gider ${a[0]}` });
    else if (tur === "fiyat") r = await api.put(url(`/api/workspace/stock/${ids[a[0]]}`), { unitPrice: String(a[1]) });
    else if (tur === "tur") r = await api.put(url(`/api/workspace/stock/${ids[a[0]]}`), { kind: a[1] });
    else if (tur === "sil") r = await api.del(url(`/api/workspace/stock/${ids[a[0]]}`));
    else if (tur === "alis") r = await api.post(url(`/api/workspace/stock/${ids[a[0]]}/moves`), { pay: "cash", note: "geç alış", kind: "in", qty: String(a[2]), unitPrice: String(a[3]), date: a[1], cashForce: true });
    else if (tur === "cikis") r = await api.post(url(`/api/workspace/stock/${ids[a[0]]}/moves`), { pay: "none", note: "çıkış", kind: "out", qty: String(a[2]), date: a[1], force: true });
    else if (tur === "sayim") r = await api.post(url(`/api/workspace/stock/${ids[a[0]]}/moves`), { pay: "none", note: "sayım farkı", kind: "in", qty: String(a[2]), date: a[1] });
    else if (tur === "borc") r = await api.post(url(`/api/workspace/accounts/${ids.c}/entries`), { kind: "debt", amount: String(a[1]), date: a[0], note: "geç borç" });
    else if (tur === "satis") {
      r = await api.post(url("/api/workspace/invoices"), { kind: "sale", accountId: ids.c, issueDate: a[1], lines: [{ name: `Ürün ${a[0]}`, itemId: ids[a[0]], qty: a[2], unitPrice: a[3], discountRate: 0, vatRate: 0 }], payment: { ...ACIK, dueDate: "2027-02-01" }, force: true, cashForce: true, stockForce: true });
    } else if (tur === "iade") r = await api.post(url("/api/workspace/invoices"), { kind: "sale_return", originalId: ids.f, issueDate: a[0], lines: [{ originLineId: ids.fs, qty: 1 }], payment: {}, force: true, cashForce: true });
    else if (tur === "tahsil") r = await api.post(url(`/api/workspace/plans/${ids.plan}/entries`), { kind: "in", amount: String(a[1]), method: "cash", date: a[0], cashForce: true });
    else throw new Error(tur);
    out.push([tur, ...a, r.status, r.status === 200 ? "" : r.data?.code || r.code || String(r.error || "").slice(0, 80)]);
    if (tur === "kilit" && bekle) await dondu(side, job);
  }
  return out;
}
export const kilitGor = (side, job) => must("kilit", side.api.get(job ? oturum("/api/workspace/ledger/lock", side.company, job) : at("/api/workspace/ledger/lock", side.company)));
export async function dondu(side, job, sn = Number(process.env.DONDU_SN) || 120) {
  const son = Date.now() + sn * 1000;
  for (;;) {
    const v = await kilitGor(side, job);
    if (!v.freeze?.pending && !v.freeze?.active) return v;
    if (Date.now() > son) return v;
    await new Promise(r => setTimeout(r, 30));
  }
}
const kimliksiz = (o, side) => {
  let s = JSON.stringify(o);
  for (const [k, v] of Object.entries(side.ids)) if (typeof v === "string") s = s.replaceAll(v, `<${k}>`);
  s = s.replaceAll(side.company, "<sirket>").replace(/[a-z0-9]*-?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<id>");
  s = s.replace(/"durationMs":\d+(\.\d+)?/g, '"durationMs":0');
  return JSON.parse(s);
};
export const sayac = { ekran200: 0, ekranBaska: {} };
const FS = "/api/workspace/financial-statements";
export const GUNLER = ["2026-08-31", "2026-09-30", "2026-10-31", "2026-11-15", "2026-11-30", "2026-12-15", "2026-12-30", K];
export async function ekranlar(side, url, gunler = GUNLER) {
  const out = {};
  const al = async (ad, p) => { const r = await side.api.get(url(p)); if (r.status === 200) sayac.ekran200 += 1; else sayac.ekranBaska[`${ad.split(' ')[0]} ${r.status}`] = (sayac.ekranBaska[`${ad.split(' ')[0]} ${r.status}`] || 0) + 1; out[ad] = r.status === 200 ? kimliksiz(r.data, side) : [r.status, r.data?.code || ""]; };
  for (const g of gunler) {
    await al(`stok ${g}`, `${FS}/stock-valuation?date=${g}`);
    await al(`bilanço ${g}`, `${FS}/balance-sheet?date=${g}`);
    await al(`gelir ${g}`, `${FS}/income-statement?from=${g.slice(0, 4)}-01-01&to=${g}`);
    await al(`mizan ${g}`, `/api/workspace/ledger?from=${g.slice(0, 4)}-01-01&to=${g}`);
  }
  await al("stok listesi", "/api/workspace/stock");
  await al("mutabakat", "/api/workspace/ledger/integrity");
  await al("kasım defteri", "/api/workspace/ledger?from=2026-11-01&to=2026-11-30");
  return out;
}
export function kosular(file, ayrinti = true) {
  const runs = read(file, "SELECT no, kind, state, from_date AS f, through AS t, rule_version AS r, line_count AS l, debit_minor AS d, credit_minor AS c, state_lines AS sl, state_debit AS sd FROM ledger_snapshot_runs ORDER BY no");
  const kart = read(file, "SELECT c.run, i.name, c.kind, c.unit_price AS p, c.deleted_at AS s FROM ledger_valuation_cards c LEFT JOIN stock_items i ON i.id = c.item_id ORDER BY c.run, i.name").map(r => ({ ...r, s: r.s ? "silindi" : "" }));
  const satir = read(file, "SELECT run, date, account, sub, SUM(debit_minor) AS b, SUM(credit_minor) AS a, COUNT(*) AS n FROM ledger_snapshots GROUP BY run, date, account, sub ORDER BY run, date, account, sub").map(r => ({ ...r, sub: /[0-9a-f-]{20}/.test(r.sub || "") ? "x" : r.sub })).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  return ayrinti ? { runs, kart, satir } : { runs, kart };
}
/** İki nesnenin farklı yolları (en çok n). */
export function fark(a, b, yol = "", out = [], n = 40) {
  if (out.length >= n) return out;
  if (a === b) return out;
  if (a && b && typeof a === "object" && typeof b === "object") { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) fark(a[k], b[k], `${yol}/${k}`, out, n); return out; }
  out.push(`${yol}: kâhin ${JSON.stringify(a)?.slice(0, 160)} ↔ oturum ${JSON.stringify(b)?.slice(0, 160)}`);
  return out;
}
export const arsiv = side => p => `${at(p, side.company)}&hofArchive=${YIL}`;
export const canli = side => p => at(p, side.company);
export const oturumda = (side, job) => p => oturum(p, side.company, job);
export const arsivDosya = side => archiveFileOf(dataDirOf(side, side.company), YIL);
/** Tam karşılaştırma: aynı adımlar kâhinde (devirden önce) ve oturumda. */
export async function karsilastir(adimlar, { options = {}, hizli = false, ilkKilit, veriOpt = {}, oturumOnce = null, bitirOnce = null } = {}) {
  const sonuc = { farklar: {} };
  const kah = await ac(options); await veri(kah, { ilkKilit: ilkKilit ?? K, ...veriOpt });
  const otu = await ac(options); await veri(otu, { ilkKilit: ilkKilit ?? K, ...veriOpt });
  const kd = await yurut(kah, adimlar, null);
  await dondu(kah, null);
  const kEkran = hizli ? null : await ekranlar(kah, canli(kah));
  const kDosya = kosular(liveOf(kah, kah.company));
  const od = await takas(otu.api, { company: otu.company });
  assert.equal(od.job.state, "done", JSON.stringify(od.job.nedenler || []).slice(0, 900));
  const job = (sonuc.job = await yenileBaslat(otu.api, otu.company));
  const canliOnce = kosular(liveOf(otu, otu.company));
  if (oturumOnce) await oturumOnce(otu, job);
  const os = await yurut(otu, adimlar, job, { bekle: !bitirOnce });
  sonuc.durumlar = os;
  sonuc.farklar.durum = fark(kd, os);
  if (!hizli && !bitirOnce) { sonuc.oturumEkran = await ekranlar(otu, oturumda(otu, job)); sonuc.farklar.oturumEkran = fark(kEkran, sonuc.oturumEkran); }
  if (!bitirOnce) {
    const f = path.join(dataDirOf(otu, otu.company), "..");
    void f;
  }
  sonuc.farklar.canliDokunuldu = fark(canliOnce, kosular(liveOf(otu, otu.company)));
  const kt = await takas(kah.api, { company: kah.company }).catch(e => ({ job: { state: "red", nedenler: [{ metin: e.message.slice(0, 500) }] } }));
  if (bitirOnce) await bitirOnce(otu, job);
  const b = await bitir(otu.api, job);
  sonuc.kahinDevir = kt.job.state; sonuc.oturumBitir = b.state;
  sonuc.nedenler = { kahin: (kt.job.nedenler || []).map(x => x.kod || x.baslik || x.metin), oturum: (b.nedenler || []).map(x => `${x.kod} ${x.metin}`) };
  if (kt.job.state === "done" && b.state === "done") {
    const kaynak = path.join(path.dirname(arsivDosya(otu)), DEVIR_SOURCE_FILE);
    if (existsSync(kaynak)) sonuc.farklar.kaynakKosular = fark(kDosya, kosular(kaynak));
    sonuc.farklar.arsivKosular = fark(kosular(arsivDosya(kah)), kosular(arsivDosya(otu)));
    // Yeni yılın koşu NUMARASI (iç sayaç; canlı dosyanınki korunur) sıraya çevrilir.
    const sirali = d => { const no = new Map(d.runs.map((r, i) => [r.no, i + 1])); for (const r of d.runs) r.no = no.get(r.no); for (const l of [d.kart, d.satir]) for (const r of l) r.run = no.get(r.run) ?? `yok:${r.run}`; return d; };
    sonuc.farklar.yeniKosular = fark(sirali(kosular(liveOf(kah, kah.company))), sirali(kosular(liveOf(otu, otu.company))));
    sonuc.farklar.acilis = fark(acilislar(liveOf(kah, kah.company)), acilislar(liveOf(otu, otu.company)));
    sonuc.farklar.arsivEkran = fark(await ekranlar(kah, arsiv(kah)), await ekranlar(otu, arsiv(otu)));
    if (sonuc.oturumEkran) sonuc.farklar.oturumArsiv = fark(sonuc.oturumEkran, await ekranlar(otu, arsiv(otu)));
    const yg = ["2026-12-31", "2027-01-01", "2027-01-05"];
    sonuc.farklar.yeniEkran = fark(await ekranlar(kah, canli(kah), yg), await ekranlar(otu, canli(otu), yg));
  }
  sonuc.kah = kah; sonuc.otu = otu;
  return sonuc;
}
export function yaz(ad, s) {
  const say = Object.entries(s.farklar).map(([k, v]) => `${k}=${v.length}`).join(" ");
  console.log(`\n### ${ad}: kâhin devri ${s.kahinDevir}, Bitir ${s.oturumBitir}; FARK ${say}`);
  console.log("  adımlar:", s.durumlar.map(d => d.join(" ")).join(" | "));
  if (s.kahinDevir !== "done" || s.oturumBitir !== "done") console.log("  nedenler:", JSON.stringify(s.nedenler).slice(0, 1500));
  console.log("  okunan ekran:", JSON.stringify(sayac));
  for (const [k, v] of Object.entries(s.farklar)) for (const row of v.slice(0, 8)) console.log(`   - ${k} ${row}`);
}
