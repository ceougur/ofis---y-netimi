// S7-B1 — (B) sınıfının "ters sıra" kartı BUGÜNKÜ kodla doğar mı? Sıfırdan, programın kendi API'sinden (s127 fikstür üreticisinin adımlarıyla aynı, ama verilen ağacın koduyla):
//   Gün A 10.11.2025: Excel kartı "Ters Kart" (Toplam 3000, Ödenen 600, Kayıt 10.11.2025) yüklenir.
//   Gün M 20.01.2026: (kip "once-duzelt") Kayıt Tarihi 15.01.2026'ya düzeltilir, sonra Gün B'de kilit 31.12.2025;
//                     (kip "once-kilit") Gün M'de önce kilit 31.12.2025, sonra Kayıt Tarihi düzeltmesi denenir (yanıt kodu + gövde).
//   Gün B 10.11.2026: Mutabakat Testi + kilit gününde dört bakiye (Ana Defter / cari ekstresi / Cari Mizanı / Hesap 120).
// Kullanım: node ters.mjs --kod <ağaç> --kip once-duzelt|once-kilit --disari <json>
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { writeFileSync } from "node:fs";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const arg = name => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : "";
};
const ROOT = arg("--kod");
const KIP = arg("--kip") || "once-duzelt";
const OUT = arg("--disari");
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const root = mkdtempSync(path.join(tmpdir(), "s7b1-ters-"));
const dataDir = path.join(root, "data");
const backupDir = path.join(root, "backups");
const out = { kod: ROOT, kip: KIP, tz: process.env.TZ || "", adimlar: [] };
const step = (ad, value) => {
  out.adimlar.push({ ad, ...value });
  console.log(JSON.stringify({ ad, ...value }).slice(0, 900));
};
const unwrap = res => ({ status: res.status, data: res.data && typeof res.data === "object" && "ok" in res.data ? (res.data.ok ? res.data.data : res.data) : res.data });
const boot = async time => {
  const server = await startTestServer({ dataDir, backupDir, moneyStrict: false, gateVerify: false, legacyCasePayments: false, legacyTableTransfer: false, now: { time, fixed: true } });
  const client = await loginAdmin(server);
  const api = { get: async url => unwrap(await client.get(url)), post: async (url, body) => unwrap(await client.post(url, body)), put: async (url, body) => unwrap(await client.put(url, body)) };
  return { server, api, raw: client };
};
const LOCK = "2025-12-31";
const moveDate = async api => {
  const list = (await api.get("/api/workspace/plans?status=all")).data?.plans || [];
  const plan = list.find(row => row.name === "Ters Kart");
  const res = await api.put(`/api/workspace/plans/${plan.id}`, { name: plan.name, phone: plan.phone || "", note: plan.note || "", total: String(plan.total ?? "3000"), refNo: plan.refNo || "", registeredOn: "2026-01-15", accountId: plan.accountId || "", groupId: plan.groupId || "", subgroupId: plan.subgroupId || "", caseKey: plan.caseKey || "", caseSource: plan.caseSource || "", caseTitle: plan.caseTitle || "" });
  return { status: res.status, hata: res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 400) };
};
let s = await boot("2025-11-10T12:00:00+03:00");
try {
  await s.api.post("/api/workspace/bank/setup/dismiss", {});
  const res = await s.api.post("/api/workspace/plans/import", {
    matrix: [["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"], ["Ters Kart", "3000", "6", "15.02.2026", "600", "10.11.2025"]],
    headerAt: 0, roles: { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" }, fileName: "ters.xlsx", linkRecords: false,
  });
  step("Gün A Excel yükleme", { status: res.status, created: res.data?.created, hata: res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 300) });
} finally {
  await s.server.close();
}
s = await boot("2026-01-20T12:00:00+03:00");
try {
  if (KIP === "once-kilit") step("Gün M kilit", { status: (await s.api.put("/api/admin/period-lock", { lockedUntil: LOCK })).status });
  step("Gün M Kayıt Tarihi 15.01.2026", await moveDate(s.api));
  const plan = ((await s.api.get("/api/workspace/plans?status=all")).data?.plans || []).find(row => row.name === "Ters Kart");
  step("kart", { registeredOn: plan?.registeredOn, createdAt: plan?.createdAt, paid: plan?.paid ?? plan?.paidTotal });
} finally {
  await s.server.close();
}
s = await boot("2026-11-10T12:00:00+03:00");
try {
  if (KIP !== "once-kilit") step("Gün B kilit", { status: (await s.api.put("/api/admin/period-lock", { lockedUntil: LOCK })).status });
  const { incele } = await import(pathToFileURL("/root/destek-ortam/s7b1/betik/incele.mjs").href);
  const r = await incele({ app: s.server.app, api: s.raw, lockDay: LOCK, etiket: `ters-${KIP}`, tarama: true });
  out.incele = r;
  step("Gün B Mutabakat + kilit günü", { mutabakat: r.mutabakat, farkli: JSON.stringify(r).match(/Ters Kart[^}]{0,400}/)?.[0] || "" });
} finally {
  await s.server.close();
}
if (OUT) writeFileSync(OUT, JSON.stringify(out, null, 2));
