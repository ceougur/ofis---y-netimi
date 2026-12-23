import { uret } from "./uret.mjs";
const [t, n, ...nos] = process.argv.slice(2);
for (const c of uret(+t, +n)) if (nos.includes(String(c.no))) { console.log(c.no, c.sinif, c.tip); for (const a of c.adim) console.log("  ", JSON.stringify(a)); }
