// Ortak: bir veri dosyası, degersiz-kdv-255-ortak yardımcılarıyla. node <betik> <ağaç>
export const agac = process.argv[2];
const { dosyaAc } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`);
const { degersiz } = await import(`${agac}/test/fixtures/degersiz-kdv-255-ortak.mjs`);
const { removeTestDir } = await import(`${agac}/test/helpers.mjs`);
export const ac = async gun => { const D = degersiz(await dosyaAc(gun)); D.tik(); return D; };
export const kapat = async D => { await D.close(); removeTestDir(D.yer.root); process.exit(0); };
export const satirOf = async (D, f, i = 0) => (await D.oku(`invoices/${f}`)).lines[i].id;
/** Satıştan iade; tutar KDV dahil. */
export const iade = async (D, C, f, tutar, gun, { oran = 20, i = 0, birim = 100 } = {}) => D.dene("invoices", { kind: "sale_return", accountId: C, originalId: f, issueDate: gun, lines: [{ originLineId: await satirOf(D, f, i), name: "Hizmet", qty: tutar / (birim * (1 + oran / 100)), unitPrice: birim, discountRate: 0, vatRate: oran }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
export const bakiye = async (D, C) => (await D.oku(`accounts/${C}`)).totals.balance;
