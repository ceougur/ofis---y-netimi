// Ş2: S-255-7 sınıfında kilit aç/kapa, sil/geri yükle, düzelt, fatura düzenle, Devri Yenile, ikinci devir — her adımda bakiye / şüpheli / normal ve Mutabakat.
const T = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a34a2d33cee999732/test/";
const { borcYaz, devret, fatura, faturaya, iade, kos, once, parcaliFatura, supheli } = await import(T + "fixtures/ikiz-255-ortak.mjs"); const { bitir, yenileBaslat } = await import(T + "fixtures/d4c2-yenile-ortak.mjs"); const { at } = await import(T + "fixtures/devir-d4b2-ortak.mjs"); const { kurus } = await import(T + "fixtures/para-254-ortak.mjs");
const TEMEL = [parcaliFatura("01.10", 1000), fatura("02.10", 500), iade("05.10", 0, 400), supheli("06.10", 1100)];
const H = { P24: [...TEMEL, once(faturaya("05.01", 0, 800))], N2: [...TEMEL, borcYaz("10.12", 500), once(faturaya("05.01", 0, 800))], N100: [...TEMEL, borcYaz("10.12", 100), once(faturaya("05.01", 0, 800))] };
for (const [ad, ayar] of [["kilitli", { kilit: true, devirli: false }], ["kilitsiz", { kilit: false, devirli: false }], ["devirli", { devirli: true }]]) {
  console.log("=== " + ad);
  try { await kos({ ...ayar, raporlu: false, mutabakat: false, okumalar: ["2027-01-20"], hucreler: Object.fromEntries(Object.entries(H).map(([k, adim]) => [k, { adim }])), sonra: async ({ p, O, side, company, s }) => {
    const oku = async ne => { const x = []; for (const [k, o] of Object.entries(O)) { const c = (await p.api.get(p.w(`accounts/${o.C}`))).data; const { records } = (await p.api.get(p.w(`accounts/${o.C}/doubtful`))).data; const sp = records.filter(r => r.status === "open").reduce((t, r) => t + r.remainingMinor, 0) / 100; x.push(`${k} ${c.totals.balance}/${sp}/${(kurus(c.totals.balance) - sp * 100) / 100}`); } const m = (await p.api.get(p.w("ledger/integrity"))).data; console.log(`  ${ne}: ${x.join(" · ")} · Mutabakat ${m.ok ? "yeşil" : "KIRMIZI " + JSON.stringify(m.checks.filter(c => c.ok === false).map(c => c.code))}`); };
    const r = async (ne, pr) => { const z = await pr; if (z.status !== 200) console.log("   ", ne, z.status, String(z.data?.error || z.error || "").slice(0, 260)); return z; }; const tah = async o => (await p.api.get(p.w(`accounts/${o.C}`))).data.ledger.find(l => /in|Tahsilat/.test(l.kind + l.label) && kurus(l.credit) === 80000);
    await oku("başta (bakiye/şüpheli/normal)");
    if (ad === "kilitli") { await p.kilit(""); await oku("kilit açıldı"); await p.kilit("2026-12-31"); await oku("yeniden kilitlendi"); }
    const satir = {}; for (const [k, o] of Object.entries(O)) satir[k] = await tah(o);
    for (const [k, o] of Object.entries(O)) if (satir[k]) await r("sil " + k, p.api.del(p.w(`accounts/${o.C}/entries/${satir[k].id}?cashForce=1`))); await oku("tahsilat silindi");
    for (const k of Object.keys(O)) { const l = (await p.api.get(at("/api/admin/trash", company))).data; const it = (l.items || l)[0]; if (it) await r("geri " + k, p.api.post(at("/api/admin/trash/restore", company), { id: it.id })); } await oku("geri yüklendi");
    for (const [k, o] of Object.entries(O)) { const l = await tah(o); if (l) await r("düzelt " + k, p.api.put(p.w(`accounts/${o.C}/entries/${l.id}`), { kind: "in", amount: "700", date: "2027-01-06", method: "cash", note: "700", invoiceId: l.invoiceId ?? satir[k]?.invoiceId, similarOk: true, cashForce: true })); } await oku("800 → 700 düzeltildi");
    s.gun("2027-02-05"); await p.kilit("2027-01-31"); await oku("31.01 kilitlendi");
    if (ad === "devirli") { for (const [k, o] of Object.entries(O)) if (!satir[k]) console.log("    satır bulunamadı", k); await p.kilit("2026-12-31").catch(e => console.log(String(e).slice(0, 200))); const job = await yenileBaslat(side.api, company); const son = await bitir(side.api, job); console.log("    Yenile", son.state, JSON.stringify(son.nedenler || "").slice(0, 300)); await oku("Devri Yenile"); }
    if (ad !== "kilitsiz") { if (ad === "kilitli") { s.gun("2027-02-10"); await devret(side.api, company); await oku("2026 devredildi"); } s.gun("2028-01-05"); await devret(side.api, company, "2027-12-31"); await oku("2027 devredildi"); }
  } }); } catch (e) { console.log("  HATA", String(e).slice(0, 700)); }
} process.exit(0);
