process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const agac = process.argv[2];
const P = await import(`${agac}/test/banka-220-pos-ortak.mjs`); const { bootBank, acceptanceBase, ziraatPos, openPos, posInvoice, must, balanceOf, settle, salesOf, trialBalances, BANK } = P;
for (const tax of ["bsmv_incl", "bsmv_excl"]) for (const ikiz of [true, false]) {
  const ctx = await bootBank(); const api = ctx.api; const b = await acceptanceBase(ctx); const store = ctx.server.app.store;
  const pos = await openPos(api, { ...ziraatPos(b.acc.ziraat.id), tax });
  const once = await balanceOf(api, b.acc.ziraat.id);
  const r = await must("tahsilat", api.post(`/api/workspace/accounts/${b.abc.id}/entries`, { kind: "in", amount: "10.000", date: "2026-10-08", method: "card", posId: pos.id, installments: 1, authCode: "A1", force: true }));
  ctx.server.clock.set?.(new Date("2026-10-14T10:00:00+03:00")); await settle(api);
  const oku = async () => { const fr = await must("masraf", api.get(`/api/workspace/report-center/banka-masraf?preset=all`)).catch(e => ({ e: e.message.slice(0, 200) })); return { banka: (await balanceOf(api, b.acc.ziraat.id)) - once, satis: (await salesOf(api)).map(s => [s.status, s.items.map(i => i.status)]), fis: store.all("SELECT no, type, status, date FROM fin_events WHERE type IN ('pos_settlement','reversal')").map(x => `${x.no} ${x.type} ${x.status} ${x.date}`), mizan: Object.fromEntries(Object.entries(await trialBalances(api)).filter(([k]) => /^(102|108|120|653|770|780|360)/.test(k))), rapor: (fr.rows || []).map(x => x.join(" · ")), hata: fr.e }; };
  console.log(`== ${tax} ${ikiz ? "İKİZ (hiç silinmedi)" : "sil + geri yükle"}`); if (ikiz) console.log(JSON.stringify(await oku()));
  else {
    console.log("bankaya geçti", JSON.stringify((await oku()).rapor)); const s = await api.del(`/api/workspace/accounts/${b.abc.id}/entries/${r.entryId}`); console.log("sil", s.status, JSON.stringify(s.data).slice(0, 200)); console.log(JSON.stringify(await oku()));
    const t = await must("çöp", api.get("/api/admin/trash")); const it = (t.items || t.rows || t).find(e => e.kind === "account-entry" && !e.restoredAt);
    const g = await api.post("/api/admin/trash/restore", { id: it?.id }); console.log("geri yükle", g.status, JSON.stringify(g.data).slice(0, 200)); await settle(api); console.log(JSON.stringify(await oku()));
  }
  await ctx.server.close();
}
process.exit(0);
