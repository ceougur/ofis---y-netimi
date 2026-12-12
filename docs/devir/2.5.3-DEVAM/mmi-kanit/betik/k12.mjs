import { oturum, api } from './ortak.mjs';
const { browser, page } = await oturum();
const turler = ["rent","utilities","telecom","office","fuel","repair","advisory","food","insurance","software","cleaning","marketing","freight","asset","bank","commission","other","","bilinmeyen-tur"];
let i = 0;
for (const t of turler) {
  i++;
  const tutar = String(1000 + i * 10);
  const body = {"kind":"purchase","scenario":"expense_purchase","accountId":"account-bf81ba3e-cdf4-42ff-9ce4-50d304fcb835","originalId":"","issueDate":"2026-03-19","issueTime":"06:00","profile":"KAGIT","currency":"TRY","rate":"","pricesIncludeVat":false,"discountRate":"0","number":"GT-01" + String(i).padStart(2,'0'),"paperNo":"","orderNo":"","orderDate":"","despatchNo":"","despatchDate":"","vatPeriod":"","note":"","lines":[{"itemId":"","name":"Gider " + (t||'BOS'),"code":"","description":"","serialNo":"","lotNo":"","unit":"Adet","qty":"1","unitPrice":tutar,"discountRate":"0","vatRate":"20","withholdingCode":"","exemptionCode":"","expenseCode":t,"originLineId":""}],"payments":[]};
  const r = await api(page, 'POST', '/api/workspace/invoices', body);
  console.log(i, t || '(boş)', tutar, r.status, r.text.slice(0, 160));
}
await browser.close();
