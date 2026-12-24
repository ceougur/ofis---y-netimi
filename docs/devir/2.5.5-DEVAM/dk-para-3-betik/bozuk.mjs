// Y7: dört bozulma biçimi + kayıt defteri kaybından sonra yenileme (devir anı).
import { A, yurut, fark, yenile, iste, boot, islemler, sorgu, oku, liveOf } from "./surucu.mjs";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const kok = mkdtempSync("/root/destek-ortam/dk-para-3/tmp/boz-"); const ayar = { dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek") }; for (const k of Object.values(ayar)) mkdirSync(k, { recursive: true });
const hz = () => [A.kart("01.11", 2, 300, "10.03"), A.fatura("05.11", 200, "20.03"), A.cek("28.12", 300, "11.01"), A.cekIs("12.01", 0, "bounce")];
const H = { B1: hz(), B2: hz(), B3: hz(), B4: hz(), B5: [A.fatura("05.11", 200, "20.12")], SAG: hz(), SAG2: [A.fatura("10.11", 600, "", { taksit: 3, ilk: "10.01" }), A.karttan("15.12", 0, 2, 100), A.iade("08.01", 0, 100)] };
let O1, sirket, dosya; const i = await yurut({ devirli: false, hucreler: H, okumalar: ["20.02"] });
const d = await yurut({ devirli: true, hucreler: H, okumalar: ["20.02"], bootAyar: ayar, son: x => { O1 = x.O; sirket = x.company; dosya = x.dosya; } });
console.log("sağlam", d.mutabakat, fark(i.okuma, d.okuma, { atla: y => y[1] === "genel" }));
const db = new DatabaseSync(dosya);
const al = no => db.prepare("SELECT data FROM devir_history WHERE account_id=?").get(O1[no].C)?.data; const yaz = (no, v) => db.prepare("UPDATE devir_history SET data=? WHERE account_id=?").run(v, O1[no].C);
console.log("başlar", Object.keys(H).map(no => `${no}:${al(no)?.slice(0, 40)}`));
yaz("B1", al("B1").slice(0, -20)); yaz("B2", "bozuk"); yaz("B3", ""); { const v = al("B4"); yaz("B4", v.slice(0, 3) + "x" + v.slice(3)); } if (al("B5")) yaz("B5", al("B5").slice(0, -20)); db.close();
const ac = async (sirketler = null) => { const log = []; const s = await boot({ ...ayar, now: () => new Date("2027-02-20T09:00:00Z") }); return s; };
const bak = async (side, ad) => {
  const p = islemler(side.api, sirket); const m = await p.ok("m", p.api.get(p.w("ledger/integrity"))); console.log(ad, "MUTABAKAT", m.ok, JSON.stringify(m.checks.filter(c => c.ok === false)).slice(0, 700));
  try { const o = await oku(p, O1); const f = fark(d.okuma["2027-02-20"], o); console.log(ad, "FARK", f.map(x => x.slice(0, 330)).join("\n   ")); } catch (e) { console.log(ad, "OKUMA HATASI", e.message.slice(0, 400)); }
  const cs = []; for (const no in O1) { const r = await p.api.get(p.w(`accounts/${O1[no].C}`)); const k = O1[no].k[0] ? (await p.api.get(p.w(`plans/${O1[no].k[0]}`))) : { status: "-" }; const e = await p.api.get(p.w(`report-center/cari-ekstre?account=${O1[no].C}`)); cs.push(`${no} cari ${r.status} kart ${k.status} ekstre ${e.status} ${r.status !== 200 ? r.data?.error || r.error : ""}`); } console.log(ad, cs.join("\n   "));
  const m2 = await p.ok("m", p.api.get(p.w("ledger/integrity"))); console.log(ad, "MUTABAKAT2", m2.ok, JSON.stringify(m2.checks.filter(c => c.ok === false).map(c => [c.code, c.count, c.sample])));
  // yazım: bozuk caride ve sağlamda tahsilat
  return p;
};
let side = await ac(); try { const p = await bak(side, "bozuk"); for (const no of ["B1", "B2", "SAG"]) { const r = await p.api.post(p.w(`accounts/${O1[no].C}/entries`), { kind: "in", amount: "10", date: "2027-02-20", note: "x", method: "cash", similarOk: true, cashForce: true }); console.log("tahsilat", no, r.status, r.data?.error || r.error || ""); }
  const y = await yenile(side, sirket); console.log("YENILE", JSON.stringify(y).slice(0, 900)); await bak(side, "yenile sonrası"); } finally { await side.server.close(); }
console.log("devir.years", sorgu(dosya, "SELECT value FROM settings WHERE key='devir.years'")[0].value);
// kayıt defteri kaybı
const reg = path.join(ayar.dataDir, "sirketler.json"); if (existsSync(reg)) { const j = JSON.parse(readFileSync(reg, "utf8")); const c = j.companies.find(x => x.id === sirket); console.log("arşiv kaydı", JSON.stringify(c.archives).slice(0, 500)); delete c.archives; writeFileSync(reg, JSON.stringify(j)); }
side = await ac(); try { const r2 = JSON.parse(readFileSync(reg, "utf8")).companies.find(x => x.id === sirket); console.log("onarılan", JSON.stringify(r2.archives).slice(0, 400)); const y = await yenile(side, sirket); console.log("YENILE2", JSON.stringify(y).slice(0, 600)); console.log("devir.years", sorgu(dosya, "SELECT value FROM settings WHERE key='devir.years'")[0].value); await bak(side, "kayıt kaybı + yenile"); } finally { await side.server.close(); }
