// node seri.mjs '{"kok":..,"dizin":..,"tohum":1,"n":150,"devirli":true,"bas":"","son":"2027-03-10","okuma":[..],"kilit":{gun:kilitGunu|""},"durum":"girdi.json|","cikti":"x.json","yaz":"durum.json"}'
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { islemler, saat, kurus, at, hucreKurus } from "./para.mjs";
import { uret } from "./uret.mjs";
const A = JSON.parse(process.argv[2]);
const { boot } = await import(pathToFileURL(`${A.kok}/test/banka-210-ortak.mjs`).href);
const DEVIR = A.devirGun || { "2027-01-05": "2026-12-31", "2028-01-05": "2027-12-31" };
const once = A.durum ? JSON.parse(readFileSync(A.durum, "utf8")) : null;
const musteriler = A.liste ? (await import(pathToFileURL(A.liste).href)).default : uret(A.tohum, A.n, A.yil2);
const s = saat(A.bas || "2026-11-30");
mkdirSync(A.dizin, { recursive: true });
const side = await boot({ now: s.now, dataDir: `${A.dizin}/data`, backupDir: `${A.dizin}/yedek` });
const api = side.api, sonuc = { okuma: {}, hata: once?.hata || {}, devir: {}, uyari: [] };
const bekle = ms => new Promise(r => setTimeout(r, ms));
let O = once?.O, company = once?.company;
if (!company) { company = (await api.post("/api/companies", { name: "Seri" })).data.company.id; O = {}; }
const p = islemler(api, company);
if (!once) for (const m of musteriler) O[m.no] = { C: await p.cari(m.ad, m.tip), refs: {} };
async function isBekle(url) { for (let i = 0; i < 12000; i++) { const j = (await api.get(url)).data; if (j.state !== "running") return j; await bekle(25); } throw new Error("iş süresi"); }
async function devret(cutoff) {
  const b = await api.post("/api/admin/devir/preview", { company, cutoff, option: A.secenek || "borc-alacak" });
  const oz = await isBekle(`/api/admin/devir/preview/${b.data.id}`);
  if (oz.state !== "done") return { state: "önizleme " + oz.state, d: JSON.stringify(oz.error || oz).slice(0, 600) };
  const u = await api.post("/api/admin/devir/uygula", { company, cutoff, option: A.secenek || "borc-alacak", previewId: oz.id });
  if (u.status !== 200) return { state: "red " + u.status, d: JSON.stringify(oz.result?.onDenetim?.durdurur || u.data).slice(0, 1500) };
  const j = await isBekle(`/api/admin/devir/uygula/${u.data.id}`);
  return { state: j.state, d: j.state === "done" ? "" : JSON.stringify(j.nedenler || j.error || j).slice(0, 2500) };
}
const kayitlar = async o => (await p.ok("ş", api.get(p.w(`accounts/${o.C}/doubtful`)))).records;
const sec = async (o, no) => { const l = (await kayitlar(o)).filter(k => k.status === "open" && k.remainingMinor > 0).sort((u, v) => (u.date < v.date ? -1 : u.date > v.date ? 1 : v.remainingMinor - u.remainingMinor)); return l[no % (l.length || 1)]; };
async function yap(o, a, m) {
  const say = async () => { const t = (await p.ok("cari", api.get(p.w(`accounts/${o.C}`)))).totals; return { b: Math.round(kurus(t.balance) / 100), q: Math.round(kurus(t.doubtfulQueue) / 100) }; };
  const x = o.refs[a.ad];
  const alis = m.tip === "supplier";
  switch (a.tur) {
    case "F": { const f = await p.fatura(o.C, a.gun, 10, { rest: "open" }, { fiyat: a.tutar / 10, vade: a.vade, kind: alis ? "purchase" : "sale" }); o.refs[a.ad] = { ...f, gun: a.gun, tutar: a.tutar }; return; }
    case "B": return void await p.kayit(o.C, alis ? "credit" : "debt", a.tutar, a.gun, { dueDate: a.vade });
    case "K": {
      if (a.el && !alis) { o.refs[a.ad] = { plan: await p.kart(o.C, a.gun, a.tutar * a.adet, a.adet, a.vade), gun: a.gun, el: 1 }; return; }
      if (alis) { await p.fatura(o.C, a.gun, 10, { rest: "open" }, { fiyat: a.tutar * a.adet / 10, vade: a.vade, kind: "purchase" }); return; }
      const f = await p.fatura(o.C, a.gun, a.adet, { cash: [], rest: "installments", installments: { count: a.adet, firstDue: a.vade, everyMonths: 1 } }, { fiyat: a.tutar });
      o.refs[a.ad] = { ...f, gun: a.gun, plan: (await p.ok("f", api.get(p.w(`invoices/${f.id}`)))).planId }; return; }
    case "KAP": { let t = a.tutar; if (!t) { const { b, q } = await say(); t = Math.floor((b - q) * a.oran / a.adet) * a.adet; if (t <= 0) return "boş"; } o.refs[a.ad] = { plan: await p.borcKarti(o.C, a.kayit || a.gun, t, a.adet, a.vade), gun: a.gun }; return; }
    case "S": { const { b, q } = await say(); const t = a.tutar || Math.floor((b - q) * a.oran); if (t <= 0) return "boş"; return void await p.supheli(o.C, t, a.gun); }
    case "T": { const { b } = await say(); const t = a.tutar || Math.floor(Math.abs(b) * a.oran); if (t <= 0 || (b < 0) !== alis) return "boş"; return void await p.kayit(o.C, alis ? "out" : "in", t, a.gun); }
    case "TF": case "CEK": { const h = (await p.secici(o.C, alis ? "purchase" : "sale")).find(r => r.no === x?.no); if (!h || !(h.kalan > 0)) return "boş"; const t = a.tutar || Math.max(1, Math.floor(h.kalan / 100 * a.oran)); if (t * 100 > h.kalan) return "boş";
      if (a.tur === "CEK" && !alis) return void await p.ok("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", amount: String(t), accountId: o.C, serialNo: `C-${m.no}-${a.i}`, bankName: "B", issueDate: a.gun, receivedDate: a.gun, date: a.gun, dueDate: "2027-04-01", invoiceId: h.id, allowDuplicate: true }));
      return void await p.kayit(o.C, alis ? "out" : "in", t, a.gun, { invoiceId: h.id }); }
    case "TK": { if (!x?.plan) return "boş"; const k = (await p.taksitler(x.plan)).kalan; const t = Math.floor(k / 100 * a.oran); if (t <= 0) return "boş"; return void await p.karttan(o.C, t, a.gun, x.plan); }
    case "DAGIT": if (!x?.plan) return "boş"; return void await p.ok("dağıt", api.post(p.w(`plans/${x.plan}/distribute`), { count: a.adet, firstDue: a.vade, everyMonths: 1 }));
    case "I": if (!x?.line) return "boş"; return void await p.iade(o.C, x, a.gun, a.adet);
    case "R": { const k = await sec(o, a.no); if (!k) return "boş"; return void await p.ok("çıkar", api.post(p.w(`accounts/${o.C}/doubtful/${k.id}/release`), { date: a.gun, reason: "other", note: "x" })); }
    case "W": { const k = await sec(o, a.no); if (!k) return "boş"; const t = Math.floor(k.remainingMinor / 100 * a.oran); if (t <= 0) return "boş"; return void await p.ok("değersiz", api.post(p.w(`accounts/${o.C}/doubtful/${k.id}/write-off`), { amount: String(t), date: a.gun })); }
  }
  throw new Error("tür? " + a.tur);
}
async function oku(gun) {
  const yas = (await p.rapor("alacak-yaslandirma")).rows, R = {};
  const vt = (await p.ok("vt", api.get(p.w("overview/vade-takip")))).rows;
  for (const m of musteriler) {
    const o = O[m.no], c = await p.ok("cari", api.get(p.w(`accounts/${o.C}`))), t = c.totals, kart = [];
    for (const [ad, x] of Object.entries(o.refs)) if (x.plan) kart.push(`${ad}:${(await p.ok("k", api.get(p.w(`plans/${x.plan}`)))).items.map(i => `${i.dueDate}=${kurus(i.remaining)}`).join(",")}`);
    const ks = m.sinif === "D" || m.sinif === "E" ? [] : await kayitlar(o);
    const af = await p.ok("af", api.get(p.w(`report-center/acik-faturalar?account=${o.C}`)));
    R[m.no] = {
      bakiye: kurus(t.balance), gecikmis: kurus(t.overdueDebt) + "/" + kurus(t.overdueCredit ?? t.overduePayable), kuyruk: kurus(t.doubtfulQueue), kart: kart.join(" | "),
      kayit: ks.filter(k => k.remainingMinor > 0).map(k => `${k.date}:${k.remainingMinor}`).sort().join(" | "),
      af: af.rows.map(r => r.map(String).join("~")).sort(), yas: yas.filter(r => r[0] === m.ad).map(r => r.map(String).join("~")), vt: vt.filter(r => r.party === m.ad).map(r => `${r.date} ${r.amount} ${r.direction}`).sort(),
    };
  }
  const I = await p.ok("mutabakat", api.get(p.w("ledger/integrity")));
  const aylar = {}; for (const to of ["2027-01-31", "2027-02-28", "2027-12-31"]) if (to <= gun) { const d = await p.ok("mizan", api.get(p.w(`ledger?from=2027-01-01&to=${to}`))); aylar[to] = Object.fromEntries(d.trial.accounts.filter(r => /^(120|128|129)$/.test(String(r.code))).map(r => [r.code, kurus(r.balance)])); }
  const kilit = I.checks.find(c => c.code === "ledger:rule-diff");
  sonuc.okuma[gun] = { R, mizan: { 120: await p.hesap("120"), 128: await p.hesap("128") }, aylar, mutabakat: I.ok, bozuk: I.checks.filter(c => c.ok === false).map(c => ({ code: c.code, name: c.name, count: c.count, diff: c.difference, s: JSON.stringify(c.sample || "").slice(0, 700) })), kilit: kilit ? { n: kilit.count, diff: kilit.difference } : null };
}
try {
  const gunler = [...new Set([...musteriler.flatMap(m => m.adim.map(a => a.gun)), ...A.okuma, ...Object.keys(A.kilit || {}), ...(A.devirli ? Object.keys(DEVIR) : [])])].filter(g => (!A.bas || g >= A.bas) && g <= A.son).sort();
  for (const gun of gunler) {
    s.gun(gun);
    if (A.kilit && gun in A.kilit) { try { await p.kilit(A.kilit[gun]); } catch (e) { sonuc.uyari.push(`${gun} kilit: ${e.message.slice(0, 300)}`); } }
    if (A.devirli && DEVIR[gun]) {
      sonuc.devir[gun] = await devret(DEVIR[gun]); if (sonuc.devir[gun].state !== "done") break;
      for (const o of Object.values(O)) for (const x of Object.values(o.refs)) if (x.id && !x.arsiv && x.gun <= DEVIR[gun]) x.arsiv = `arsiv:${DEVIR[gun].slice(0, 4)}:${x.id}`;
    }
    for (let tur = 0; tur < 4; tur++) {
      let is = 0;
      for (const m of musteriler) { const a = m.adim.filter(a => a.gun === gun)[tur]; if (!a) continue; is++; try { const r = await yap(O[m.no], a, m); if (r) (sonuc.hata[m.no] ||= {})[a.i] = r; } catch (e) { (sonuc.hata[m.no] ||= {})[a.i] = e.message.slice(0, 260); } }
      if (!musteriler.some(m => m.adim.filter(a => a.gun === gun)[tur + 1])) break; await bekle(1050);
    }
    if (A.okuma.includes(gun)) await oku(gun);
  }
  if (A.bitis) {
    const Yn = await import(pathToFileURL(`${A.kok}/test/fixtures/d4c2-yenile-ortak.mjs`).href), Gr = await import(pathToFileURL(`${A.kok}/test/fixtures/devir-d4c1-ortak.mjs`).href);
    let no = 0; for (const ad of A.bitis) { no++; const t = Date.now();
      try { if (ad === "yenile") { const j = await Yn.bitir(api, await Yn.yenileBaslat(api, company)); sonuc.devir[`${no}yenile`] = { state: j.state, d: j.state === "done" ? "" : JSON.stringify(j.nedenler || j).slice(0, 2500) }; }
        else { const kod = (await api.get("/api/companies")).data.companies.find(c => c.id === company).code; const r = await Gr.geriAl(api, { company, code: kod, ikinciOnay: true }); sonuc.devir[`${no}gerial`] = { state: r.job.state, d: r.job.state === "done" ? "" : JSON.stringify(r.job).slice(0, 2500) }; } } catch (e) { sonuc.devir[`${no}${ad}`] = { state: "HATA", d: e.message.slice(0, 2500) }; }
      { const eskisi = sonuc.okuma[A.son]; await oku(`${A.son}`); sonuc.okuma[`${no}${ad}`] = sonuc.okuma[A.son]; sonuc.okuma[A.son] = eskisi; } if (sonuc.devir[`${no}${ad}`].state !== "done") break; }
  }
  if (A.yaz) writeFileSync(A.yaz, JSON.stringify({ O, company, hata: sonuc.hata }));
} finally { await side.server.app.close(); }
writeFileSync(A.cikti, JSON.stringify(sonuc));
const hs = Object.values(sonuc.hata).flatMap(h => Object.values(h));
console.log(A.cikti.split("/").pop(), JSON.stringify(sonuc.devir).slice(0, 2500), "boş", hs.filter(h => h === "boş").length, "red", hs.filter(h => h !== "boş").length, sonuc.uyari.join(";"), Object.entries(sonuc.okuma).map(([g, o]) => `${g} mutabakat=${o.mutabakat} kilit=${JSON.stringify(o.kilit)} ${o.bozuk.map(b => b.code + ":" + b.count).join(",")}`).join(" · "));
