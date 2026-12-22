// ORTA-1'in BAĞIMSIZ yeniden üretimi (dk-d1b3): kalkan devir kalemi sonraki yenilemede geri gelince kullanıcının bağı kaleme dönüyor mu?
// Buradaki fark: devir YENİ sürümün KENDİ devri (2.5.3 devri ve Ocak iadesi YOK) — kullanıcı 1. yenilemede Aralık tahsilatını yanlış düzeltir (900 → 1.200), 2. yenilemede geri alır (1.200 → 900).
// Kullanım: KOK=<ağaç> node orta1.mjs   — devirli ve devirsiz (aynı işler, yenilemesiz) yan yana yazılır; beklenen: aynı.
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const Y = "/root/destek-ortam/254-hazirlik/dalga2/yenile/";
const { ac } = await import(Y + "ortak.mjs"), { duzeltmeOturumu } = await import(Y + "ortak-y.mjs");
const TUR = (process.env.TUR || "M,T,I,-").split(",");
async function kos(devirli) {
  const d = await ac("2026-01-02", {}); await d.sirket("Orta");
  const K = {}; const her = async (g, f) => { d.gun(g); for (const t of TUR) await f((K[t] ??= {}), t); };
  const kaydi = async (C, kind, amount) => (await d.cariOku(C)).entries.find(e => e.kind === kind && Math.round(e.amount) === amount && !e.invoiceId)?.id;
  await her("2026-12-01", async (k, t) => { k.C = await d.cari(`Cari ${t}`); k.f = await d.fatura(k.C, "2026-12-01", 3, 300, { vade: "2026-12-20" }); });
  await her("2026-12-10", async k => { await d.kayit(k.C, "in", 900, "2026-12-10"); k.pay = await kaydi(k.C, "in", 900); });
  await her("2026-12-11", async k => { k.f2 = await d.fatura(k.C, "2026-12-11", 1, 300, { vade: "2027-01-20" }); });
  d.gun("2027-01-05"); if (devirli) await d.devir();
  await her("2027-01-05", async k => { await d.kayit(k.C, "debt", 500, "2027-01-02", { dueDate: "2027-01-03" }); });   // f2'den ÖNCE vadeli elle borç
  const hedef = k => (devirli ? `devir-2026-kalem-inv:${k.f2.id}` : k.f2.id);
  await her("2027-01-06", async (k, t) => {
    if (t === "M") { const al = await d.fatura(k.C, "2027-01-06", 1, 300, { kind: "purchase" }); await d.ok("Mahsup Et", "post", `invoices/${al.id}/offsets`, { counterType: devirli ? "entry" : "invoice", counterId: hedef(k), amount: "300", date: "2027-01-06" }); }
    if (t === "T") await d.kayit(k.C, "in", 300, "2027-01-06", { invoiceId: hedef(k) });
    if (t === "I") await d.iade(devirli ? { ...k.f2, arsiv: `arsiv:2026:${k.f2.id}` } : k.f2, "2027-01-06", 1);
  });
  const oku = async ad => { for (const t of TUR) { const k = K[t], c = await d.cariOku(k.C), a = await d.acikFaturalar(k.C); (cik[ad] ??= {})[t] = `bakiye ${c.totals.balance} · gecikmiş ${c.totals.overdueDebt} · açık [${a.satir.map(x => `${x.taraf} ${x.gun ?? ""} ${x.kalan}`).sort().join(" ; ")}]`; } };
  const cik = {}; const duzelt = async tutar => {
    const g = { kind: "in", amount: String(tutar), method: "cash", date: "2026-12-10", note: "in 900", similarOk: true, cashForce: true };
    if (!devirli) { for (const t of TUR) await d.ok(`düzelt ${t}`, "put", `accounts/${K[t].C}/entries/${K[t].pay}`, g); return "devirsiz"; }
    const o = await duzeltmeOturumu(d); for (const t of TUR) await o.ok(`düzelt ${t}`, "put", `accounts/${K[t].C}/entries/${K[t].pay}`, g); const b = await o.bitir(); if (b.durum === "oturum") await o.vazgec(); return `${b.durum} ${b.kod} ${b.kod || b.durum === "oturum" ? b.metin.slice(0, 700) : ""}`;
  };
  await oku("0 bağlandı"); d.gun("2027-01-10"); cik["1 sonuç"] = await duzelt(1200); await oku("1 yanlış düzeltme"); d.gun("2027-01-11"); cik["2 sonuç"] = await duzelt(900); await oku("2 geri alındı"); d.gun("2027-01-25"); await oku("3 vade geçti (25.01)");
  cik.mutabakat = await d.mutabakat(); await d.kapat(); return cik;
}
const A = await kos(true), B = await kos(false); let fark = 0;
for (const ad of Object.keys(A)) {
  if (typeof A[ad] === "string") { console.log(`${ad}: devirli ${A[ad]} | devirsiz ${B[ad]}`); continue; }
  for (const t of TUR) { const e = A[ad][t] === B[ad][t]; if (!e) fark++; console.log(`${e ? "AYNI " : "FARK "} ${ad} [${t}]\n    devirli  ${A[ad][t]}${e ? "" : `\n    devirsiz ${B[ad][t]}`}`); }
}
console.log(`fark ${fark}`); process.exit(0);
