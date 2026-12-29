const [agac, kartliMi, ...adetler] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-01-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company);
const orta = l => l.sort((a, b) => a - b)[l.length >> 1];
for (const kartli of [kartliMi === "1"]) for (const N of adetler.map(Number)) {
  s.gun("2026-01-02"); const C = await p.cari(`${kartli ? "Kartlı" : "Kartsız"} ${N}`); const ids = [];
  for (let i = 0; i < N; i += 1) {
    const g = new Date(Date.UTC(2026, 0, 2 + Math.floor(i * 270 / N))).toISOString().slice(0, 10); s.gun(g);
    ids.push((await p.fatura(C, g, 1, { rest: "open" }, { fiyat: 1000 })).id);
    if (i % 2) await p.kayit(C, "in", 1200, g, { similarOk: true });
  }
  s.gun("2026-10-10"); const bakiye = Number((await p.ok("c", p.api.get(p.w(`accounts/${C}`)))).totals.balance);
  if (kartli) { await p.borcKarti(C, "2026-10-10", bakiye, 5, "2026-12-01"); }
  const olc = async (ad, f, n) => { const l = []; for (let i = 0; i < n; i += 1) { const t = performance.now(); const r = await f(i); l.push(performance.now() - t); if (r.status >= 400) { console.log(ad, r.status, JSON.stringify(r.data).slice(0, 200)); break; } } return `${ad} ${Math.round(orta(l))}`; };
  const uc = [];
  uc.push(await olc("fatura kartı", i => side.api.get(p.w(`invoices/${ids[N - 1 - i * 3]}`)), 9));
  uc.push(await olc("cari kartı", () => side.api.get(p.w(`accounts/${C}`)), 5));
  uc.push(await olc("tahsilat yaz", i => side.api.post(p.w(`accounts/${C}/entries`), { kind: "in", amount: String(10 + i), date: "2026-10-10", method: "cash", similarOk: true }), 5));
  uc.push(await olc("fatura iptal", i => side.api.post(p.w(`invoices/${ids[N - 2 - i * 2]}/cancel`), { reason: "deneme" }), 3));
  console.log(`${agac.split("/").pop().padEnd(13)} ${kartli ? "kartlı " : "kartsız"} ${String(N).padStart(5)} fatura · orta süre ms: ${uc.join(" · ")}`);
}
side.server.close(); process.exit(0);
