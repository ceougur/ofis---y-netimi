// Karşılaştırma: kilit yok, mahsup yok. Müşteriye 400 fazladan ÖDEME + 600'lük vadeli satış. Kart / Vade Takip / Yaşlandırma ne diyor? node avans-uc-ekran.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
for (const [ad, tur] of [["− Ödeme 400", "out"], ["Borç Yaz 400 (vadesiz)", "debt"]]) {
  const s = saat("2027-01-10"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
  const C = await p.cari("Bir"); await p.fatura(C, "2027-01-10", 1, { rest: "open" }, { fiyat: 600, vade: "2027-02-20" }); await p.kayit(C, tur, 400, "2027-01-10");
  for (const g of ["2027-01-10", "2027-01-12"]) { s.gun(g); const w = await p.api.get(p.w("overview/vade-takip?from=2026-01-01&to=2028-12-31")); const x = await p.rapor("alacak-yaslandirma", `account=${C}`); const o = await p.oku(C);
    console.log(ad, g, "bakiye", o.bakiye, "gecikmiş", o.gecikmis, "· Vade Takip", (w.data.rows || []).map(q => `${q.direction} ${q.dueDate || q.date} ${q.amount} ${q.state}`).join(" | ") || "yok"); if (g.endsWith("12")) console.log("   ", JSON.stringify(x.headers || x.columns?.map(c => c.label || c)), JSON.stringify(x.rows)); }
  await side.server.close(); }
process.exit(0);
