// 9. iş: Mevcut Borç kartı silinip geri yüklenince ret. node is9.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company); const api = side.api;
const at = (await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`)).at;
const T = u => at(u, company);
const kart = async (C, d, toplam, count, first) => p.kart(C, d, toplam, count, first, true);
const D = {
  "300 önce, sil, SONRA 300, geri": { once: [["in", 300]], sonra: [["in", 300]] },
  "300 önce, sil, SONRA 700 (fazla), geri": { once: [["in", 300]], sonra: [["in", 700]] },
  "300 önce, sil, SONRA Alacak Yaz 200, geri": { once: [["in", 300]], sonra: [["credit", 200]] },
  "karttan 200, sil, SONRA 300, geri": { karttan: 200, sonra: [["in", 300]] },
  "300 önce, sil, SONRA 300 + yeni borç 400, geri": { once: [["in", 300]], sonra: [["in", 300], ["debt", 400]] },
  "şüpheli 300, sil, geri": { supheli: 300 },
  "300 önce, sil, SONRA geri ödeme 100, geri": { once: [["in", 300]], sonra: [["out", 100]] },
};
const oku = async (C, id) => {
  const k = await api.get(p.w(`plans/${id}`)); const c = await p.ok("cari", api.get(p.w(`accounts/${C}`)));
  const t = k.data?.totals; const ham = side.db ? "" : "";
  return `bakiye ${c.totals.balance} gecikmiş ${c.totals.overdueDebt} | ` + (t ? `kart ${t.total}/${t.paid}/${t.remaining} [${k.data.items.map(i => `${i.dueDate.slice(5)}:${i.amount}→${i.remaining}`).join(" ")}] ${k.data.status}` : `kart yok (${k.status})`) + (c.plans.length > 1 ? ` | kartlar ${c.plans.map(x => `${x.totals.total}/${x.totals.remaining}`).join(" ")}` : "");
};
const O = Object.entries(D).flatMap(([ad, o]) => [{ ad, ...o }, { ad: ad + ' · İKİZ (kart hiç silinmedi)', ikiz: true, ...o }]);
s.gun("2026-11-01"); for (const o of O) { o.C = await p.cari(`Cari ${o.ad}`); if (o.ikiBorc) { await p.kayit(o.C, "debt", 600, "2026-11-01"); await p.kayit(o.C, "debt", 300, "2026-11-01"); } else o.borc = await p.kayit(o.C, "debt", 900, "2026-11-01"); }
s.gun("2026-11-02"); for (const o of O) o.id = await kart(o.C, "2026-11-02", 900, 3, "2026-12-01");
s.gun("2026-11-05"); for (const o of O) { if (o.supheli) await p.supheli(o.C, o.supheli, '2026-11-05'); if (o.karttan) await p.karttan(o.C, o.karttan, "2026-11-05", o.id); for (const [k, t] of o.once || []) o.od = await p.kayit(o.C, k, t, "2026-11-05"); if (o.ikinciKart) { await p.kayit(o.C, "debt", o.ikinciKart, "2026-11-05", { dueDate: "2027-06-01" }); o.k2 = await kart(o.C, "2026-11-05", o.ikinciKart, 2, "2026-12-20"); } o.a = await oku(o.C, o.id); }
s.gun("2026-11-06");
for (const o of O) {
  const sil = o.ikiz ? { status: 'yok' } : await api.del(p.w(`plans/${o.id}`));
  for (const [k, t] of o.sonra || []) await p.kayit(o.C, k, t, "2026-11-06");
  let not = ""; const eid = x => x?.id || x?.entryId || x?.entry?.id;
  if (o.odemeSil) { const c = await p.ok("c", api.get(p.w(`accounts/${o.C}`))); const e = c.ledger.find(x => x.credit > 0); const r = await api.del(p.w(`accounts/${o.C}/entries/${e.entryId || e.id}`)); not += ` · ödeme silme ${r.status} ${r.error || ""}`; if (r.status !== 200) console.log(JSON.stringify(e)); }
  if (o.duzelt) { const c = await p.ok("c", api.get(p.w(`accounts/${o.C}`))); const e = c.ledger.find(x => x.debit > 0); const r = await api.put(p.w(`accounts/${o.C}/entries/${e.entryId || e.id}`), { kind: "debt", amount: String(o.duzelt), date: e.date, note: e.note, similarOk: true, force: true, cashForce: true }); not += ` · borç düzelt ${r.status} ${r.error || ""}`; }
  if (o.borcSil) { const r = await api.del(p.w(`accounts/${o.C}/entries/${o.borc.id || o.borc.entryId || o.borc.entry?.id}`)); not = ` · borç silme ${r.status} ${r.error || ""}`; }
  if (o.yeniKart) o.yk = await kart(o.C, "2026-11-06", o.yeniKart, 1, "2027-01-15");
  const ara = o.sonra || o.yeniKart || o.borcSil ? ` · arada ${await oku(o.C, o.id)}` : "";
  const g = o.ikiz ? { status: 'yok' } : await api.post(T("/api/admin/trash/restore"), { id: `plan:${o.id}` });
  console.log(`# ${o.ad}\n   önce : ${o.a}\n   sil ${sil.status}${not}${ara} · geri yükle ${g.status} ${g.error ? g.error.slice(60, 190) : g.data?.message || ""}\n   sonra: ${await oku(o.C, o.id)}`);
}
const m = await api.get(p.w("ledger/integrity")); console.log("Mutabakat", m.data.ok, JSON.stringify(m.data.checks.filter(x => x.ok === false)).slice(0, 600));
side.server.close?.(); process.exit(0);
