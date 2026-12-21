// rapor verisini iki sunucudan çekip dosyaya yazar
import { ac, yaz } from './ortak.mjs';
const [,, url, saat, cikti, ...istek] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const out = {};
for (const y of istek) { const r = await api('GET', y + (y.includes('?')?'&':'?') + 'hofCompany=sirket-001'); out[y] = r; }
yaz(cikti, out);
await b.close();
