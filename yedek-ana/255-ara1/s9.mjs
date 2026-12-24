// S-255-33: kilitten ÖNCE yazılmış 800, kilitten SONRA değiştirilirse (küçültme, gün, ödeme yolu, bağın kaldırılması ve geri konması). node s9.mjs  (DEPO=<ağaç>)
const T = `${process.env.DEPO}/test/`;
const { boot, must } = await import(`${T}banka-210-ortak.mjs`);
const W = "/api/workspace";
let simdi = "2026-10-01";
const side = await boot({ now: () => new Date(`${simdi}T09:00:00Z`) });
const { api } = side;
const satir = (tutar, ek = {}) => [{ name: "Mal", qty: tutar / 10, unitPrice: 10, vatRate: 0, ...ek }];
// [ad, normal borç (31.12'den önce, şüpheliden sonra), değişiklikler: [ad, gövde farkı]]
const ISLER = [
  ["küçültme 700", 0, [["700", { amount: "700" }]]],
  ["küçültme 600", 0, [["600", { amount: "600" }]]],
  ["küçültme 700 → 600 → 800", 0, [["700", { amount: "700" }], ["600", { amount: "600" }], ["800", { amount: "800" }]]],
  ["gün 15.01", 0, [["gün", { date: "2027-01-15" }]]],
  ["gün 13.01", 0, [["gün", { date: "2027-01-13" }]]],
  ["havale yerine nakit kalır, açıklama", 0, [["not", { note: "x" }]]],
  ["bağ kalkar, geri konur", 0, [["bağsız", { invoiceId: "" }], ["bağlı", {}]]],
  ["normal borç 100, küçültme 700", 100, [["700", { amount: "700" }]]],
  ["normal borç 500, küçültme 700", 500, [["700", { amount: "700" }]]],
];
const C = {};
const oku = async ad => {
  const { totals } = await must("cari", api.get(`${W}/accounts/${C[ad].id}`));
  const { records } = await must("şüpheli", api.get(`${W}/accounts/${C[ad].id}/doubtful`));
  const { checks } = await must("Mutabakat", api.get(`${W}/ledger/integrity`));
  const benim = checks.filter(row => row.ok === false).flatMap(row => [row.code, JSON.stringify(row.items || row.detail || "").includes(ad) ? "BU CARİ" : ""]);
  return `bakiye ${totals.balance} şüpheli ${records.reduce((sum, row) => sum + (row.status === "open" ? row.remainingMinor / 100 : 0), 0)} ${benim.length ? "KIRMIZI " + JSON.stringify(checks.filter(row => row.ok === false).map(row => [row.code, row.detail || row.message || row.items])).slice(0, 260) : "yeşil"}`;
};
for (const [ad] of ISLER) {
  C[ad] = { id: (await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id };
  await must("borç", api.post(`${W}/accounts/${C[ad].id}/entries`, { kind: "debt", amount: "500", date: simdi, note: "eski borç" }));
}
simdi = "2026-10-05";
for (const cari of Object.values(C)) {
  cari.fatura = (await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: cari.id, issueDate: simdi, lines: satir(1000), payment: { rest: "open" } }))).id;
  const { lines } = await must("oku", api.get(`${W}/invoices/${cari.fatura}`));
  await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: cari.id, originalId: cari.fatura, issueDate: simdi, lines: satir(400, { originLineId: lines[0].id }), payment: { rest: "open" } }));
}
simdi = "2026-10-06";
for (const cari of Object.values(C)) await must("şüpheli", api.post(`${W}/accounts/${cari.id}/doubtful`, { amount: "500", date: simdi, reason: "lawsuit" }));
// NOT: 'normal borç' şüpheliden sonra yazılır; faturanın kalan 600'ü zaten normaldir (şüpheli 500 = eski borç).
simdi = "2026-12-10";
for (const [ad, borc] of ISLER) if (borc) await must("normal borç", api.post(`${W}/accounts/${C[ad].id}/entries`, { kind: "debt", amount: String(borc), date: simdi, note: "yeni borç" }));
simdi = "2027-01-14";
for (const cari of Object.values(C)) {
  await must("800", api.post(`${W}/accounts/${cari.id}/entries`, { kind: "in", amount: "800", method: "cash", date: simdi, note: "ilk", invoiceId: cari.fatura, similarOk: true }));
  cari.kayit = (await must("cari", api.get(`${W}/accounts/${cari.id}`))).entries.find(row => row.kind === "in").id;
}
const once = {};
for (const [ad] of ISLER) once[ad] = await oku(ad);
simdi = "2027-01-20";
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
for (const [ad, , adimlar] of ISLER) {
  console.log(`${ad}\n   önce          : ${once[ad]}\n   kilitlenince  : ${await oku(ad)}`);
  for (const [adim, fark] of adimlar) {
    const res = await api.put(`${W}/accounts/${C[ad].id}/entries/${C[ad].kayit}`, { kind: "in", amount: "800", method: "cash", date: "2027-01-14", note: "ilk", invoiceId: C[ad].fatura, similarOk: true, ...fark });
    console.log(`   ${adim.padEnd(14)}: ${res.status} ${res.status === 200 ? "" : String(res.error || res.data?.error).slice(0, 230) + " · "}${await oku(ad)}`);
  }
}
side.server.close();
process.exit(0);
