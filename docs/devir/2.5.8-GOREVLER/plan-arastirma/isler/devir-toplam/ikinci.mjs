// ikinci devirde özet satırlar. node ikinci.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { devret, sorgu } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { liveOf } = await import(`${agac}/test/fixtures/devir-d4c1-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
const [C, B] = [await p.cari("Şüphelili"), await p.cari("Şüphelisiz")];
for (const x of [C, B]) { await p.kayit(x, "debt", 3600, "2026-11-01"); await p.kayit(x, "in", 50, "2026-11-01"); }
s.gun("2026-11-10"); await p.supheli(C, 3000, "2026-11-10"); await p.degersiz(C, 500, "2026-11-10"); await p.kayit(B, "credit", 500, "2026-11-10");
const yaz = async ad => { for (const [n, x] of [["C", C], ["B", B]]) { const t = (await p.ok("c", p.api.get(p.w(`accounts/${x}`)))).totals; console.log(ad, n, `${t.debit}/${t.credit}=${t.balance}`); if (process.env.AYRINTI) for (const r of sorgu(liveOf(side, company), "SELECT id, kind, amount, date, note FROM account_entries WHERE account_id = ? ORDER BY date, rowid", x)) console.log("   ", r.date, r.kind, r.amount, r.note, r.id.replace(x, "·").slice(0, 60)); } };
s.gun("2027-01-05"); await devret(side.api, company); await yaz("1. devir");
s.gun("2027-01-28"); for (const x of [C, B]) await p.kayit(x, "in", 700, "2027-01-28"); s.gun("2027-06-01"); await p.degersiz(C, 200, "2027-06-01"); await p.kayit(B, "credit", 200, "2027-06-01"); await yaz("2027 sonu");
s.gun("2028-01-05"); await devret(side.api, company, "2027-12-31"); await yaz("2. devir"); await side.server.close(); process.exit(0);
