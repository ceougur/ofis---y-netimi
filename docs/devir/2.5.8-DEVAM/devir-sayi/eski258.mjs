// v2.5.7 koduyla devredilmiş dosya → yeni kodla açılır → Devri Yenile → ikinci devir. node eski258.mjs <devreden> <açan> <secenek>
import { mkdtempSync } from "node:fs"; import path from "node:path";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [a1, a2, option = "borc-alacak"] = process.argv.slice(2); const kok = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "eski-")); let C, K, kartId, cekId, company, s, side; const j = JSON.stringify;
const oku = async (p, ad) => { const t = (await p.ok("c", p.api.get(p.w(`accounts/${C}`)))).totals; const d = (await p.ok("d", p.api.get(p.w(`accounts/${C}/doubtful`)))).records[0];
  let m = "yeşil"; try { await p.mutabakat("x"); } catch (e) { m = e.message.slice(0, 200); }
  const k = (await p.ok("c", p.api.get(p.w(`accounts/${K}`)))).totals;
  console.log(`${ad}: kart ${t.debit}/${t.credit}=${t.balance} · şüpheli tahsil ${d.collectedMinor / 100} değersiz ${d.writtenOffMinor / 100} kalan ${d.remainingMinor / 100} · K bakiye ${k.balance} gecikmiş ${k.overdueDebt} ${j(await p.taksitler(kartId).catch(() => "-")).slice(0, 260)} · Mutabakat ${m}`); };
for (const [i, agac] of [a1, a2].entries()) {
  const X = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
  const { yenileBaslat, bitir } = await import(`${agac}/test/fixtures/d4c2-yenile-ortak.mjs`);
  s = saat(i ? "2027-01-10" : "2026-11-01"); side = await boot({ log: createLogger("silent"), now: s.now, dataDir: path.join(kok, "data"), backupDir: path.join(kok, "yedek") });
  if (!i) { company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company); C = await p.cari("Bir"); K = await p.cari("Kartlı");
    await p.kayit(C, "debt", 3600, "2026-11-01"); s.gun("2026-11-02"); await p.kayit(C, "in", 50, "2026-11-02"); kartId = await p.kart(K, "2026-11-02", 600, 3, "2026-12-01");
    s.gun("2026-11-05"); const { items } = await p.ok("k", p.api.get(p.w(`plans/${kartId}`))); cekId = (await p.ok("cek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: K, planId: kartId, itemId: items[0].id, amount: "200", issueDate: "2026-11-05", dueDate: "2027-01-08", serialNo: "1", bank: "Ziraat" }))).id;
    s.gun("2026-11-10"); await p.supheli(C, 3000, "2026-11-10"); await p.degersiz(C, 500, "2026-11-10"); await oku(p, "devirden önce (2.5.7)");
    s.gun("2027-01-05"); await X.devret(side.api, company, "2026-12-31", option); await oku(p, "devirden sonra (2.5.7)"); s.gun("2027-01-10"); await p.ok("karşılıksız", p.api.post(p.w(`cheques/${cekId}/actions`), { action: "bounce", date: "2027-01-10", method: "cash", cashForce: true })); await oku(p, "çek karşılıksız (2.5.7)"); }
  else { const p = islemler(side.api, company); await oku(p, "yeni kodla açıldı"); s.gun("2027-01-28"); await p.kayit(C, "in", 700, "2027-01-28"); await oku(p, "700 tahsilat"); const is = await bitir(side.api, await yenileBaslat(side.api, company)); console.log("Devri Yenile", is.state, j(is.nedenler || "").slice(0, 300)); await oku(p, "Devri Yenile'den sonra");
    s.gun("2027-06-01"); await p.degersiz(C, 200, "2027-06-01"); await oku(p, "2027'de 200 Değersiz"); s.gun("2028-01-05"); await X.devret(side.api, company, "2027-12-31", option); await oku(p, "ikinci devir"); }
  await side.server.close();
}
process.exit(0);
