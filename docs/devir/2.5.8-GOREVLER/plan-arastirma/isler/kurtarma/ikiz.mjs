process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [agac, adet = "40", tohum = "258"] = process.argv.slice(2);
await import(`${agac}/test/fixtures/surec-saati-sabah.mjs`);
const { ikizKos } = await import(`${agac}/test/fixtures/ikiz-257.mjs`);
const yollar = ["fatura-sil-geri", "pesin-taksitli-sil-geri", "alis-sil-geri", "iade-sil-geri"];
const r = await ikizKos({ tohum: Number(tohum), adet: Number(adet), yollar });
console.log(JSON.stringify({ dizi: r.dizi, ayni: r.ayni, fark: r.fark, istisna: r.istisna, istisnaOteki: r.istisnaOteki, ret: r.ret, retler: r.retler, yol: r.yol }, null, 1));
for (const x of r.ornek.slice(0, 6)) console.log(`dizi ${x.no} (${x.yol}): ${x.fark?.join?.(", ")}\n  ${x.adim.join("\n  ")}\n  A ${JSON.stringify(x.a)}\n  B ${JSON.stringify(x.b)} ${JSON.stringify(x.dosya)}`);
process.exit(0);
