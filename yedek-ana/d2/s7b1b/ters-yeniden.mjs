// S7B1-B YENİDEN ÜRETİM (ana oturum, 10.12.2026; ders 6 — soru sorulmadan önce fark ana oturumca yeniden üretilir).
// S7-B1 ajanının betiğinden BAĞIMSIZ: yalnız programın kullanıcıya açık API'si okunur (iç sınıf / SQL yok).
//   Gün A 10.11.2025: Excel / Sheets'ten iki taksit kartı yüklenir — "Ters Kart" (Toplam 3.000, 6 taksit, İlk Vade 15.02.2026, Ödenen 600, Kayıt Tarihi 10.11.2025)
//                     ve DENETİM kartı "Düz Kart" (aynı tutarlar, Kayıt Tarihi 15.10.2025 — yüklemeden ÖNCE: S-SUR7-1 = A'nın örneğindeki düz sıra).
//   Gün M 20.01.2026: "Ters Kart"ın Kayıt Tarihi 15.01.2026'ya düzeltilir (yüklemeden SONRAYA — ters sıra).
//   Gün B 10.11.2026: kilitten ÖNCE 31.12.2025 tarihli Cari Mizanı / Hesap Mizanı 120 / Cari Ekstre + Mutabakat; sonra kilit 31.12.2025 → Mutabakat;
//                     sonra Kilidi Aç → Yeniden Kilitle → Mutabakat; bugünkü (10.11.2026) bakiye.
// Kullanım: TZ=<tz> node ters-yeniden.mjs --kod <ağaç> --disari <json>
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const arg = name => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : "";
};
const ROOT = arg("--kod");
const OUT = arg("--disari");
if (!ROOT || !OUT) throw new Error("--kod ve --disari gerekli");
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "s7b1b-"));
const dataDir = path.join(root, "data");
const backupDir = path.join(root, "backups");
const out = { kod: ROOT, tz: process.env.TZ || "", adimlar: [] };
const step = (ad, value) => {
  out.adimlar.push({ ad, ...value });
  console.log(JSON.stringify({ ad, ...value }).slice(0, 1200));
};
const unwrap = res => ({ status: res.status, data: res.data && typeof res.data === "object" && "ok" in res.data ? (res.data.ok ? res.data.data : res.data) : res.data });
const boot = async time => {
  const server = await startTestServer({ dataDir, backupDir, now: { time, fixed: true } });
  const client = await loginAdmin(server);
  const api = {
    get: async url => unwrap(await client.get(url)),
    post: async (url, body) => unwrap(await client.post(url, body)),
    put: async (url, body) => unwrap(await client.put(url, body)),
  };
  return { server, api };
};
const LOCK = "2025-12-31";
const KARTLAR = ["Ters Kart", "Düz Kart"];
const plans = async api => ((await api.get("/api/workspace/plans?status=all")).data?.plans || []).filter(row => KARTLAR.includes(row.name));
const mutabakat = async api => {
  const res = await api.get("/api/workspace/ledger/integrity");
  const failures = (res.data?.failures || []).map(item => ({ code: item.code, name: item.name, count: item.count, severity: item.severity, notice: String(item.notice || "").slice(0, 300) }));
  return { status: res.status, ok: res.data?.ok, failures };
};
const raporlar = async (api, from, to) => {
  const q = `from=${from}&to=${to}`;
  const mizan = await api.get(`/api/workspace/report-center/mizan?${q}`);
  const hesap = await api.get(`/api/workspace/report-center/hesap-mizani?${q}`);
  const cols = mizan.data?.columns || mizan.data?.headers || null;
  const satir = name => (mizan.data?.rows || []).filter(row => Array.isArray(row) ? row.includes(name) : JSON.stringify(row).includes(name));
  const ekstre = {};
  for (const plan of await plans(api)) {
    if (!plan.accountId) continue;
    const e = await api.get(`/api/workspace/report-center/cari-ekstre?${q}&account=${plan.accountId}`);
    ekstre[plan.name] = { status: e.status, columns: e.data?.columns || e.data?.headers || null, rows: (e.data?.rows || []).slice(-12), total: e.data?.total || e.data?.totals || null };
  }
  return {
    aralik: q,
    cariMizani: { status: mizan.status, columns: cols, ters: satir("Ters Kart"), duz: satir("Düz Kart"), total: mizan.data?.total || mizan.data?.totals || null },
    hesapMizani120: { status: hesap.status, columns: hesap.data?.columns || hesap.data?.headers || null, satir: (hesap.data?.rows || []).filter(row => Array.isArray(row) ? String(row[0]).startsWith("120") : false) },
    cariEkstre: ekstre,
  };
};

