// İş 7: 31.12 kilidinin sakladığı fiyat ↔ arşivin fiyatı. node is7.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { ofis } = await import(`${agac}/test/fixtures/alis-fiyati-257.mjs`); const { at } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`); const { liveOf } = await import(`${agac}/test/fixtures/devir-d4c1-ortak.mjs`); const { read } = await import(`${agac}/test/fixtures/d4c2-yenile-ortak.mjs`); const { archiveFileOf } = await import(`${agac}/server/lib/devir/archives.mjs`); const path = await import("node:path");
const S = {
  k: ["ARALIK'ta karta yanlış 1.000, Ocak'ta elle 100, sonra 31.12 kilidi", async (o, u) => { o.gun("2026-12-28"); await o.elle(u, 1000); o.gun("2027-01-05"); await o.elle(u, 100); await o.kilit("2026-12-31"); }],
  m: ["Ocak'ta zam elle 130, sonra 31.12 kilidi", async (o, u) => { o.gun("2027-01-05"); await o.elle(u, 130); await o.kilit("2026-12-31"); }],
  p: ["önce 31.12 kilidi (2 Ocak), sonra Ocak'ta elle 130", async (o, u) => { o.gun("2027-01-02"); await o.kilit("2026-12-31"); o.gun("2027-01-05"); await o.elle(u, 130); }],
  x: ["Ocak'ta Excel ile 130, sonra 31.12 kilidi", async (o, u) => { o.gun("2027-01-05"); await o.excel([["Halı", 130]]); await o.kilit("2026-12-31"); }],
  n: ["ARALIK yanlış 1.000, Ocak'ta elle 100, KİLİT YOK", async (o, u) => { o.gun("2026-12-28"); await o.elle(u, 1000); o.gun("2027-01-05"); await o.elle(u, 100); }],
};
for (const [k, [ad, adim]] of Object.entries(S)) {
  const o = await ofis({ sirket: true });
  try {
    const u = await o.urun("Halı", 100); await o.giris(u, 100, "2026-12-05", { qty: 20 }); await adim(o, u); o.gun("2027-01-08");
    const W = "/api/workspace/"; const oku = async (url, ars) => { const r = await o.api.get(`${at(W + url, o.co)}${ars ? "&hofArchive=2026" : ""}`); return r.status === 200 ? r.data : { hata: `${r.status} ${r.data?.error || ""}` }; };
    const deger = async ars => { const v = await oku("financial-statements/stock-valuation?date=2026-12-31", ars); const x = v.totals || v.data?.totals || v; return x.dssMinor !== undefined ? x.dssMinor / 100 : JSON.stringify(v).slice(0, 200); };
    const mizan = async (ars, kod) => { const t = (await oku("ledger", ars)).trial?.accounts || []; return (t.find(r => String(r.code) === kod)?.balance) ?? "-"; };
    const once = await deger(false); await o.devret();
    const canli = liveOf({ server: o.srv }, o.co); const arsiv = archiveFileOf(path.dirname(canli), "2026");
    const bil = await oku("financial-statements/balance-sheet?date=2026-12-31", true); const stokSatir = JSON.stringify(bil).match(/"(?:label|ad|name)":"[^"]*(?:Ticari Mal|Stok)[^"]*"[^{}]*/g);
    console.log(`${k}) ${ad}\n   devirden önce 31.12 stok değeri ${once} · yeni yıl açılışı ${read(canli, "SELECT ROUND(SUM(amount),2) t FROM stock_moves WHERE devir_run<>''")[0].t} · ARŞİV stok değeri (31.12) ${await deger(true)} · arşiv kartı ${read(arsiv, "SELECT unit_price p FROM stock_items")[0].p} donmuş ${read(arsiv, "SELECT unit_price p FROM ledger_valuation_cards ORDER BY run DESC LIMIT 1")[0]?.p} · arşiv mizan 153: ${await mizan(true, "153")} · yeni yıl mizan 153: ${await mizan(false, "153")}\n   arşiv bilanço: ${(stokSatir || []).join(" | ").slice(0, 400)}`);
    const gt = JSON.stringify(await oku("financial-statements/income-statement?from=2026-01-01&to=2026-12-31", true)); console.log("   arşiv gelir tablosu:", [...gt.matchAll(/"ad":"([^"]*(?:Maliyet|Kâr|Stok)[^"]*)","tutarMinor":(-?\d+)/g)].slice(0, 6).map(x => `${x[1]} ${x[2] / 100}`).join(" · ") || gt.slice(0, 300)); const sl = await oku("stock?limit=50", true); console.log("   arşiv Stok sayfası:", JSON.stringify(sl.totals || sl.summary || Object.keys(sl)).slice(0, 300)); const sd = await oku("report-center/stok-durumu", true); console.log("   arşiv Stok Durumu raporu:", JSON.stringify(sd.summary || sd).slice(0, 300));
    const ac0 = () => read(canli, "SELECT ROUND(SUM(amount),2) t FROM stock_moves WHERE devir_run<>''")[0].t; const y = await o.yenile(async () => {}); console.log("   düzeltmesiz Devri Yenile:", y.state, y.state === "done" ? "" : JSON.stringify(y.nedenler).slice(0, 400), "· açılış", ac0(), "· arşiv stok değeri", await deger(true), "· arşiv mizan 153", await mizan(true, "153"), "· kart", await o.kart(u));
    await o.iptal(await o.alis([[u, 777]], "2027-01-08")); console.log("   yeni yılda yanlış 777 alış iptal edilince kart:", await o.kart(u));
    const it = (await oku("ledger/integrity", true)); console.log("   arşivde Mutabakat:", it.ok, (it.checks || []).filter(c => c.ok === false).map(c => c.label || c.name || c.ad).join("; "));
  } catch (e) { console.log(k, "HATA", e.message.slice(0, 500)); } finally { await o.kapat().catch(() => {}); }
}
process.exit(0);
