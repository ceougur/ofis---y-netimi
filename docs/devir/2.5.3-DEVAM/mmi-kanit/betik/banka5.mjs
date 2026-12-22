import { oturum, api } from './ortak.mjs';
const { browser, page } = await oturum();
const r = await api(page, 'POST', '/api/workspace/bank/vouchers', {"type":"other_out","accountId":"bacc-238af017-1e34-4fbc-ae8f-40f95c745a8c","amount":"1.234","description":"GL verilmeden diğer gider","reference":"","date":"2026-03-20"});
console.log(r.status, r.text.slice(0, 300));
await browser.close();
