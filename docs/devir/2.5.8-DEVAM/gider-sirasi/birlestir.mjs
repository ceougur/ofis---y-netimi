// "yalnız kutu" biçiminin sonucu: tarihi değişen borcu olmayan dizide "1" ile aynı kod yolu → v1; öbürleri kutu-*.json'dan. node birlestir.mjs <out klasörü> <ağaç> <tohum,…>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [D, t, ss] = process.argv.slice(2);
for (const s of ss.split(",")) {
  const k = new Map(JSON.parse(readFileSync(`${D}/kutu-${t}-${s}.json`)).map(r => [r.i, r]));
  const b = [`${D}/b-${t}-${s}-B-0.json`, `${D}/b-${t}-${s}-B-300.json`].filter(existsSync).flatMap(f => JSON.parse(readFileSync(f)));
  for (const r of b) { const n = k.get(r.i); if (n && JSON.stringify(n.p) !== JSON.stringify(r.p)) throw new Error("dizi ayrı"); if (n?.hata) r.hata = n.hata; r["v1:kutu"] = n ? n["v1:kutu"] : r.v1; r["ikiz1:kutu"] = n ? n["ikiz1:kutu"] : r.ikiz1 && [r.ikiz1[0], r.ikiz?.[1], r.ikiz1[2]]; if (n && JSON.stringify(n.v) !== JSON.stringify(r.v)) throw new Error("bugünkü sonuç ayrı"); }
  writeFileSync(`${D}/m-${t}-${s}-B.json`, JSON.stringify(b)); console.log(t, s, "dizi", b.length, "ayrıca koşulan", k.size);
}
