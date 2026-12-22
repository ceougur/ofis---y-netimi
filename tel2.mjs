import fs from "node:fs";
const t = fs.readFileSync(process.argv[2],"utf8"), i = t.indexOf("const extractPhones = text => {"); let s = t.slice(i, t.indexOf("const openWhatsApp", i));
const y = s.replace("(?<![\\d.,:])(?:\\+|00)(?=[1-9])", "(?:\\+|(?<!\\d|\\d[.,:])00)(?=[1-9])"); if (y === s) throw Error("değişmedi");
const f = new Function(y+"; return extractPhones;")(); let kotu = 0;
for (const [x,b] of [["Tel:0049 1512 3456789","4915123456789"],["1.250,00 0500 111 22 33","905001112233"],["09:00 0500 111 22 33","905001112233"],["+0500 111 22 33","905001112233"],["0090 500 111 22 33","905001112233"],["+1 (505) 123-4567","15051234567"],["1.250,00\n+49 1512 3456789","4915123456789"],["0500 001 22 33","905000012233"]]) { const g = f(x)[0]; if (g !== b) kotu++; console.log(g === b ? "TUTTU" : "TUTMADI", JSON.stringify(x), g); }
process.exit(kotu ? 1 : 0);
