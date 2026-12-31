// node eski-devir.mjs yaz <ağaç> <veri>  |  node eski-devir.mjs oku <ağaç> <veri>
// 2.5.7'nin kendi koduyla kurulmuş ve devredilmiş dosya, düzeltilmiş kodla açılır (Devri Yenile yapılmadan).
import fs from "node:fs";
const [is, agac, veri] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
if (is === "yaz") {
  const O = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
  const { borcYaz, elle, fatura, g, kos, parcaliFatura, tahsilat } = O;
  const kart = (gun, toplam, tak) => elle(gun, async (p, o) => { const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }))).id; o.k.push(id); for (const [v, t] of tak) await p.ok("t", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(v), amount: String(t) })); });
  const AB = (son, yaz = borcYaz) => [yaz("01.11", 600, "01.05"), kart("02.11", 600, [["01.12", 300]]), yaz("03.11", 600, "01.06"), kart("04.11", 600, [["01.01", 300]]), ...son];
  const H = { "700 Aralık'ta": { adim: AB([tahsilat("10.11", 700)]) }, "1200 Aralık'ta": { adim: AB([tahsilat("10.11", 1200)]) }, "300 Aralık + 400 Ocak": { adim: AB([tahsilat("10.11", 300), tahsilat("10.01", 400)]) }, "fatura, 700": { adim: AB([tahsilat("10.11", 700)], parcaliFatura) }, "para yok": { adim: AB([]) } };
  fs.rmSync(veri, { recursive: true, force: true });
  await kos({ devirli: true, hucreler: H, raporlu: false, bootAyar: { dataDir: `${veri}/data`, backupDir: `${veri}/yedek` }, sonra: ({ O: o, company }) => fs.writeFileSync(`${veri}/cari.json`, JSON.stringify({ company, O: Object.fromEntries(Object.entries(o).map(([ad, x]) => [ad, { C: x.C, k: x.k }])) })) });
  console.log("yazıldı");
} else {
  const { company, O } = JSON.parse(fs.readFileSync(`${veri}/cari.json`));
  const s = saat("2027-05-12"); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
  const side = await boot({ log: createLogger("silent"), now: s.now, dataDir: `${veri}/data`, backupDir: `${veri}/yedek` });
  const p = islemler(side.api, company);
  for (const [ad, o] of Object.entries(O)) {
    const t = (await p.ok("c", p.api.get(p.w(`accounts/${o.C}`)))).totals; const kk = [];
    for (const id of o.k) { const x = (await p.ok("k", p.api.get(p.w(`plans/${id}`)))).totals; kk.push([x.total, x.paid, x.remaining].map(Number).join("/")); }
    console.log(ad.padEnd(24), "bakiye", Number(t.balance), "12.05 Gecikmiş", Number(t.overdueDebt), "| kartlar", kk.join(" | "));
  }
  const m = await p.ok("mutabakat", p.api.get(p.w("ledger/integrity"))); console.log("Mutabakat Testi", m.ok);
  await side.server.close();
}
process.exit(0);
