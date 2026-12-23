import { readFileSync } from "node:fs";
import { K } from "/root/destek-ortam/s10/arac/kit.mjs";
const k = await new K(readFileSync("/root/destek-ortam/s10/deneme/sunucu-s14.url", "utf8").trim()).giris();
const c = await k.cari("Ev Sahibi", { type: "other", tel: "0500 111 22 33" });
await k.p(`/api/workspace/accounts/${c}/entries`, { kind: "out", amount: "9000", method: "cash", date: "2026-11-02", cashForce: true, note: "Kasım kirası", similarOk: true });
const kart = await k.g_(`/api/workspace/accounts/${c}`);
console.log("bakiye", kart.totals.balance, "gecikmiş", kart.totals.overdueDebt, "kalem", kart.totals.overdueDebtCount);
for (const kind of ["statement", "reminder", "custom"]) {
  const r = await k.i("POST", "/api/workspace/whatsapp/targets", { ids: [c], kind }, true);
  console.log("==", kind, r.s); const d = r.j.data || r.j; const x = (d.recipients || [])[0] || {};
  console.log(JSON.stringify({ overdue: x.overdue, balance: x.balance }), "\n", String(x.text || x.message || x.statement || Object.keys(x).join(",")).slice(0, 700));
}
