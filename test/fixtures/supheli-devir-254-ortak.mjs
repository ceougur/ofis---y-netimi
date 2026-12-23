// 2.5.4 D1 testlerinin (şüpheli alacağın devirde taşınması) ortak parçaları: hücre adımları, programın kendi devri, bir carinin ekranda görünen sayıları.
// Hücre = bir cari + [gün, (p, o) => işlem] adımları. o.hedef(ad, gun): faturanın o günkü kimliği (devirli dosyada devirden sonra 'devir-2026-kalem-inv:<fatura>').
import assert from "node:assert/strict";
import { previewOf } from "./devir-d4b1-ortak.mjs";
import { waitJob } from "./devir-d4b2-ortak.mjs";
import { acik } from "./para-254-ortak.mjs";

export const DEVIR = "2027-01-05"; // K = 31.12.2026
export const OKUMA = "2027-01-25";

export const fatura = (ad, tutar, gun, vade, pesin = 0) => [gun, async (p, o) => { o[ad] = await p.fatura(o.C, gun, tutar / 100, { ...acik, cash: pesin ? [{ method: "cash", amount: pesin }] : [] }, { fiyat: 100, vade }); o[ad].yeni = gun > "2026-12-31"; }];
export const kart = (tutar, gun, ilkVade) => [gun, (p, o) => p.kart(o.C, gun, tutar, 2, ilkVade)];
export const tahsilat = (tutar, gun, hedef = "", ek = {}) => [gun, (p, o) => p.kayit(o.C, "in", tutar, gun, { ...ek, ...(hedef ? { invoiceId: o.hedef(hedef, gun) } : {}) })];
/** Banka hesabına gelen havale (hesap: bankaAc). */
export const havale = (tutar, gun, hedef) => tahsilat(tutar, gun, hedef, { method: "bank", get bankAccountId() { return bankalar.at(-1); } });
const bankalar = [];
export async function bankaAc(p) {
  await p.ok("banka kurulumu", p.api.post(p.w("bank/setup/dismiss"), {}));
  const { id } = await p.ok("banka hesabı", p.api.post(p.w("bank/accounts"), { bankName: "Banka", name: "Vadesiz", kind: "demand", currency: "TRY", usePos: false, opening: { date: "2026-01-01", amount: "0", confirmed: true } }));
  assert.ok(id, "banka hesabının kimliği");
  bankalar.push(id);
}
export const supheli = (tutar, gun = "2026-12-20") => [gun, (p, o) => p.supheli(o.C, tutar, gun)];
export const borc = (tutar, gun, dueDate) => [gun, (p, o) => p.kayit(o.C, "debt", tutar, gun, { dueDate })];
export const iade = (hedef, tutar, gun) => [gun, (p, o) => p.iade(o.C, { ...o[hedef], ...(o.devirli && gun >= DEVIR ? { arsiv: `arsiv:2026:${o[hedef].id}` } : {}) }, gun, tutar / 100)];
export const alis = (tutar, gun) => [gun, (p, o) => p.fatura(o.C, gun, tutar / 100, acik, { fiyat: 100, kind: "purchase" })];
export const cek = (tutar, gun, hedef) => [gun, (p, o) => p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", amount: String(tutar), accountId: o.C, serialNo: `CEK-${tutar}`, bankName: "Banka", issueDate: gun, receivedDate: gun, date: gun, dueDate: "2027-04-01", invoiceId: o.hedef(hedef, gun), allowDuplicate: true }))];

/** Programın kendi devri (ön izleme → uygula → bitiş). */
export async function devret(api, company, cutoff) {
  const preview = await previewOf(api, { company, cutoff });
  assert.equal(preview.state, "done", `ön izleme ${cutoff}: ${JSON.stringify(preview.error || {}).slice(0, 400)}`);
  const started = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
  assert.equal(started.status, 200, `devir ${cutoff}: ${started.status} ${JSON.stringify(preview.result?.onDenetim?.durdurur || started.data).slice(0, 600)}`);
  const job = await waitJob(api, started.data.id);
  assert.equal(job.state, "done", `devir ${cutoff}: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 900)}`);
}
/** Hücre adımları gün sırasıyla; adım yapılamazsa hücrenin hatası yazılır (öbür hücreler sürer). */
export async function yuru(p, s, isler, O, hata) {
  for (const { gun, no, f } of isler) {
    s.gun(gun);
    if (!hata[no]) try { await f(p, O[no]); } catch (error) { hata[no] = `${gun}: ${error.message}`.slice(0, 300); }
  }
}
export const siraliAdimlar = hucreler => Object.entries(hucreler).flatMap(([no, h]) => (h.adimlar || h).map(([gun, f]) => ({ gun, no, f }))).sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : 0));
export const cariler = async (p, hucreler, devirli) => {
  const O = {};
  for (const no in hucreler) O[no] = { C: await p.cari(`Cari ${no}`), devirli, hedef(ad, gun) { return devirli && gun >= DEVIR && !this[ad].yeni ? `devir-2026-kalem-inv:${this[ad].id}` : this[ad].id; } };
  return O;
};
const adlandir = (o, liste, kimlik) => Object.fromEntries(liste.map(row => [["X", "Y"].find(ad => o[ad] && kimlik(row, o[ad])) || `?${row.no || row.id}`, row.kalan / 100]).sort(([a], [b]) => (a < b ? -1 : 1)));
export const okunan = async (p, no, o) => {
  const { bakiye, gecikmis, supheli: s128 } = await p.oku(o.C);
  const { rows } = await p.ok("Vade Takip", p.api.get(p.w("overview/vade-takip")));
  const yas = (await p.rapor("alacak-yaslandirma")).rows.find(row => row[0] === `Cari ${no}`);
  const af = (await p.acikFaturalar(o.C)).satirlar;
  return {
    fatura: adlandir(o, af, (row, f) => row.no === f.no), secici: adlandir(o, (await p.secici(o.C)).filter(row => row.kalan), (row, f) => row.id.split(":").at(-1) === f.id), bakiye: bakiye / 100, supheli: s128 / 100, gecikmis,
    vadeler: rows.filter(row => row.party === `Cari ${no}`).map(row => `${row.date} ${row.amount} ${row.direction}`).sort(), yas: (yas || ["yok"]).slice(1),
    tutarlar: af.map(row => row.kalan).sort((a, b) => a - b),
  };
};
