import { oturum, api } from './ortak.mjs';
const { browser, page } = await oturum();
const temel = {"partyKind":"company","taxOffice":"Kadıköy","country":"Türkiye","eInvoice":false,"registeredOn":"2026-03-01","openingSide":"auto","fields":[]};
for (const [name, type, taxNo] of [['Beta Hizmet Ltd.','customer','2234567892'],['Gama Tedarik Ltd.','supplier','3234567893'],['Delta Yapı A.Ş.','customer','4234567894'],['Epsilon Gıda Ltd.','customer','5234567895']]) {
  const r = await api(page, 'POST', '/api/workspace/accounts', { ...temel, name, type, taxNo });
  console.log(name, r.status, r.text.slice(0, 150));
}
await browser.close();
