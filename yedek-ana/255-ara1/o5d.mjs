// O5 (dk-son-3): şüpheli müşteride, iadeli faturaya bağlı fazla tahsilat + 31.12 kilidi. Dosyayı v2.5.4'ün gerçek kodu yazar; aynı dosya yeni kodda açılır; aynı işler yeni kodda baştan yazılır.
// Kullanım: node o5.mjs <kod ağacı> [senaryo harfleri]
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const KOD = process.argv[2];
const YALNIZ = (process.argv[3] || "").split(",").filter(Boolean);
const T = `${KOD}/test/`;
const { boot } = await import(`${T}banka-210-ortak.mjs`);
const { bootVersion } = await import(`${T}guvenilirlik/surumler.mjs`);
const { saat } = await import(`${T}fixtures/para-254-ortak.mjs`);
const W = "/api/workspace";
const env = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
const s = saat("2026-10-01");
const satir = (t, ek = {}) => [{ name: "Mal", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, ...ek }];

async function yaz(api, H) {
  const C = (await api.post(`${W}/accounts`, { name: "Müşteri", type: "customer", registeredOn: "2026-09-01" })).data.id;
  const red = [];
  const F = {};
  const ist = async (ne, p) => {
    const r = await p;
    if (r.status !== 200) red.push(`${ne}: ${r.status} ${String(r.data?.error || r.error || "").slice(0, 200)}`);
    return r.data;
  };
  const A = {
    fatura: async (g, t) => { const f = await ist("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: g, lines: satir(t), payment: bos, force: true })); F.id = f.id; F.l = (await api.get(`${W}/invoices/${f.id}`)).data.lines[0].id; },
    iade: (g, t) => ist("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, originalId: F.id, issueDate: g, lines: satir(t, { originLineId: F.l }), payment: bos, force: true })),
    supheli: async (g, t) => { const r = await ist("Şüpheliye Al", api.post(`${W}/accounts/${C}/doubtful`, { amount: String(t), date: g, reason: "other" })); F.d = r.record?.id; },
    coz: g => ist("Şüpheliden Çıkar", api.post(`${W}/accounts/${C}/doubtful/${F.d}/release`, { date: g })),
    degersiz: (g, t) => ist(`Değersiz ${t}`, api.post(`${W}/accounts/${C}/doubtful/${F.d}/write-off`, { amount: String(t), date: g })),
    degersizSil: async () => { const e = (await api.get(`${W}/accounts/${C}`)).data.entries.filter(x => /Değersiz/i.test(String(x.note || x.label || "")) || x.kind === "writeoff" || x.writeOff); const y = (await api.get(`${W}/accounts/${C}/doubtful`)).data.records.flatMap(r => (r.writeOffs || r.lines || r.entries || []).map(w => ({ r: r.id, w: w.id || w.entryId, k: w.kind || w.type }))); const id = e.at(-1)?.id || y.at(-1)?.w; if (!id) { red.push(`Değersiz satırı bulunamadı: ${JSON.stringify(y).slice(0, 200)}`); return; } await ist("Değersiz sil", api.del(`${W}/accounts/${C}/entries/${id}`)); },
    indir: async t => { const e = (await api.get(`${W}/accounts/${C}`)).data.entries.find(x => x.kind === "in"); await ist(`tahsilat ${t} yapılır`, api.put(`${W}/accounts/${C}/entries/${e.id}`, { kind: "in", amount: String(t), date: e.date, method: "cash", invoiceId: F.id, note: e.note || "", similarOk: true })); },
    bosalt: async () => { const e = (await api.get(`${W}/accounts/${C}`)).data.entries.find(x => x.kind === "in"); await ist("faturası boşaltılır", api.put(`${W}/accounts/${C}/entries/${e.id}`, { kind: "in", amount: String(e.amount), date: e.date, method: "cash", invoiceId: "", note: e.note || "", similarOk: true })); },
    borc: (g, t) => ist("borç", api.post(`${W}/accounts/${C}/entries`, { kind: "debt", amount: String(t), date: g, note: `b${t}`, similarOk: true })),
    bagli: (g, t) => ist(`faturaya bağlı ${t} (${g})`, api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: String(t), date: g, method: "cash", invoiceId: F.id, note: `t${t}`, similarOk: true })),
    bagsiz: (g, t) => ist(`bağsız ${t} (${g})`, api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: String(t), date: g, method: "cash", note: `t${t}`, similarOk: true })),
    kilit: g => ist("kilit", api.put("/api/admin/period-lock", { lockedUntil: g, force: true })),
  };
  const ara = [];
  for (const [gun, is, ...a] of H) {
    s.gun(gun);
    await A[is](...a);
    ara.push(`${is}→${await kisa(api, C)}`);
  }
  return { C, red, ara };
}
const kayitlar = async (api, C) => (await api.get(`${W}/accounts/${C}/doubtful`)).data.records.reduce((t, x) => t + (x.status === "open" ? x.remainingMinor : 0), 0) / 100;
const kisa = async (api, C) => `ş${await kayitlar(api, C)}${(await api.get(`${W}/ledger/integrity`)).data.ok ? "" : "!K"}`;
const oku = async (api, C) => {
  const c = (await api.get(`${W}/accounts/${C}`)).data;
  const m = (await api.get(`${W}/ledger/integrity`)).data;
  const sp = await kayitlar(api, C);
  return `bakiye ${c.totals.balance} · şüpheli ${sp} · Mutabakat ${m.ok ? "yeşil" : `KIRMIZI ${JSON.stringify(m.checks.filter(x => x.ok === false).map(x => [x.code, x.sample || x.items || x.detail])).slice(0, 330)}`}`;
};
const BAS = [["2026-10-01", "borc", "2026-10-01", 500], ["2026-10-02", "fatura", "2026-10-02", 1000], ["2026-10-05", "iade", "2026-10-05", 400], ["2026-10-06", "supheli", "2026-10-06", 500]];
const K = ["2027-01-05", "kilit", "2026-12-31"];
const SEN = {
  A: ["DOĞAL: 31.12 kilitli → 14.01 tahsilat 800 (faturaya bağlı) → 15.01 Şüpheliden Çıkar", [...BAS, K, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-15", "coz", "2027-01-15"]]],
  B: ["DOĞAL: 31.12 kilitli → 14.01 tahsilat 800 → 15.01 Değersiz 300", [...BAS, K, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-15", "degersiz", "2027-01-15", 300]]],
  C: ["DOĞAL: 14.01 tahsilat 800 → 20.01 kilit 31.12 (sonradan)", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"]]],
  D: ["DOĞAL: 14.01 tahsilat 800 → 15.01 Şüpheliden Çıkar → 20.01 kilit", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-15", "coz", "2027-01-15"], ["2027-01-20", "kilit", "2026-12-31"]]],
  E: ["DOĞAL: 14.01 tahsilat 800 → 15.01 Değersiz 300 → 20.01 kilit", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-15", "degersiz", "2027-01-15", 300], ["2027-01-20", "kilit", "2026-12-31"]]],
  F: ["GERİYE TARİHLİ (O5): kilitli → 15.01 Şüpheliden Çıkar → 20.01'de 14.01 tarihli tahsilat 800", [...BAS, K, ["2027-01-15", "coz", "2027-01-15"], ["2027-01-20", "bagli", "2027-01-14", 800]]],
  G: ["İki parça: kilitli → 14.01 faturaya bağlı 600 → 14.01 bağsız 200 → 15.01 Şüpheliden Çıkar", [...BAS, K, ["2027-01-14", "bagli", "2027-01-14", 600], ["2027-01-14", "bagsiz", "2027-01-14", 200], ["2027-01-15", "coz", "2027-01-15"]]],
  J: ["2.5.4'te DOĞAL: 14.01 tahsilat 800 → 20.01 kilit → 21.01 Şüpheliden Çıkar", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-21", "coz", "2027-01-21"]]],
  K: ["2.5.4'te DOĞAL: 14.01 tahsilat 800 → 20.01 kilit → 21.01 Değersiz 500", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-21", "degersiz", "2027-01-21", 500]]],
  L: ["2.5.4'te DOĞAL: 14.01 tahsilat 800 → 20.01 kilit → 21.01 bağsız 250 → 22.01 Şüpheliden Çıkar", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-21", "bagsiz", "2027-01-21", 250], ["2027-01-22", "coz", "2027-01-22"]]],
  M: ["İADESİZ fatura: 14.01 tahsilat 600 (tam) → 20.01 kilit → 21.01 Şüpheliden Çıkar", [["2026-10-01", "borc", "2026-10-01", 500], ["2026-10-02", "fatura", "2026-10-02", 600], ["2026-10-06", "supheli", "2026-10-06", 500], ["2027-01-14", "bagli", "2027-01-14", 600], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-21", "coz", "2027-01-21"]]],
  N: ["GÖZ B1: 14.01 tahsilat 800 → 15.01 borç 1000 → 20.01 kilit → 22.01 bağsız 300 → 25.01'de 21.01 TARİHLİ Değersiz 200", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-15", "borc", "2027-01-15", 1000], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-22", "bagsiz", "2027-01-22", 300], ["2027-01-25", "degersiz", "2027-01-21", 200]]],
  O: ["aynısı, Değersiz BUGÜN tarihli (25.01)", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-15", "borc", "2027-01-15", 1000], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-22", "bagsiz", "2027-01-22", 300], ["2027-01-25", "degersiz", "2027-01-25", 200]]],
  P: ["aynısı, önce Değersiz (21.01), sonra bağsız 300 (22.01)", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-15", "borc", "2027-01-15", 1000], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-21", "degersiz", "2027-01-21", 200], ["2027-01-22", "bagsiz", "2027-01-22", 300]]],
  R: ["B1, araya borç girmeden", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-22", "bagsiz", "2027-01-22", 200], ["2027-01-25", "degersiz", "2027-01-21", 100]]],
  Y1: ["GÖZ Y1: 14.01 tahsilat 800 → 20.01 kilit 31.12 → 05.02 kilit 31.01 → 20.02 Şüpheliden Çıkar → 22.02'de 10.02 tarihli bağsız 200", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-02-05", "kilit", "2027-01-31"], ["2027-02-20", "coz", "2027-02-20"], ["2027-02-22", "bagsiz", "2027-02-10", 200]]],
  Y2: ["GÖZ Y2: 14.01 tahsilat 800 → 20.01 kilit 31.12 → 06.02 borç 1000 → 08.02 Değersiz 500 → 10.02 kilit 31.01 → 12.02 Değersiz silinir", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-02-06", "borc", "2027-02-06", 1000], ["2027-02-08", "degersiz", "2027-02-08", 500], ["2027-02-10", "kilit", "2027-01-31"], ["2027-02-12", "degersizSil"]]],
  Z1: ["ÇIKIŞ YOLU: 14.01 tahsilat 800 → 20.01 kilit 31.12 → 21.01 tahsilat 600'e indirilir → 200 faturasız girilir", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-21", "indir", 600], ["2027-01-21", "bagsiz", "2027-01-14", 200]]],
  Z2: ["ÇIKIŞ YOLU 2: aynı, 800'ün faturası boşaltılır", [...BAS, ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"], ["2027-01-21", "bosalt"]]],
  Z3: ["İADESİZ: fatura 600, 14.01'de 800 yazılmak istenir", [["2026-10-01", "borc", "2026-10-01", 500], ["2026-10-02", "fatura", "2026-10-02", 600], ["2026-10-06", "supheli", "2026-10-06", 500], ["2027-01-14", "bagli", "2027-01-14", 800], ["2027-01-20", "kilit", "2026-12-31"]]],
  H: ["Yalnız fatura kadar: kilitli → 14.01 faturaya bağlı 600 → 15.01 Şüpheliden Çıkar", [...BAS, K, ["2027-01-14", "bagli", "2027-01-14", 600], ["2027-01-15", "coz", "2027-01-15"]]],
};
for (const [harf, [ad, H]] of Object.entries(SEN)) {
  if (YALNIZ.length && !YALNIZ.includes(harf)) continue;
  const kok = mkdtempSync(path.join(tmpdir(), "o5-"));
  s.gun("2026-10-01");
  const e = await bootVersion("v2.5.4", { dataDir: `${kok}/d`, backupDir: `${kok}/b`, now: s.now, env });
  const api = await e.login();
  const x = await yaz(api, H);
  console.log(`\n${harf}) ${ad}\n  2.5.4        : ${await oku(api, x.C)}\n    adım adım  : ${x.ara.join("  ")}${x.red.length ? `\n    RED        : ${x.red.join(" | ")}` : ""}`);
  await e.close();
  cpSync(`${kok}/d`, `${kok}/d2`, { recursive: true });
  const y = await boot({ dataDir: `${kok}/d2`, backupDir: `${kok}/b2`, now: s.now, env });
  console.log(`  aynı dosya, YENİ: ${await oku(y.api, x.C)}`);
  await y.server.close();
  s.gun("2026-10-01");
  const z = await boot({ now: s.now, env });
  const w = await yaz(z.api, H);
  console.log(`  yeni kod yazdı  : ${await oku(z.api, w.C)}\n    adım adım  : ${w.ara.join("  ")}${w.red.length ? `\n    RED        : ${w.red.join(" | ")}` : ""}`);
  await z.server.close();
}
process.exit(0);
