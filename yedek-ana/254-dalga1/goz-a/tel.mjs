import fs from "node:fs";
const al = f => { const t = fs.readFileSync(f,"utf8"); const i = t.indexOf("const extractPhones = text => {"); const s = t.slice(i, t.indexOf("const openWhatsApp", i)); return new Function(s+"; return extractPhones;")(); };
const eski = al(process.argv[2]), yama = al(process.argv[3]);
for (const x of ["+0500 111 22 33","+0 500 111 22 33","00500 111 22 33","+500 111 22 33","0500 001 22 33","0500 001 22 33 0500 111 22 33","+90 (0)500 111 22 33","+90 0500 111 22 33","(0500) 111 22 33","(+49) 1512 3456789","+49 (0)1512 3456789","Tel:+49 1512 3456789","Tel:0049 1512 3456789","0500 111 22 33 +49 1512 3456789","0500 111 22 33+49 1512 3456789"]) console.log(x, JSON.stringify(eski(x)), JSON.stringify(yama(x)));
