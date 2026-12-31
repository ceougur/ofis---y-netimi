// Gelir Tablosu, Dönem Kilidi, yetki, taksitli fatura kartında silinen taksit
const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-05"); const side = await boot({ log: createLogger("silent"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company), api = side.api, w = p.w, N = x => Number(x) || 0;
const gt = async not => { for (const [ay, f, t] of [["Kasım", "2026-11-01", "2026-11-30"], ["Aralık", "2026-12-01", "2026-12-31"]]) { const d = await p.ok("gt", api.get(w(`financial-statements/income-statement?from=${f}&to=${t}`))); console.log(`   ${not} ${ay}: ${d.items.flatMap(i => i.hesaplar).filter(h => h.tutarMinor).map(h => `${h.hesap} ${h.altlar?.map(a => `${a.hesap}=${a.tutarMinor / 100}`).join("+") || h.tutarMinor / 100}`).join(" · ") || "—"}`); } };
const mb = await p.cari("MB"), yb = await p.cari("YB"), ft = await p.cari("FT"), yb2 = await p.cari("YB2"), mb2 = await p.cari("MB2");
await p.kayit(mb, "debt", 12000, "2026-11-05"); const k1 = await p.kart(mb, "2026-11-05", 12000, 6, "2026-12-20", true); const k2 = await p.kart(yb, "2026-11-05", 12000, 6, "2026-12-20", false); const k3 = await p.kart(yb2, "2026-11-05", 12000, 6, "2026-12-20", false); await p.kayit(mb2, "debt", 12000, "2026-11-05"); const k4 = await p.kart(mb2, "2026-11-05", 12000, 6, "2026-12-20", true);
const f = await p.fatura(ft, "2026-11-05", 40, { cash: [], rest: "installments", installments: { count: 6, firstDue: "2026-12-20", everyMonths: 1 } }); const kf = (await p.ok("f", api.get(w(`invoices/${f.id}`)))).planId;
s.gun("2026-12-08"); await p.ok("öde", api.post(w(`plans/${kf}/entries`), { kind: "in", amount: "2000", date: "2026-12-08", method: "cash" }));
s.gun("2026-12-10"); await gt("ham önce");
console.log("MB Düzenle", (await api.put(w(`plans/${k1}`), { total: "10800" })).status); await gt("MB Toplam 10.800 sonrası");
console.log("YB Düzenle", (await api.put(w(`plans/${k2}`), { total: "10800" })).status); await gt("YB Toplam 10.800 sonrası");
await p.kayit(mb, "credit", 1200, "2026-12-10", { reason: "discount" }); await gt("Alacak Yaz İndirim sonrası");
await p.kilit("2026-11-30"); for (const [ad, k] of [["YB", k3], ["MB", k4]]) { const r = await api.put(w(`plans/${k}`), { total: "10800" }); console.log(`kilit 30.11, ${ad} Toplam 10.800:`, r.status, r.data?.error || ""); }
const r = await api.post(w(`accounts/${yb2}/entries`), { kind: "credit", amount: "1200", date: "2026-12-10", note: "i", reason: "discount" }); console.log("kilit 30.11, YB2 Alacak Yaz (10.12):", r.status);
const oku = async not => { const k = await p.ok("k", api.get(w(`plans/${kf}`))), c = await p.ok("c", api.get(w(`accounts/${ft}`))); console.log(`   FT ${not}: tahsil ${k.totals.paid} KALAN ${k.totals.remaining} cari ${c.totals.balance} | ${k.items.map(i => `${i.amount}→${i.remaining}`).join(" ")}`); return k; };
let k = await oku("başta"); for (const sil of [1]) { for (const i of k.items.slice(-sil)) await p.ok("sil", api.del(w(`plans/${kf}/items/${i.id}`))); k = await oku(`${sil} taksit silindi`); }
await p.ok("öde", api.post(w(`plans/${kf}/entries`), { kind: "in", amount: "2000", date: "2026-12-10", method: "cash" })); await oku("+2.000 tahsilat");
for (const n of [1, 2]) { await p.ok("öde", api.post(w(`plans/${kf}/entries`), { kind: "in", amount: "2000", date: "2026-12-10", method: "cash" })); await oku(`+2.000 (${n + 1}.)`); }
side.server.close(); process.exit(0);
