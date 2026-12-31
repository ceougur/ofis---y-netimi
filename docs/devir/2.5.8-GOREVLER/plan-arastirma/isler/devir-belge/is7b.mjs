// İş 7: Devri Yenile'de Aralık düzeltmesi (kilit geri alınır, başka ürüne giriş, kilit) ve eski kodla devredilmiş dosyanın yeni kodla yenilenmesi. node is7b.mjs <devreden ağaç> <yenileyen ağaç>
const [a1, a2] = process.argv.slice(2);
const al = async agac => ({ ...(await import(`${agac}/test/fixtures/alis-fiyati-257.mjs`)), ...(await import(`${agac}/server/lib/devir/archives.mjs`)), ...(await import(`${agac}/test/fixtures/devir-d4c1-ortak.mjs`)), ...(await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`)), ...(await import(`${agac}/test/fixtures/d4c2-yenile-ortak.mjs`)) });
const A = await al(a1), B = await al(a2); const path = await import("node:path");
for (const [ad, hazir, bekle] of [["k: yanlış 1.000 → elle 100 → kilit (doğrusu 2.000)", async (o, u) => { o.gun("2026-12-28"); await o.elle(u, 1000); o.gun("2027-01-05"); await o.elle(u, 100); await o.kilit("2026-12-31"); }], ["m: Ocak'ta elle 130 → kilit (2.600)", async (o, u) => { o.gun("2027-01-05"); await o.elle(u, 130); await o.kilit("2026-12-31"); }]]) for (const duzelt of [false, true]) {
  let o = await A.ofis({ sirket: true }); const u = await o.urun("Halı", 100), v = await o.urun("Kilim", 50); await o.giris(u, 100, "2026-12-05", { qty: 20 }); await hazir(o, u); o.gun("2027-01-08"); await o.devret();
  if (a1 !== a2) { await o.kapat(); o = await B.ofis({ onceki: o, gun: "2027-01-09" }); }
  const canli = B.liveOf({ server: o.srv }, o.co); const goster = async e => { const r = await o.api.get(`${B.at("/api/workspace/stock?limit=50", o.co)}&hofArchive=2026`); console.log(`  ${e}: açılış ${JSON.stringify(B.read(canli, "SELECT i.name n, ROUND(m.amount,2) t FROM stock_moves m JOIN stock_items i ON i.id=m.item_id WHERE m.devir_run<>'' ORDER BY 1").map(x => `${x.n} ${x.t}`))} · arşiv Stok Değeri ${(r.data.totals || r.data.summary)?.value}`); };
  console.log(`${ad}${duzelt ? " · oturumda Aralık girişi" : " · düzeltmesiz"}`); await goster("devirden sonra");
  const y = await o.yenile(async x => { if (!duzelt) return; await x.kilit("2026-11-30"); await x.giris(v, 50, "2026-12-20", { qty: 2 }); await x.kilit("2026-12-31"); }); console.log("  Yenile", y.state, y.state === "done" ? "" : JSON.stringify(y.nedenler).slice(0, 500)); await goster("yenilemeden sonra"); await o.kapat();
}
process.exit(0);
