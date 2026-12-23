import L from "./liste4.mjs";
const nos = process.argv.slice(2);
for (const c of L) if (nos.includes(String(c.no))) { console.log(c.no, c.sinif, c.tip, c.kaynak); for (const a of c.adim) console.log("  ", JSON.stringify(a)); }
