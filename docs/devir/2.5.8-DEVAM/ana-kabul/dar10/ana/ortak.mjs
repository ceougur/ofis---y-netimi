import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { tmpdir } from "node:os";
const K = "/tmp/claude-0/s/464153500745/scratchpad/kabul258";
export const AGAC = { ESKI: `${K}/teklif-sunucu/eski`, ONCEKI: `${K}/y8`, YENI: `${K}/kurt/gs/agac2` };
const moduller = {};
export const modul = async ad => (moduller[ad] ||= await import(`${AGAC[ad]}/test/fixtures/fatura-255-ortak.mjs`));
export const klasor = () => { const root = mkdtempSync(path.join(tmpdir(), "ia-")); return { root, dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") }; };
export const ac = async (ad, yer, gun) => (await modul(ad)).dosyaAc(gun, { yer });
export const kopya = yer => { const y = klasor(); cpSync(yer.dataDir, y.dataDir, { recursive: true, filter: s => !s.endsWith("-shm") }); return y; };
export const sil = yer => rmSync(yer.root, { recursive: true, force: true });
export const izOku = D => Object.fromEntries(D.satirlar("SELECT entity_id AS id, payload_json AS j FROM audit_events WHERE type = 'plan.created'").map(r => { const p = JSON.parse(r.j); return [r.id, p.coverDebt === undefined ? null : p.coverSame ? "AYNI" : p.coverDebt]; }));
export const sat = (tutar, ek = {}) => [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0, ...ek }];
/** Adımlar: her biri (D, o, gun) => …; o: { C, f: [], k: [], i: [], e: [] } */
export const A = {
  fatura: (tutar, vade) => async (D, o, g) => { o.f.push(await D.fatura(o.C, g, { lines: sat(tutar), vade })); },
  kart: (taksitler, toplam = 0) => async (D, o, g) => {
    const { id, plan } = await D.yaz("kart", "plans", { name: "Kart", registeredOn: g, total: String(toplam || taksitler.reduce((s, r) => s + r[1], 0)), accountId: o.C, mode: "manual", coversBalance: true });
    o.k.push(id ?? plan.id);
    for (const [dueDate, amount] of taksitler) await D.yaz("taksit", `plans/${o.k.at(-1)}/items`, { dueDate, amount: String(amount) });
  },
  iade: (n, tutar) => async (D, o, g) => {
    const d = await D.oku(`invoices/${o.f[n]}`);
    o.i.push((await D.yaz("iade", "invoices", { kind: "sale_return", accountId: o.C, originalId: o.f[n], issueDate: g, lines: sat(tutar, { originLineId: d.lines[0].id }), payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })).id);
  },
  iadeSil: n => async (D, o) => { const r = await D.sil(o.i[n]); if (r.status !== 200) throw new Error("iade sil " + r.status + r.error); },
  iadeIptal: n => async (D, o) => { await D.iptal(o.i[n]); },
  iptal: n => async (D, o) => { await D.iptal(o.f[n]); },
  tutar: (n, yeni, ek = {}) => async (D, o) => { const d = await D.oku(`invoices/${o.f[n]}`); await D.yaz("düzenle", `invoices/${o.f[n]}/edit`, { kind: d.kind, accountId: d.accountId, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: sat(yeni), payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: d.dueDate, ...ek }, force: true, cashForce: true }); },
  kartTutar: (n, toplam) => async (D, o) => { const d = await D.oku(`plans/${o.k[n]}`); await D.yaz("kart düzenle", `plans/${o.k[n]}`, { total: String(toplam), updatedAt: d.updatedAt }, "put"); },
  dagit: (n, adet, ilk, toplam) => async (D, o) => { await D.yaz("dağıt", `plans/${o.k[n]}/distribute`, { count: adet, firstDue: ilk, everyMonths: 1, ...(toplam ? { total: String(toplam) } : {}) }); },
  kartSil: n => async (D, o) => { await D.yaz("kart sil", `plans/${o.k[n]}`, undefined, "del"); },
  kartKapat: n => async (D, o) => { const d = await D.oku(`plans/${o.k[n]}`); await D.yaz("kart kapat", `plans/${o.k[n]}`, { status: "closed", updatedAt: d.updatedAt }, "put"); },
  kartGeri: n => async (D, o) => { const list = await D.ok("çöp", D.api.get("/api/admin/trash")); const row = list.find(r => r.ref === o.k[n] || String(r.id).endsWith(`:${o.k[n]}`)); await D.ok("geri", D.api.post("/api/admin/trash/restore", { id: row.id, cashForce: true })); },
  ode: (tutar, ek = {}) => async (D, o, g) => { o.e.push((await D.kayit(o.C, "in", tutar, g, ek)).entryId); },
  odeF: (tutar, n) => async (D, o, g) => { o.e.push((await D.kayit(o.C, "in", tutar, g, { invoiceId: o.f[n] })).entryId); },
  karttan: (n, no, tutar) => async (D, o, g) => { const d = await D.oku(`plans/${o.k[n]}`); await D.yaz("karttan", `plans/${o.k[n]}/entries`, { kind: "in", amount: String(tutar), method: "cash", date: g, itemId: d.items[no - 1].id, similarOk: true, cashForce: true }); },
  odeSil: n => async (D, o) => { await D.yaz("ödeme sil", `accounts/${o.C}/entries/${o.e[n]}?cashForce=1`, undefined, "del"); },
  borc: (tutar, vade) => async (D, o, g) => { o.b = (await D.kayit(o.C, "debt", tutar, g, { dueDate: vade })).entryId; },
  alacak: (tutar, ek = {}) => async (D, o, g) => { await D.kayit(o.C, "credit", tutar, g, ek); },
  iskonto: tutar => async (D, o, g) => { await D.kayit(o.C, "credit", tutar, g, { reason: "discount" }); },
  stokSat: (adet, fiyat, taksit = null) => async (D, o, g) => { const r = await D.yaz("stok satış", `stock/${o.U}/moves`, { kind: "out", reason: "sale", qty: String(adet), unitPrice: String(fiyat), pay: "account", accountId: o.C, date: g, force: true, ...(taksit ? { installments: taksit } : {}) }); o.s.push(r.moveId); const p = D.satirlar("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL ORDER BY rowid DESC LIMIT 1", o.C)[0]; if (taksit) o.k.push(p.id); },
  stokIade: (adet, fiyat) => async (D, o, g) => { await D.yaz("stok iade", `stock/${o.U}/moves`, { kind: "in", reason: "return", qty: String(adet), unitPrice: String(fiyat), pay: "account", method: "cash", accountId: o.C, date: g, force: true }); },
  mahsupEt: () => async () => {},
};
export const gecikmis = async (D, C) => { const t = (await D.oku(`accounts/${C}`)).totals; return [Number(t.balance), Number(t.overdueDebt)]; };
/** Bütün cariler, gün sırasıyla yürütülür. */
export async function yurut(D, olaylar, hepsi) {
  olaylar.sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : a.n - b.n));
  let son = "";
  for (const x of olaylar) {
    if (x.gun !== son) { D.gun(x.gun); son = x.gun; }
    const o = hepsi[x.ad];
    if (o.hata) continue;
    try { await x.is(D, o, x.gun); } catch (e) { o.hata = `${x.gun} ${x.etiket || ""}: ${e.message.slice(0, 220)}`; }
  }
}
