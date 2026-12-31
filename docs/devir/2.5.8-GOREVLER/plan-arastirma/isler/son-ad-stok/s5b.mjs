// aynı gün iki kartlı satış; biri silinip geri yüklenir; bir de Elle Onay (net 9.740)
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9"; const agac = process.argv[2];
const { bootBank, acceptanceBase, ziraatPos, openPos, must, balanceOf, settle, trialBalances } = await import(`${agac}/test/banka-220-pos-ortak.mjs`);
for (const ikiz of [true, false]) { const ctx = await bootBank(); const api = ctx.api; const b = await acceptanceBase(ctx); const pos = await openPos(api, ziraatPos(b.acc.ziraat.id)); const once = await balanceOf(api, b.acc.ziraat.id);
  const t = async (n, a) => must("t", api.post(`/api/workspace/accounts/${b.abc.id}/entries`, { kind: "in", amount: n, date: "2026-10-08", method: "card", posId: pos.id, installments: 1, authCode: a, force: true })); const r = await t("10.000", "A1"); await t("4.000", "A2");
  ctx.server.clock.set(new Date("2026-10-14T10:00:00+03:00")); await settle(api);
  if (!ikiz) { ctx.server.clock.set(new Date("2026-11-03T10:00:00+03:00")); await must("sil", api.del(`/api/workspace/accounts/${b.abc.id}/entries/${r.entryId}`)); const l = await must("çöp", api.get("/api/admin/trash")); await must("geri", api.post("/api/admin/trash/restore", { id: (l.items || l.rows || l).find(e => e.kind === "account-entry" && !e.restoredAt).id })); }
  else ctx.server.clock.set(new Date("2026-11-03T10:00:00+03:00")); await settle(api);
  const m = await trialBalances(api); const f = await must("rapor", api.get("/api/workspace/report-center/banka-masraf?preset=all")); const f2 = await must("rapor", api.get("/api/workspace/bank/reports/fees")).catch(() => null);
  console.log(ikiz ? "İKİZ" : "sil + geri yükle (Kasım'da)", "| banka artışı", (await balanceOf(api, b.acc.ziraat.id) - once) / 100, "| 653", m["653"], "| satırlar", f.rows.map(x => x.slice(5, 10).join(" / ")).join(" ;; "), "| TOPLAM", JSON.stringify(f.totals || f.footer || f.total || f.summary)); await ctx.server.close(); }
process.exit(0);