let s = await boot("2025-11-10T12:00:00+03:00");
try {
  await s.api.post("/api/workspace/bank/setup/dismiss", {});
  const res = await s.api.post("/api/workspace/plans/import", {
    matrix: [
      ["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"],
      ["Ters Kart", "3000", "6", "15.02.2026", "600", "10.11.2025"],
      ["Düz Kart", "3000", "6", "15.02.2026", "600", "15.10.2025"],
    ],
    headerAt: 0,
    roles: { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" },
    fileName: "ters.xlsx",
    linkRecords: false,
  });
  step("Gün A 10.11.2025 Excel yükleme", { status: res.status, created: res.data?.created, hata: res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 400) });
  step("Gün A kartlar", { kartlar: (await plans(s.api)).map(p => ({ ad: p.name, kayit: p.registeredOn, toplam: p.total, odenen: p.paid ?? p.paidTotal, cari: p.accountId })) });
} finally {
  await s.server.close();
}

s = await boot("2026-01-20T12:00:00+03:00");
try {
  const plan = (await plans(s.api)).find(row => row.name === "Ters Kart");
  const res = await s.api.put(`/api/workspace/plans/${plan.id}`, {
    name: plan.name, phone: plan.phone || "", note: plan.note || "", total: String(plan.total ?? "3000"), refNo: plan.refNo || "",
    registeredOn: "2026-01-15", accountId: plan.accountId || "", groupId: plan.groupId || "", subgroupId: plan.subgroupId || "",
    caseKey: plan.caseKey || "", caseSource: plan.caseSource || "", caseTitle: plan.caseTitle || "",
  });
  step("Gün M 20.01.2026 Ters Kart Kayıt Tarihi → 15.01.2026", { status: res.status, hata: res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 400) });
  step("Gün M kartlar", { kartlar: (await plans(s.api)).map(p => ({ ad: p.name, kayit: p.registeredOn, toplam: p.total, odenen: p.paid ?? p.paidTotal })) });
} finally {
  await s.server.close();
}

s = await boot("2026-11-10T12:00:00+03:00");
try {
  step("Gün B kilitten ÖNCE — 31.12.2025 raporları", { raporlar: await raporlar(s.api, "2025-01-01", LOCK) });
  step("Gün B kilitten ÖNCE — Mutabakat", { mutabakat: await mutabakat(s.api) });
  step("Gün B kilit 31.12.2025", { status: (await s.api.put("/api/admin/period-lock", { lockedUntil: LOCK })).status });
  step("Gün B kilitten SONRA — Mutabakat", { mutabakat: await mutabakat(s.api) });
  step("Gün B kilitten SONRA — 31.12.2025 raporları", { raporlar: await raporlar(s.api, "2025-01-01", LOCK) });
  const ac = await s.api.put("/api/admin/period-lock", { lockedUntil: "" });
  step("Gün B Kilidi Aç", { status: ac.status, hata: ac.status === 200 ? "" : JSON.stringify(ac.data).slice(0, 300) });
  step("Gün B Yeniden Kilitle 31.12.2025", { status: (await s.api.put("/api/admin/period-lock", { lockedUntil: LOCK })).status });
  step("Gün B yeniden kilitten SONRA — Mutabakat", { mutabakat: await mutabakat(s.api) });
  step("Gün B bugünkü durum (10.11.2026)", { raporlar: await raporlar(s.api, "2026-01-01", "2026-11-10") });
} finally {
  await s.server.close();
}
writeFileSync(OUT, JSON.stringify(out, null, 2));
