// mutant.mjs: farkın testini yanlış kodlarla koşar (kendi kopyası)
import { readFileSync, writeFileSync } from "node:fs"; import { spawnSync } from "node:child_process";
const M = "/root/destek-ortam/dk-rapor/mut"; const RC = "server/routes/report-center.mjs", OV = "server/routes/overview.mjs", AC = "server/routes/accounts.mjs";
const L = 'accounts().list(admin, { status: "all", type: TYPE_TEXT[query.type]'; const row = 'row.overdue ? money(row.overdue) : ""';
const list = [
  ["temiz", RC, "", ""],
  ["m1 rapor pasif cariyi atlar", RC, L, L.replace('"all"', '"active"')],
  ["m2 sütun yalnız taksit", RC, row, 'row.overdueInstallments ? money(row.overdueInstallments) : ""'],
  ["m3 sütun yalnız fatura/borç (taksiti düşer)", RC, row, 'row.overdue - row.overdueInstallments > 0 ? money(row.overdue - row.overdueInstallments) : ""'],
  ["m4 özet yalnız aktif cariler", RC, '["Gecikmiş Borç", money(data.totals.overdue)]]', '["Gecikmiş Borç", money(data.accounts.filter(r => r.status !== "passive").reduce((s, r) => s + r.overdue, 0))]]'],
  ["m5 rapor bakiyeyi gecikmiş sayar", RC, row, 'row.overdue ? money(row.balance) : ""'],
  ["m6 mizan süzgeci eski anlam", OV, 'limit: 1e9, withOverdue: true', 'limit: 1e9'],
  ["m7 mizan süzgeci pasif atlar", OV, '{ status: "all", balance: "overdue"', '{ status: "active", balance: "overdue"'],
  ["m8 mizan süzgeci = borçlular", OV, 'balance: "overdue", limit', 'balance: "debtor", limit'],
  ["m9 süzgeç = borçlu (liste)", AC, 'if (balance === "overdue" && !overdueCount) continue;', 'if (balance === "overdue" && side !== "debtor") continue;'],
  ["m10 bugün dolan da gecikmiş", AC, "tykTotals(tyk, day)", 'tykTotals(tyk, new Date(Date.parse(`${day}T00:00:00Z`) + 864e5).toISOString().slice(0, 10))'],
  ["m11 tür süzgeci yok sayılır", RC, 'type: TYPE_TEXT[query.type] ? query.type : "", balance: ["debtor", "creditor", "zero", "nonzero", "overdue"].includes(query.side) ? query.side : "all", sort: "no", withOverdue', 'type: "", balance: ["debtor", "creditor", "zero", "nonzero", "overdue"].includes(query.side) ? query.side : "all", sort: "no", withOverdue'],
  ["m12 Anlık Durum yalnız taksit", OV, 'accounts().list(admin, { status: "all", withOverdue: true })', 'accounts().list(admin, { status: "all" })'],
  ["m13 ekran seçeneği adı eski", "client/assets/hof-report-center.js", '["overdue", "Gecikmiş Borcu Olanlar"]', '["overdue", "Geciken Taksiti Olan"]'],
  ["m14 Anlık Durum adı eski", "client/assets/hof-overview.js", "gecikmiş borç</span>", "gecikmiş taksit</span>"],
];
for (const [ad, dosya, a, b] of list) { const f = `${M}/${dosya}`; const asil = readFileSync(f, "utf8"); if (a && asil.split(a).length < 2) { console.log(ad, "YAMA TUTMADI"); continue; } writeFileSync(f, a ? asil.replace(a, () => b) : asil);
  const r = spawnSync("node", ["--test", "--test-reporter=tap", "test/cari-listesi-gecikmis-254.test.mjs", ...(/m13|m14|temiz/.test(ad) ? ["test/yazim-duzeni.test.mjs"] : [])], { cwd: M, encoding: "utf8", env: { ...process.env, NODE_NO_WARNINGS: "1" } }); writeFileSync(f, asil);
  const n = k => /# KEY (\d+)/.exec("") || (new RegExp(`# ${k} (\\d+)`).exec(r.stdout) || [])[1]; console.log(ad, "| çıkış", r.status, "pass", n("pass"), "fail", n("fail"), r.status ? "YAKALANDI" : "YAŞADI"); }
