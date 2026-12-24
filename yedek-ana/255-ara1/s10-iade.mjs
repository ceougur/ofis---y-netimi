// S-255-35: bir kısmı değersiz yazılmış faturadan mal geri gelirse. DEPO=<ağaç> node s10-iade.mjs
const T = `${process.env.DEPO}/test/`;
const { dosyaAc, klasor } = await import(`${T}fixtures/fatura-255-ortak.mjs`);
const { degersiz } = await import(`${T}fixtures/degersiz-kdv-255-ortak.mjs`);
const kalem = (name, net, vatRate) => ({ name, qty: 1, unitPrice: net, discountRate: 0, vatRate });
const ISLER = [
  ["iki oranlı (%20 + %10), 5.000 değersiz, %20'lik mal geri", [kalem("A", 5000, 20), kalem("B", 5000, 10)], 5000, 0],
  ["iki oranlı, 5.000 değersiz, %10'luk mal geri", [kalem("A", 5000, 20), kalem("B", 5000, 10)], 5000, 1],
  ["tek oranlı (%20 + %20), 5.000 değersiz, malın biri geri", [kalem("A", 5000, 20), kalem("B", 5000, 20)], 5000, 0],
  ["iki oranlı, TAMAMI (11.500) değersiz, %20'lik mal geri", [kalem("A", 5000, 20), kalem("B", 5000, 10)], 11500, 0],
];
for (const surum of ["", "v2.5.4"]) {
  console.log(surum || "2.5.5");
  for (const [ad, lines, tutar, geri] of ISLER) {
    const D = degersiz(await dosyaAc("2026-08-01", { yer: klasor(), ...(surum ? { surum } : {}) }));
    D.gun("2026-08-03");
    const C = await D.cari("Müşteri");
    const f = await D.fatura(C, "2026-08-03", { lines });
    D.gun("2026-09-01");
    const toplam = (await D.oku(`accounts/${C}`)).totals.balance;
    const did = await D.supheliAl(C, toplam, "2026-09-01");
    D.gun("2026-10-05");
    const yaz = await D.dene(`accounts/${C}/doubtful/${did}/write-off`, { amount: String(tutar), date: "2026-10-05", vatShare: true });
    D.gun("2026-11-02");
    const satirlar = (await D.oku(`invoices/${f}`)).lines;
    const iade = await D.dene("invoices", { kind: "sale_return", accountId: C, issueDate: "2026-11-02", originalId: f, lines: [{ originLineId: satirlar[geri].id, qty: 1 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "" }, force: true, cashForce: true });
    const bak = await D.oku(`accounts/${C}`);
    const pay = surum ? 0 : D.paylar(did)[0] / 100;
    const kdv = lines.reduce((sum, l) => sum + l.unitPrice * l.vatRate / 100, 0);
    const geriKdv = iade.status < 300 ? lines[geri].unitPrice * lines[geri].vatRate / 100 : 0;
    console.log(`  ${ad}\n     değersiz ${yaz.status} pay ${pay} · iade ${iade.status}${iade.status >= 300 ? ` "${String(iade.error).slice(0, 330)}"` : ""} · bakiye ${bak.totals.balance} · faturada kalan KDV ${kdv - geriKdv}, alınan pay ${pay}`);
    await D.close();
  }
}
process.exit(0);
