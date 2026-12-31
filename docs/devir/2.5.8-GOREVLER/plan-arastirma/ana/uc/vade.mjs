// Ana oturumun kendi denemesi: ay kilitli, aynı firmayla alım satım, Mahsup Et sonrası Vade Takip borcu gösteriyor mu? node vade.mjs <ağaç> [kilitsiz]
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2], KILIT = process.argv[3] !== "kilitsiz";
const { boot } = await import(`${R}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${R}/server/lib/logger.mjs`);
const s = saat("2026-06-10"); const side = await boot({ log: createLogger("silent"), now: s.now });
const co = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, co);
const T = await p.cari("Tedarikçi A", "both"), M = await p.cari("Müşteri B", "both");
const fat = async (C, gun, tur, tutar) => (await p.fatura(C, gun, 1, { rest: "open" }, { kind: tur, fiyat: tutar })).id;
const oku = async ad => {
  const vt = (await p.ok("vt", p.api.get(p.w("overview/vade-takip?from=2025-01-01&to=2028-12-31")))).rows;
  for (const [n, C] of [["Tedarikçi A", T], ["Müşteri B", M]]) {
    const t = (await p.ok("c", p.api.get(p.w(`accounts/${C}`)))).totals;
    const rows = vt.filter(r => JSON.stringify(r).includes(C) || (r.party || r.name) === n);
    console.log(ad.padEnd(26), n.padEnd(12), "bakiye", String(t.balance).padStart(6), "gecikmiş", String(t.overdueDebt).padStart(5), "| Vade Takip:", rows.length ? rows.map(r => `${r.dueDate || r.date} ${r.amount ?? r.remaining} ${r.direction || r.type || ""}`).join(" ; ") : "satır yok");
  }
};
// Tedarikçi A: Haziran'da ona 12.000 sattık, ondan 1.200 aldık; Temmuz'da ondan 12.000 aldık → biz 1.200 borçluyuz. Müşteri B aynası.
s.gun("2026-06-12"); const a1 = await fat(T, "2026-06-12", "sale", 12000), b1 = await fat(M, "2026-06-12", "purchase", 12000);
s.gun("2026-06-20"); await fat(T, "2026-06-20", "purchase", 1200); await fat(M, "2026-06-20", "sale", 1200);
s.gun("2026-07-03"); if (KILIT) await p.kilit("2026-06-30");
s.gun("2026-07-05"); const a2 = await fat(T, "2026-07-05", "purchase", 12000), b2 = await fat(M, "2026-07-05", "sale", 12000);
await oku("mahsuptan önce");
for (const [n, yeni, eski] of [["Tedarikçi A", a2, a1], ["Müşteri B", b2, b1]]) {
  const aday = await p.ok("aday", p.api.get(p.w(`invoices/${yeni}/offsets`)));
  console.log("  Mahsup Et adayı", n, JSON.stringify((aday.candidates || aday.options || []).map(x => ({ id: (x.id || x.counterId || "").slice(-4), open: x.open ?? x.remaining ?? x.amount, onerilen: x.suggested ?? x.max }))).slice(0, 220));
  const r = await p.api.post(p.w(`invoices/${yeni}/offsets`), { counterType: "invoice", counterId: eski, amount: "12000", date: "2026-07-05" });
  console.log("  Mahsup Et 12.000", n, r.status, r.data?.error || "");
}
await oku("mahsuptan sonra");
s.gun("2026-07-25"); await oku("25 Temmuz");
await p.mutabakat("son"); console.log("mutabakat geçti"); await side.server.close(); process.exit(0);
