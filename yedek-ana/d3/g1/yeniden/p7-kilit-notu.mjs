// dk-g1 — madde 7 sondası: kilit3-zincir G3 'Selim' (SKF 900; Mevcut Borç kartı KSK 600; 10.12 bağsız 300; kilit 31.12; SKF2 05.01 300; 10.01 tahsilat 300 SKF'ye bağlı → kesilen 300).
// Sonra (a) KSK'ya 600 kart tahsilatı (SKF'nin kartta kalan 600'ü kapanır), (b) bir de kısmi 200. Her adımda cari kartı satırının lockCut / lockCutRest'i ve fatura penceresi.
// Kullanım: node <betik> <ağaç> <tam|kismi>
const [tree, mod = "tam"] = process.argv.slice(2);
await import(`${tree}/test/fixtures/surec-saati-sabah.mjs`);
const P = await import(`${tree}/test/banka-220-pos-ortak.mjs`);
const { boot, must } = await import(`${tree}/test/banka-210-ortak.mjs`);
const { buildChain, TODAY } = await import(`${tree}/test/fixtures/kilit3-zincir.mjs`);
const k = P.kurus;
const ctx = await boot({ now: `${TODAY}T09:00:00` });
const api = ctx.api;
const out = { tree: tree.split("/").pop(), mod, tz: process.env.TZ || "", today: TODAY };
try {
  const ids = await buildChain({ api, must });
  const oku = async () => {
    const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${ids.SK}`));
    const entry = card.entries.find(e => e.id === ids.skb);
    const doc = await P.must("SKF", api.get(`/api/workspace/invoices/${ids.SKF}`));
    const plan = await P.must("KSK", api.get(`/api/workspace/plans/${ids.KSK}`));
    return {
      cari: { lockCut: k(entry.lockCut || 0), lockCutRest: "lockCutRest" in entry ? entry.lockCutRest : "alan yok", bakiye: k(card.totals.balance), gecikmis: k(card.totals.overdueDebt) },
      fatura: { lockCuts: (doc.lockCuts || []).map(c => `${c.date}:${k(c.amount)}`), lockCutRest: "lockCutRest" in doc ? doc.lockCutRest : "alan yok", acik: k(doc.open), ownOpen: k(doc.ownOpen ?? NaN), kapatanlar: (doc.closers || []).map(c => `${c.date}:${c.label}:${k(c.amount)}`) },
      kart: { tahsil: k(plan.totals.paid), kalan: k(plan.totals.remaining) },
    };
  };
  out.once = await oku();
  const tutar = mod === "tam" ? "600" : "200";
  const r = await api.post(`/api/workspace/plans/${ids.KSK}/entries`, { kind: "in", amount: tutar, method: "cash", date: TODAY, cashForce: true, similarOk: true });
  out.tahsilat = `${r.status} ${r.data?.code || ""} ${String(r.data?.error || "").slice(0, 160)}`;
  out.sonra = await oku();
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 600);
} finally {
  await ctx.server.close();
}
console.log(JSON.stringify(out, null, 1));
