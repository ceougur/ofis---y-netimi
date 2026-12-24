// ÇIKIŞ YOLLARI: iki gözün uç durumlarında (B1, Y1, Y2, O1) yeni kodda kırmızıya düşen dosya, kullanıcı ne yapınca düzeliyor. Kullanım: node cikis.mjs <kod ağacı> [harf]
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path"; import { createRequire } from "node:module"; import { mkdirSync } from "node:fs";
const KOD = process.argv[2], YALNIZ = (process.argv[3] || "").split(",").filter(Boolean), T = `${KOD}/test/`;
const { boot } = await import(`${T}banka-210-ortak.mjs`);
const { bootVersion } = await import(`${T}guvenilirlik/surumler.mjs`);
const { saat } = await import(`${T}fixtures/para-254-ortak.mjs`);
const W = "/api/workspace", env = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, bos = { cash: [], cheques: [], endorse: [], rest: "open" };
const s = saat("2026-10-01");
const satir = (t, ek = {}) => [{ name: "Mal", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, ...ek }];
const is = (api, D) => {
  const ist = async (ne, p) => { const r = await p; if (r.status !== 200) D.red.push(`${ne}: ${r.status} ${String(r.data?.error || r.error || "").slice(0, 230)}`); return r; };
  const cari = async () => (await api.get(`${W}/accounts/${D.C}`)).data;
  const tahsilat = async t => (await cari()).entries.find(x => x.kind === "in" && Number(x.amount) === t);
  const kayit = async () => (await api.get(`${W}/accounts/${D.C}/doubtful`)).data.records;
  return {
    ac: async () => { D.C = (await api.post(`${W}/accounts`, { name: "Müşteri", type: "customer", registeredOn: "2026-09-01" })).data.id; },
    fatura: async (g, t) => { D.f = (await ist("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: D.C, issueDate: g, lines: satir(t), payment: bos, force: true }))).data.id; D.l = (await api.get(`${W}/invoices/${D.f}`)).data.lines[0].id; },
    iade: (g, t) => ist("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: D.C, originalId: D.f, issueDate: g, lines: satir(t, { originLineId: D.l }), payment: bos, force: true })),
    supheli: async (g, t) => { D.d = (await ist("Şüpheliye Al", api.post(`${W}/accounts/${D.C}/doubtful`, { amount: String(t), date: g, reason: "other" }))).data.record?.id; },
    coz: g => ist("Şüpheliden Çıkar", api.post(`${W}/accounts/${D.C}/doubtful/${D.d}/release`, { date: g })),
    degersiz: (g, t) => ist(`Değersiz ${t}`, api.post(`${W}/accounts/${D.C}/doubtful/${D.d}/write-off`, { amount: String(t), date: g })),
    degersizSil: async () => { const e = (await cari()).entries.filter(x => /ersiz/.test(JSON.stringify(x))).at(-1); D.son = e?.id; await ist("Değersiz sil", api.del(`${W}/accounts/${D.C}/doubtful/${D.d}/write-offs/${e?.id}`)); },
    borc: (g, t) => ist("borç", api.post(`${W}/accounts/${D.C}/entries`, { kind: "debt", amount: String(t), date: g, note: `b${t}`, similarOk: true })),
    bagli: (g, t) => ist(`faturaya ${t} (${g})`, api.post(`${W}/accounts/${D.C}/entries`, { kind: "in", amount: String(t), date: g, method: "cash", invoiceId: D.f, note: `t${t}`, similarOk: true })),
    bagsiz: (g, t) => ist(`faturasız ${t} (${g})`, api.post(`${W}/accounts/${D.C}/entries`, { kind: "in", amount: String(t), date: g, method: "cash", note: `t${t}`, similarOk: true })),
    indir: async (eski, yeni) => { const e = await tahsilat(eski); await ist(`${eski} → ${yeni}`, api.put(`${W}/accounts/${D.C}/entries/${e.id}`, { kind: "in", amount: String(yeni), date: e.date, method: "cash", invoiceId: D.f, note: e.note || "", similarOk: true })); },
    sil: async t => { const e = await tahsilat(t); await ist(`tahsilat ${t} silinir`, api.del(`${W}/accounts/${D.C}/entries/${e?.id}`)); },
    kilit: g => ist(`kilit ${g || "kalkar"}`, api.put("/api/admin/period-lock", { lockedUntil: g, force: true })),
    cek: async (g, t) => { D.q = (await ist(`çek ${t}`, api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: String(t), issueDate: g, dueDate: "2027-03-20", accountId: D.C, serialNo: "UC-1", invoiceId: D.f }))).data?.id; },
    cekTutar: async t => { const q = (await api.get(`${W}/cheques/${D.q}`)).data; await ist(`çek → ${t}`, api.put(`${W}/cheques/${D.q}`, { ...(q.cheque || q), amount: String(t), invoiceId: D.f, updatedAt: undefined })); },
    oku: async () => { const c = await cari(), m = (await api.get(`${W}/ledger/integrity`)).data, k = (await kayit()).reduce((t, x) => t + (x.status === "open" ? x.remainingMinor : 0), 0) / 100; return `bakiye ${c.totals.balance} · şüpheli ${k} · ${m.ok ? "YEŞİL" : `KIRMIZI ${m.checks.filter(x => x.ok === false).map(x => `${x.code}: ${String((x.sample || x.items || [x.detail])[0]).slice(0, 130)}`).join(" ; ")}`}`; },
  };
};
const BAS = [["2026-10-01", "borc", "2026-10-01", 500], ["2026-10-02", "fatura", "2026-10-02", 1000], ["2026-10-05", "iade", "2026-10-05", 400], ["2026-10-06", "supheli", "2026-10-06", 500]];
const yur = async (A, adimlar) => { for (const [gun, ne, ...a] of adimlar) { s.gun(gun); await A[ne](...a); } };
// [ad, 2.5.4'te yazılan adımlar, yeni kodda sürdürülen adımlar, çıkış yolları]
const SEN = {
  B1: ["geriye tarihli Değersiz", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-15", "borc", "2027-01-15", 1000], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-22", "bagsiz", "2027-01-22", 300], ["2027-01-25", "degersiz", "2027-01-21", 200]], [], {
    "tahsilatı böl (600 + 200)": [["2027-01-26", "indir", 800, 600], ["2027-01-26", "bagsiz", "2027-01-14", 200]],
    "Değersiz'i sil, bugünle yaz": [["2027-01-26", "degersizSil"], ["2027-01-26", "degersiz", "2027-01-26", 200]],
    "Değersiz'i sil, böl, sonra yaz": [["2027-01-26", "degersizSil"], ["2027-01-26", "indir", 800, 600], ["2027-01-26", "bagsiz", "2027-01-14", 200]] }],
  Y1: ["ikinci kilitten sonra geriye tarihli tahsilat", null, [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-02-05", "kilit", "2027-01-31"], ["2027-02-20", "coz", "2027-02-20"], ["2027-02-22", "bagsiz", "2027-02-10", 200]], {
    "geriye tarihliyi sil, bugünle yaz": [["2027-02-23", "sil", 200], ["2027-02-23", "bagsiz", "2027-02-23", 200]],
    "kilidi 31.12'ye al, böl, yeniden kilitle": [["2027-02-23", "kilit", "2026-12-31"], ["2027-02-23", "indir", 800, 600], ["2027-02-23", "bagsiz", "2027-01-14", 200], ["2027-02-23", "kilit", "2027-01-31"]] }],
  Y2: ["Değersiz silinince", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-02-06", "borc", "2027-02-06", 1000], ["2027-02-08", "degersiz", "2027-02-08", 500]], [["2027-02-10", "kilit", "2027-01-31"], ["2027-02-12", "degersizSil"]], {
    "Değersiz 300 yeniden": [["2027-02-13", "degersiz", "2027-02-13", 300]],
    "kilidi 31.12'ye al, böl, yeniden kilitle": [["2027-02-13", "kilit", "2026-12-31"], ["2027-02-13", "indir", 800, 600], ["2027-02-13", "bagsiz", "2027-01-14", 200], ["2027-02-13", "kilit", "2027-01-31"]] }],
  O1: ["kilitten önceki çek kilitten sonra büyütülür", null, [...BAS, ["2027-01-14", "cek", "2027-01-14", 300], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-22", "cekTutar", 800]], {
    "Ocak da kilitlenir": [["2027-02-05", "kilit", "2027-01-31"]],
    "çek 600'e iner": [["2027-01-23", "cekTutar", 600]] }],
  O2: ["aynı çek, hepsi 2.5.4'te", [...BAS, ["2027-01-14", "cek", "2027-01-14", 300], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-22", "cekTutar", 800]], [], { "(yeni kodda açılır)": [] }],
};

const { chromium } = createRequire(path.join(KOD, "package.json"))("playwright");
const { installPageClock, ADMIN_PASSWORD } = await import(`${T}helpers.mjs`);
const CIK = "/root/destek-ortam/ana-yk/ek-tmp/suzgec/ekran-uc"; mkdirSync(CIK, { recursive: true });
const tarayici = await chromium.launch();
for (const [harf, [ad, eski, yeni]] of Object.entries(SEN)) {
  if (YALNIZ.length && !YALNIZ.includes(harf)) continue;
  console.log(`\n${harf}) ${ad}`);
  const kok = mkdtempSync(path.join(tmpdir(), "uc-")); const D = { red: [] }; let dir = `${kok}/y`;
  if (eski) { s.gun("2026-10-01"); const e = await bootVersion("v2.5.4", { dataDir: dir, backupDir: `${kok}/b`, now: s.now, env }); const A = is(await e.login(), D); await A.ac(); await yur(A, eski); await e.close(); } else s.gun("2026-10-01");
  const y = await boot({ dataDir: dir, backupDir: `${kok}/b2`, now: s.now, env }), A = is(y.api, D);
  if (!eski) await A.ac();
  await yur(A, yeni); console.log(`  API: ${await A.oku()}${D.red.length ? ` RED ${D.red.join(" | ")}` : ""}`);
  const ctx = await tarayici.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
  const page = await ctx.newPage(); const an = () => { const n = s.now(); return n instanceof Date ? n.getTime() : Number(n); }; await installPageClock(page, { ms: an, now: s.now });
  const giris = await ctx.request.post(`${y.server.base}/api/auth/login`, { data: { username: "admin", password: ADMIN_PASSWORD } }); if (giris.status() !== 200) console.log("giriş", giris.status(), (await giris.text()).slice(0, 200));
  await page.goto(`${y.server.base}/admin.html#system`, { waitUntil: "load" });
  await page.click('.adm-tabs [data-tab="system"]').catch(() => {});
  await page.waitForFunction(() => /Mutabakat/.test(document.querySelector("#adm-integrity-status")?.textContent || ""), null, { timeout: 15000 });
  const yazi = (await page.textContent("#adm-integrity-status")).replace(/\u00a0/g, " "), sinif = await page.$eval("#adm-integrity-status", n => n.className);
  await page.$eval("#adm-integrity-status", n => n.scrollIntoView({ block: "center" })); await page.screenshot({ path: `${CIK}/${harf}-sistem.png` });
  console.log(`  YÖNETİM › SİSTEM [${/error/.test(sinif) ? "KIRMIZI" : /warn/.test(sinif) ? "SARI" : "renksiz"}]: ${yazi}`);
  const r = (await y.api.get(`${W}/report-center/defter-mutabakati?preset=all`)).data; const metin = JSON.stringify(r);
  const satirlar = (r.rows || r.groups?.flatMap(g => g.rows || []) || []).filter(x => /Fark|Uyarı|sapma/i.test(JSON.stringify(x)));
  console.log(`  DEFTER MUTABAKATI raporu: ${satirlar.slice(0, 6).map(x => JSON.stringify(x).slice(0, 700)).join("\n     ") || metin.slice(0, 500)}`);
  await ctx.close(); await y.server.close();
}
await tarayici.close();
process.exit(0);
