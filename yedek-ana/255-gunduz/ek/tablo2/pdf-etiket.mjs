import { readFileSync, readdirSync } from "node:fs";
const KOK = process.env.KOK || "/root/destek-ortam/ana-yk/tablo-255";
const { pdfText } = await import(`${KOK}/test/fixtures/rapor-dosya-oku.mjs`);
const D = "/root/destek-ortam/ana-yk/ek-tmp/tablo2/resim/e3-yeni/";
for (const f of readdirSync(D).filter(x => x.endsWith(".pdf"))) {
  const t = (await pdfText(readFileSync(D + f))).replace(/\s+/g, " ");
  console.log(f, "|", [...t.matchAll(/TOPLAM[^0-9]{0,40}/g)].map(m => m[0].trim()).slice(0, 14).join(" ¦ "));
}
