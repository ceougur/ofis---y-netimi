// node seri.mjs --kod yeni|eski|son3 --devir 0|1|2|3 --tohum N --n 25 --out f.json [--gecis yeni|eski] (geçiş: 1. devirden sonra dosya öbür kodla açılır)
// [--yenile 1] ikinci devirden sonra Devri Yenile ×1; [--gerial 1] sonra Devri Geri Al. Adımlar hep aynı tohumdan.
import { mkdtempSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
const YENI = "/home/user/ofis---y-netimi/.claude/worktrees/agent-abd7bf35033400247";
const KOK = { yeni: YENI, eski: "/root/destek-ortam/dk2-devir/eski", son3: "/root/destek-ortam/ana-yk/son3" };
const arg = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map(x => x.trim().split(" ")));
const [kod, devirSay, tohum, n] = [arg.kod, Number(arg.devir), Number(arg.tohum), Number(arg.n || 25)];
const { islemler, saat, kurus } = await import(`${YENI}/test/fixtures/para-254-ortak.mjs`);
const yukle = async k => (await import(`${KOK[k]}/test/banka-210-ortak.mjs`)).boot;
const rnd = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const VADE = ["2027-02-10", "2027-06-15", "2028-02-10", "2028-02-10", "2028-02-10", "2028-06-15", "2029-02-10"];
const taksitli = (count, firstDue) => ({ cash: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
const acik = async (p, o) => { const c = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`))); return kurus(c.totals.balance) - kurus(c.totals.doubtfulQueue); };
export function senaryo(i, T) {
  const r = rnd(tohum * 1000 + i);
  const sec = a => a[Math.floor(r() * a.length)];
  const tur = i % 5 === 4 ? "tedarikci" : i % 5 === 3 ? "karma" : "satis";
  const adim = [];
  const kullanilan = new Set();
  const gun = (y, a1, a2) => { for (;;) { const a = a1 + Math.floor(r() * (a2 - a1 + 1)); const g = `${y}-${String(a).padStart(2, "0")}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`; if (!kullanilan.has(g) && !g.endsWith("01-05") && !(g < "2027-01-06" && g >= "2026-12-31")) { kullanilan.add(g); return g; } } };
  const tutar = () => 100 * (1 + Math.floor(r() * 5));
  // Çakışık vade: bu müşterinin kalemlerinin çoğu aynı vadeye.
  const ana = sec(VADE.slice(0, 6));
  const vade = min => { const v = r() < 0.75 ? ana : sec(VADE); return v >= min ? v : "2028-02-10"; };
  const ek = (g, ad, f) => adim.push([g, ad, f]);
  const belge = (y, a1, a2, kind = "sale") => { const g = gun(y, a1, a2); const v = vade(g); const t = tutar(); ek(g, `${kind === "sale" ? "fatura" : "alış"} ${t} v${v}`, (p, o) => p.fatura(o.C, g, 1, { rest: "open" }, { fiyat: t, vade: v, kind })); };
  const kart = (y, a1, a2) => { const g = gun(y, a1, a2); const v = vade(g); const c = 1 + Math.floor(r() * 3); const t = tutar(); const el = r() < 0.5;
    ek(g, `kart ${t}x${c} v${v}${el ? " elle" : ""}`, async (p, o) => { if (el) o.k.push(await p.kart(o.C, g, t * c, c, v)); else { const f = await p.fatura(o.C, g, c, taksitli(c, v), { fiyat: t }); o.k.push((await p.ok("f", p.api.get(p.w(`invoices/${f.id}`)))).planId); } }); };
  const yaz = (y, a1, a2, kind) => { const g = gun(y, a1, a2); const v = r() < 0.7 ? vade(g) : ""; const t = tutar(); ek(g, `${kind} ${t} v${v}`, (p, o) => p.kayit(o.C, kind, t, g, v ? { dueDate: v } : {})); };
  const para = (y, a1, a2, kind) => { const g = gun(y, a1, a2); const t = 50 * (1 + Math.floor(r() * 6)); ek(g, `${kind} ${t}`, (p, o) => p.kayit(o.C, kind, t, g)); };
  const suph = (y, a1, a2) => { const g = gun(y, a1, a2); const oran = sec([1, 0.5, 0.3]); ek(g, `şüpheli ×${oran}`, async (p, o) => { const b = Math.floor((await acik(p, o)) * oran / 1000) * 10; if (b > 0) await p.supheli(o.C, b, g); }); };
  const kez = (k, f) => { for (let j = 0; j < k; j += 1) f(); };
  const kac = m => Math.floor(r() * (m + 1));
  if (tur === "tedarikci") {
    kez(1 + kac(2), () => belge(2026, 3, 12, "purchase")); kez(kac(2), () => yaz(2026, 3, 12, "credit")); if (r() < 0.6) para(2026, 6, 12, "out"); if (r() < 0.3) yaz(2026, 9, 12, "debt");
    if (r() < 0.6) belge(2027, 2, 12, "purchase"); if (r() < 0.5) yaz(2027, 2, 12, "credit"); if (r() < 0.6) para(2027, 2, 12, "out"); para(2028, 1, 1, "out"); if (r() < 0.5) para(2028, 3, 5, "out");
  } else {
    kez(kac(3), () => belge(2026, 3, 12)); kez(kac(2), () => kart(2026, 3, 12)); kez(kac(2), () => yaz(2026, 3, 12, "debt")); if (!adim.length) belge(2026, 11, 12);
    if (r() < 0.5) para(2026, 6, 12, "in");
    if (tur === "karma") { if (r() < 0.6) para(2026, 6, 12, "out"); if (r() < 0.5) yaz(2026, 6, 12, "credit"); }
    const s = r(); if (s < 0.35) suph(2026, 12, 12); else if (s < 0.5) { suph(2026, 12, 12); suph(2026, 12, 12); } if (r() < 0.35) suph(2027, 2, 11);
    if (r() < 0.5) belge(2027, 2, 12); if (r() < 0.4) kart(2027, 2, 12); if (r() < 0.4) yaz(2027, 2, 12, "debt"); if (r() < 0.5) para(2027, 2, 12, "in"); if (tur === "karma" && r() < 0.4) para(2027, 2, 12, "out");
    para(2028, 1, 1, "in"); if (r() < 0.5) para(2028, 3, 5, "in");
    if (T >= 3 && r() < 0.6) para(2029, 1, 1, "in");
  }
  adim.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return { tur, adim };
}

// ---- özel hücreler ----
const F = (g, t, v, kind = "sale") => [g, `${kind} ${t} v${v}`, async (p, o) => { (o.f ||= []).push(await p.fatura(o.C, g, 1, { rest: "open" }, { fiyat: t, vade: v, kind })); }];
const F2 = (g, t, v) => [g, `fatura2x ${t} v${v}`, async (p, o) => { (o.f ||= []).push(await p.fatura(o.C, g, 2, { rest: "open" }, { fiyat: t, vade: v })); }];
const KA = (g, t, c, v) => [g, `kart ${t}x${c} v${v}`, async (p, o) => { o.k.push(await p.kart(o.C, g, t * c, c, v)); }];
const Y = (g, kind, t, v = "") => [g, `${kind} ${t} v${v}`, (p, o) => p.kayit(o.C, kind, t, g, v ? { dueDate: v } : {})];
const S = (g, t) => [g, `şüpheli ${t}`, (p, o) => p.supheli(o.C, t, g)];
const COZ = g => [g, "şüpheliden çıkar", async (p, o) => { const { records } = await p.ok("ş", p.api.get(p.w(`accounts/${o.C}/doubtful`))); await p.ok("çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${records.find(r => r.status === "open").id}/release`), { date: g, reason: "other", note: "x" })); }];
const KAPAT = (g, i = 0) => [g, "kart kapat keep", (p, o) => p.ok("kapat", p.api.put(p.w(`plans/${o.k[i]}`), { status: "closed", closeRule: "keep" }))];
const BEK = g => [g, "bekle", () => new Promise(z => setTimeout(z, 1200))];
const IADE = (g, i = 0) => [g, "iade 1", async (p, o) => { const f = o.f[i]; if (arg.devir > 0 && g > "2027-01-05") f.arsiv = `arsiv:2026:${f.id}`; await p.iade(o.C, f, g, 1); }];
const DAGIT = (g, i, c, v) => [g, `dağıt ${c} v${v}`, (p, o) => p.ok("dağıt", p.api.post(p.w(`plans/${o.k[i]}/distribute`), { count: c, firstDue: v, everyMonths: 1 }))];
const VAD = (g, i, v) => [g, `taksit vade ${v}`, async (p, o) => { const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[i]}`))); await p.ok("taksit", p.api.put(p.w(`plans/${o.k[i]}/items/${items[0].id}`), { dueDate: v })); }];
const BAGLI = (g, t, sira = 0) => [g, `faturaya bağlı ${t}`, async (p, o) => { const l = await p.secici(o.C); (o.not ||= []).push(l.map(x => x.kalan)); await p.kayit(o.C, "in", t, g, { invoiceId: l[sira].id }); }];
const MAHSUP = (g, t, v) => [g, `alış ${t} + Mahsup Et`, async (p, o) => { const a = await p.fatura(o.C, g, 1, { rest: "open" }, { kind: "purchase", fiyat: t, vade: v }); const r = await p.ok("aday", p.api.get(p.w(`invoices/${a.id}/offsets`))); cikti.aday ||= {}; cikti.aday[o.ad] = temiz(r); const tum = [...(r.candidates || []), ...(r.invoices || []), ...(r.entries || [])]; const ilk = tum[0]; if (!ilk) throw new Error("aday yok"); await p.mahsup(a.id, (r.entries || []).includes(ilk) ? "entry" : "invoice", ilk.id, Math.min(t, ilk.left ?? ilk.open ?? t), g); }];
const W = "2028-02-10"; const J = "2028-01-15";
const OZEL = {
  kapaliKart: [F("2026-11-01", 200, W), KA("2026-11-05", 300, 1, W), KAPAT("2026-11-10"), F("2026-11-20", 400, W), Y(J, "in", 250)],
  kapaliKart2: [KA("2026-11-05", 300, 1, W), KAPAT("2027-03-10"), F("2026-11-20", 400, W), S("2026-12-10", 200), Y(J, "in", 250)],
  geriOdeme: [Y("2026-06-01", "in", 100), Y("2026-06-15", "out", 400), F("2026-11-20", 200, W), KA("2026-12-01", 300, 1, W), Y(J, "in", 350)],
  geriOdemeSuph: [Y("2026-06-15", "out", 400), F("2026-11-20", 200, W), S("2026-12-10", 300), S("2027-05-10", 200), Y(J, "in", 100)],
  ayniGun: [F("2026-12-01", 200, W), BEK("2026-12-01"), Y("2026-12-01", "debt", 300, W), BEK("2026-12-01"), F("2026-12-01", 400, W), Y(J, "in", 250)],
  ayniGun2: [Y("2026-12-01", "debt", 300, W), BEK("2026-12-01"), F("2026-12-01", 200, W), BEK("2026-12-01"), KA("2026-12-01", 500, 1, W), S("2026-12-10", 250), Y(J, "in", 100)],
  geriTarih: [KA("2026-12-05", 300, 1, W), F("2026-12-08", 200, W), ["2026-12-20", "geri tarihli Borç Yaz 02.12", (p, o) => p.kayit(o.C, "debt", 150, "2026-12-02", { dueDate: W })], Y(J, "in", 100)],
  yeniYilOnce: [F("2026-12-08", 200, W), Y("2026-12-09", "debt", 100, W), KA("2027-03-01", 300, 1, W), F("2027-04-01", 150, W), S("2027-05-01", 250), Y(J, "in", 100)],
  cozulen: [F("2026-11-01", 300, W), KA("2026-11-05", 300, 1, W), S("2026-12-10", 400), COZ("2027-04-10"), Y(J, "in", 100)],
  cozulen2: [Y("2026-11-01", "debt", 300, W), F("2026-11-03", 200, W), KA("2026-11-05", 300, 1, W), S("2026-12-10", 400), COZ("2027-04-10"), S("2027-06-10", 250), Y(J, "in", 100)],
  kismiCozulen: [Y("2026-11-01", "debt", 300), F("2026-11-03", 200, W), S("2026-12-10", 500), Y("2027-06-10", "in", 120), KA("2027-07-05", 300, 1, W), Y(J, "in", 100)],
  mahsup: [F("2026-11-01", 300, W), Y("2026-11-02", "debt", 200, W), KA("2026-11-05", 300, 1, W), MAHSUP(J, 250, "2028-06-01")],
  mahsupSuph: [F("2026-11-01", 300, W), F("2026-11-02", 200, W), S("2026-12-10", 400), MAHSUP(J, 250, "2028-06-01")],
  bagli: [F("2026-11-01", 300, W), F("2026-11-02", 200, W), KA("2026-11-05", 300, 1, W), S("2026-12-10", 350), BAGLI(J, 150, 1)],
  iade27: [F2("2026-11-01", 200, W), KA("2026-11-05", 300, 1, W), IADE("2027-03-01"), Y(J, "in", 100)],
  iade26: [F2("2026-11-01", 200, W), IADE("2026-11-20"), KA("2026-11-05", 300, 1, W), Y(J, "in", 100)],
  iade28: [F2("2026-11-01", 200, W), KA("2026-11-05", 300, 1, W), IADE(J)],
  vade28: [F("2026-11-01", 200, W), KA("2026-11-05", 300, 1, "2028-06-10"), S("2026-12-10", 200), VAD(J, 0, W), Y("2028-01-16", "in", 100)],
  dagit28: [Y("2026-11-01", "debt", 200, W), KA("2026-11-05", 300, 1, "2028-06-10"), F("2027-11-05", 300, W), DAGIT(J, 0, 2, "2028-01-10"), Y("2028-01-16", "in", 250)],
  dagit27: [Y("2026-11-01", "debt", 200, W), KA("2026-11-05", 300, 1, "2028-06-10"), S("2026-12-10", 300), DAGIT("2027-06-15", 0, 2, "2028-01-10"), Y("2028-01-16", "in", 250)],
  yasDort: [Y("2026-05-01", "debt", 200), Y("2026-08-01", "debt", 300), Y("2027-05-01", "debt", 100), Y(J, "in", 250)],
  yasSuph: [Y("2026-05-01", "debt", 200), Y("2026-08-01", "debt", 300, W), S("2027-05-01", 350), Y(J, "in", 100)],
  yasSuph2: [Y("2026-05-01", "debt", 200), Y("2026-08-01", "debt", 300, W), S("2026-12-01", 350), S("2027-05-01", 100), Y(J, "in", 100)],
  N_tekYil: [F("2026-10-01", 400, "2028-06-10"), S("2026-10-10", 400), F("2026-11-01", 300, "2027-01-10"), S("2026-12-10", 150)],
  N_tekYilBirSuph: [F("2026-10-01", 400, "2028-06-10"), S("2026-10-10", 400), F("2026-11-01", 300, "2027-01-10")],
  N_ikiYil: [F("2026-10-01", 400, "2029-02-10"), S("2026-10-10", 400), F("2027-03-01", 300, W), S("2027-05-10", 150)],
  N_ikiYilBirSuph: [F("2026-10-01", 400, "2029-02-10"), S("2026-10-10", 400), F("2027-03-01", 300, W)],
  N_ikiYilTahsilat: [F("2026-10-01", 400, "2029-02-10"), S("2026-10-10", 400), F("2027-03-01", 300, W), S("2027-05-10", 150), Y("2028-01-15", "in", 50)],
  N_ikiYilTahsilat27: [F("2026-10-01", 400, "2029-02-10"), S("2026-10-10", 400), F("2027-03-01", 300, W), S("2027-05-10", 150), Y("2027-07-12", "in", 50)],
  N_ikiYilBorcYaz: [Y("2026-10-01", "debt", 400, "2029-02-10"), S("2026-10-10", 400), F("2027-03-01", 300, W), S("2027-05-10", 150)],
  N_ikiYilKart: [KA("2026-10-01", 400, 1, "2029-02-10"), S("2026-10-10", 400), F("2027-03-01", 300, W), S("2027-05-10", 150)],
  T_avans: [Y("2026-06-01", "out", 500), F("2026-11-01", 200, W, "purchase"), F("2027-11-01", 200, W, "purchase"), Y("2027-11-05", "credit", 300, W), Y(J, "out", 100)],
  T_sira: [F("2026-11-01", 200, W, "purchase"), Y("2026-11-05", "credit", 300, W), F("2027-03-01", 250, W, "purchase"), Y(J, "out", 250)],
  T_borc: [Y("2026-06-01", "debt", 300, W), F("2026-11-01", 500, W, "purchase"), Y("2027-06-01", "out", 100), Y(J, "out", 50)],
};
const DEVIRLER = [["2027-01-05", "2026-12-31"], ["2028-01-05", "2027-12-31"], ["2029-01-05", "2028-12-31"]];
const OKU = [["2027-01-20", 1], ["2028-01-20", 2], ["2028-02-20", 2], ["2028-07-20", 2], ["2029-02-20", 3]];
const T = Number(arg.oku || Math.max(devirSay, 2));
const okumalar = OKU.filter(([, y]) => y <= T).map(([g]) => g);
const son = okumalar.at(-1);
const temiz = x => JSON.parse(JSON.stringify(x).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{24,64}/g, "#"));
async function iş(api, url, id, ms = 240000) { const t = Date.now(); for (;;) { const j = (await api.get(`${url}/${id}`)).data; if (j.state !== "running") return j; if (Date.now() - t > ms) throw new Error("iş süresi"); await new Promise(z => setTimeout(z, 50)); } }
const cikti = { arg, senaryo: {}, hata: {}, okuma: {}, devir: {}, satir: {}, mutabakat: {} };
const s = saat("2026-01-02");
const kok = mkdtempSync(path.join(process.env.TMPDIR, `seri-${kod}-`));
const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
let side = await (await yukle(kod))({ ...dizin, now: s.now });
let company = (await side.api.post("/api/companies", { name: "Seri" })).data.company.id;
let p = islemler(side.api, company);
const canli = () => { const { companies } = side.app; return path.join(companies.dirsOf(companies.get(company)).dataDir, "destekofis.sqlite"); };
const O = {};
if (arg.ozel) for (const [ad, ham] of Object.entries(OZEL)) { if (arg.yalniz && !arg.yalniz.split(',').some(x => ad.startsWith(x))) continue; const adim = ham.map((a, i) => [a, i]).sort(([a, i], [b, j]) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : i - j)).map(([a]) => a); O[ad] = { ad, tur: ad.startsWith("T_") ? "tedarikci" : "satis", adim, k: [] }; cikti.senaryo[ad] = adim.map(([g, x]) => `${g} ${x}`); }
else for (let i = 0; i < n; i += 1) { const { tur, adim } = senaryo(i, T); O[i] = { ad: `Cari ${String(i).padStart(3, "0")}`, tur, adim, k: [] }; cikti.senaryo[O[i].ad] = [tur, ...adim.map(([g, ad]) => `${g} ${ad}`)]; }
for (const o of Object.values(O)) o.C = await p.cari(o.ad, o.tur === "tedarikci" ? "supplier" : "customer");
async function devirSatirlari(ad) {
  const db = new DatabaseSync(canli(), { readOnly: true });
  try {
    const say = {};
    for (const row of db.prepare("SELECT a.name AS cari, e.id, e.kind, e.amount, e.note, e.due_date AS vade, e.date, e.is_opening AS acilis, e.devir_role AS rol, e.expected_date AS soz FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' ORDER BY e.rowid").all().map(x => ({ ...x }))) (say[row.cari] ||= []).push(Object.values(temiz(row)).join(" | "));
    for (const row of db.prepare("SELECT a.name AS cari, p.total, p.devir_open_minor AS pay FROM plans p JOIN accounts a ON a.id = p.account_id ORDER BY p.rowid").all()) (say[row.cari] ||= []).push(`kart ${row.total} ${row.pay}`);
    cikti.satir[ad] = say;
  } finally { db.close(); }
}
async function devret(cutoff) {
  const govde = { company, cutoff, option: "borc-alacak" };
  const on = await side.api.post("/api/admin/devir/preview", govde);
  if (on.status !== 200) throw new Error(`ön izleme ${cutoff}: ${JSON.stringify(on.data).slice(0, 900)}`);
  const oj = await iş(side.api, "/api/admin/devir/preview", on.data.id);
  if (oj.state !== "done") throw new Error(`ön izleme ${cutoff}: ${JSON.stringify(oj.error || oj).slice(0, 900)}`);
  const basla = await side.api.post("/api/admin/devir/uygula", { ...govde, previewId: oj.id });
  if (basla.status !== 200) throw new Error(`devir ${cutoff}: ${JSON.stringify(basla.data).slice(0, 1500)}`);
  const j = await iş(side.api, "/api/admin/devir/uygula", basla.data.id);
  if (j.state !== "done") throw new Error(`devir ${cutoff}: ${JSON.stringify(j.nedenler || j.error || j).slice(0, 1500)}`);
  const rapor = (await side.api.get(`/api/admin/devir/rapor?company=${company}&year=${cutoff.slice(0, 4)}`));
  cikti.devir[cutoff] = { rapor: rapor.status === 200 ? temiz(rapor.data) : rapor.status };
  await devirSatirlari(cutoff);
}
async function gorunum(gun) {
  const adlar = Object.values(O).map(o => o.ad);
  const out = Object.fromEntries(adlar.map(ad => [ad, {}]));
  const y1 = Number(gun.slice(0, 4));
  const vadeler = [`from=2026-01-01&to=${y1}-01-31`, `from=${y1}-02-01&to=${y1}-06-30`, `from=${y1}-07-01&to=2031-12-31`];
  for (const [id, sorgular] of [["alacak-yaslandirma", [""]], ["taksit-kartlari", ["planStatus=all"]], ["taksit-vadeleri", vadeler], ["geciken-taksitler", [""]], ["supheli-alacaklar", [""]]]) {
    const satirlar = [];
    for (const q of sorgular) { const { rows, total } = await p.rapor(id, q); if (rows.length !== total) (cikti.kesik ||= []).push(`${gun} ${id} ${rows.length}/${total}`); satirlar.push(...rows); }
    for (const ad of adlar) out[ad][id] = temiz(satirlar.filter(row => row.includes(ad)).map(row => row.map(String).join(" | ")));
  }
  const mizan = await p.ok("mizan", side.api.get(p.w("ledger")));
  cikti.mizan ||= {}; cikti.mizan[gun] = mizan.trial.accounts.filter(r => /^(120|128|129|320|100)/.test(r.code)).map(r => `${r.code} ${kurus(r.balance)}`);
  const takvim = (await p.ok("takvim", side.api.get(p.w("dues")))).items;
  const vt = await side.api.get(p.w(`overview/vade-takip?from=${y1}-01-01&to=2031-12-31`));
  if (vt.status !== 200) cikti.vtHata = `${vt.status} ${JSON.stringify(vt.data).slice(0, 200)}`;
  const vtSatir = Object.values(vt.data || {}).filter(Array.isArray).flat();
  for (const o of Object.values(O)) {
    const c = await p.ok("cari", side.api.get(p.w(`accounts/${o.C}`)));
    const t = c.totals; const x = out[o.ad];
    Object.assign(x, { bakiye: kurus(t.balance), gecikmis: kurus(t.overdueDebt), gecikmisAlacak: kurus(t.overdueCredit ?? t.overduePayable), gecikenAdet: t.overdueDebtCount, supheli: kurus(t.doubtfulQueue) });
    x.kartlar = [];
    for (const id of o.k) { const { items, totals } = await p.ok("kart", side.api.get(p.w(`plans/${id}`))); x.kartlar.push([kurus(totals.remaining), ...items.map(i => `${i.dueDate}:${kurus(i.remaining)}`)].join(" ")); }
    const r = await p.rapor("acik-faturalar", `account=${o.C}`);
    x.acikFaturalar = r.rows.map(row => row.map(String).join(" | "));
    x.ekstre = temiz((await p.rapor("cari-ekstre", `account=${o.C}&from=${y1}-01-01&to=${gun}`)).rows.map(row => row.map(String).join(" | ")));
    x.takvim = temiz(takvim.filter(i => i.accountId === o.C || i.person === o.ad || i.party === o.ad).map(i => [i.dueDate || i.date, i.direction, kurus(i.amount), i.label, i.note || "", i.state].join(" | ")).sort());
    x.vadeTakip = temiz(vtSatir.filter(i => i && i.party === o.ad).map(i => [i.date, i.direction, kurus(i.amount), i.label, i.detail].join(" | ")).sort());
    x.secici = (await p.secici(o.C, o.tur === "tedarikci" ? "purchase" : "sale")).map(z => `${z.no} ${z.kalan}`);
  }
  cikti.okuma[gun] = out;
  const m = await p.ok("Mutabakat", side.api.get(p.w("ledger/integrity")));
  cikti.mutabakat[gun] = m.ok ? `TAMAM ${m.checks.length}` : m.checks.filter(k => k.ok === false);
}
const gunler = [...new Set([...Object.values(O).flatMap(o => o.adim.map(([g]) => g)), ...okumalar, ...DEVIRLER.map(([g]) => g)])].filter(g => g <= son).sort();
try {
  for (const g of gunler) {
    s.gun(g);
    const d = DEVIRLER.findIndex(([x]) => x === g);
    if (d >= 0 && d < devirSay) {
      await devret(DEVIRLER[d][1]);
      if (d === 0 && arg.gecis) { await side.server.app.close(); side = await (await yukle(arg.gecis))({ ...dizin, now: s.now }); p = islemler(side.api, company); }
    }
    for (const o of Object.values(O)) for (const [gg, ad, f] of o.adim) if (gg === g) { try { await f(p, o); } catch (e) { (cikti.hata[o.ad] ||= []).push(`${g} ${ad}: ${String(e.message).slice(0, 300)}`); } }
    if (okumalar.includes(g)) await gorunum(g);
    if (g === "2028-01-20" && arg.yenile) {
      const ortak = await import(`${YENI}/test/fixtures/d4c2-yenile-ortak.mjs`);
      cikti.yenilemedenOnce = cikti.okuma[g]; cikti.satirOnce = cikti.satir["2027-12-31"];
      const j = await ortak.bitir(side.api, await ortak.yenileBaslat(side.api, company));
      cikti.yenile = j.state === "done" ? "done" : j.nedenler || j;
      await devirSatirlari("2027-12-31"); await gorunum(g);
    }
  }
  if (arg.gerial) {
    const g4 = await import(`${YENI}/test/fixtures/devir-d4c1-ortak.mjs`);
    const kodu = side.app.companies.get(company).code;
    const { job } = await g4.geriAl(side.api, { company, code: kodu, ikinciOnay: true });
    cikti.geriAl = job.state === "done" ? "done" : job.nedenler || job;
    await gorunum(son); cikti.geriAlinca = cikti.okuma[son];
  }
} catch (e) { cikti.DURDU = String(e.stack || e).slice(0, 2500); }
writeFileSync(arg.out, JSON.stringify(cikti));
console.log(kod, arg.gecis || "", "devir", devirSay, "tohum", tohum, "hata", Object.keys(cikti.hata).length, "mutabakat", Object.values(cikti.mutabakat).map(m => (typeof m === "string" ? m : `BOZUK ${JSON.stringify(m).slice(0, 300)}`)).join(","), cikti.kesik || "", cikti.vtHata || "", cikti.yenile || "", cikti.geriAl || "", cikti.DURDU || "");
await side.server.app.close();
process.exit(cikti.DURDU ? 1 : 0);
