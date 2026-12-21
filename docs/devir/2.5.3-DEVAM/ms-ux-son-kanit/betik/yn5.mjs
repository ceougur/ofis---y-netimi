import { ac } from './ortak.mjs';
const [,, url, saat, tarih, q] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const r = await api('PUT', `/api/admin/period-lock?hofCompany=sirket-001&${q}`, { lockedUntil: tarih });
console.log(r.s, r.b.error || JSON.stringify(r.b).slice(0, 300));
await b.close();
