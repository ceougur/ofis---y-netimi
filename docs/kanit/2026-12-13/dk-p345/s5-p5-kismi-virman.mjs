// s5 (P5, NE ARA d): 2026 kârı 5.000 (590 açılışla) → 2027'de KISMİ virman Mahsup Fişi 590 borç 2.000 / 570 alacak 2.000 + 2027 ZARARI 800 (591) → ikinci devir (K2 31.12.2027).
// Elle beklenen (§11 karar 1: 590 / 591 olduğu gibi, 570'e aktarımı program yapmaz): 2027 arşivi ve 2028 açılışı 590 = 3.000 alacak, 591 = 800 borç, 570 = 2.000 alacak.
// Ayırt edicilik (ders 59): eski denetim (bütün 590 hareketi 'bu yılın sonucu'): beklenen +800 bulunan −3.000+800 → durur; virmanı saymayan: beklenen −5.000+800 → durur;
// kârla zararı netleştiren: 590 = 2.200 alacak, 591 yok.
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT || ".");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const NOW2 = { time: "2028-01-05T10:00:00+03:00", fixed: true };
const TL = n => Math.round(n * 100);
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const mizan = async (api, arsiv = "") => {
  const data = await must("Mizan", api.get(`/api/workspace/ledger${arsiv ? `?hofArchive=${arsiv}` : ""}`));
  return Object.fromEntries(data.trial.accounts.filter(r => r.balance && ["570", "580", "590", "591"].includes(r.code)).map(r => [r.code, TL(r.balance)]));
};
async function devirYap(api, cutoff) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff, option: "borc-alacak" }));
  let p;
  for (let i = 0; i < 2400 && !p; i += 1) { const j = await must("ön izleme", api.get(`/api/admin/devir/preview/${started.id}`)); if (j.state !== "running") p = j; else await new Promise(r => setTimeout(r, 50)); }
  if (p.state !== "done") return { state: `preview-${p.state}`, nedenler: [p.error] };
  const go = await api.post("/api/admin/devir/uygula", { company: "sirket-001", cutoff, option: "borc-alacak", previewId: p.id });
  if (go.status !== 200) return { state: `uygula-${go.status}`, nedenler: [go.data] };
  for (let i = 0; i < 12000; i += 1) { const j = (await api.get(`/api/admin/devir/uygula/${go.data.id}`)).data; if (j.state !== "running") return j; await new Promise(r => setTimeout(r, 25)); }
  return { state: "bitmedi" };
}
const devirsiz = await boot({ now: NOW });
const a = (await must("cari", devirsiz.api.post("/api/workspace/accounts", { name: "Sonuç Müşterisi", type: "customer", registeredOn: "2026-01-01" }))).id;
await must("kasa", devirsiz.api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
await must("2026 satış", devirsiz.api.post("/api/workspace/invoices", { payment: { ...open, dueDate: "2026-06-15" }, force: true, cashForce: true, kind: "sale", accountId: a, issueDate: "2026-06-15", lines: [{ name: "Hizmet", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 0 }] }));
const devirli = await devirliKur(devirsiz, { K, now: NOW });
let side = await restart({ server: devirli.server, api: devirli.api }, { now: NOW2 });
console.log("# 2027 ACILIS MIZAN", JSON.stringify(await mizan(side.api)));
await must("2027 gider", side.api.post("/api/workspace/cash", { kind: "out", amount: "800", date: "2027-03-10", description: "Kira" }));
const user = side.server.app.store.get("SELECT * FROM users WHERE username = 'admin'");
const v = side.server.app.ledger.vouchers.post(user, { type: "manual", date: "2027-05-20", description: "Kısmi virman", requestKey: "dk-p345-kismi-virman-0001", lines: [{ account: "590", debit: TL(2000) }, { account: "570", credit: TL(2000) }] });
console.log("# VIRMAN", JSON.stringify({ no: v?.voucher?.noText || v?.noText || v?.id || null }));
const job = await devirYap(side.api, "2027-12-31");
console.log("# IKINCI DEVIR", job.state, JSON.stringify((job.nedenler || []).map(n => n && (n.metin || n.neOldu || n)).slice(0, 3)).slice(0, 900));
const d = (job.sonuc?.degismezler || job.degismezler || []).find(r => r.kod === "arsiv-donem-sonucu");
console.log("# DEGISMEZ", JSON.stringify(d || null));
if (job.state === "done") {
  side = await restart(side, { now: NOW2 });
  console.log("# 2027 ARSIV", JSON.stringify(await mizan(side.api, "2027")));
  console.log("# 2028 MIZAN", JSON.stringify(await mizan(side.api)));
  console.log("# 2028 ACILIS FISI", JSON.stringify(side.server.app.store.all("SELECT l.account, SUM(l.debit_minor - l.credit_minor) AS n FROM ledger_vouchers v JOIN ledger_voucher_lines l ON l.voucher_id = v.id WHERE v.type = 'opening' AND v.date = '2028-01-01' AND l.account IN ('570','590','591') GROUP BY l.account")));
  const integ = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
  console.log("# MUTABAKAT", integ.ok);
}
await side.server.app.close();
await devirsiz.server.app.close();
process.exit(0);
