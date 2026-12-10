// CIK İŞ 2 zorla üretim (node --import; yalnız ölçüm, ürüne / depoya girmez). İki kip:
//  (a) DURAK_ARALIK_MS: süreç içinde aralıkla DURAK_EN_AZ–DURAK_EN_COK ms eşzamanlı duraklama (sürekli yavaş makine benzetimi);
//  (b) DURAK_GZIP_NO=<n>: süreçteki n. zlib.gzipSync çağrısında TEK seferlik DURAK_EN_AZ–DURAK_EN_COK ms eşzamanlı duraklama (çöp toplama / sanal makine
//      duraklaması benzetimi; ölçülen yüklemenin içine düşmesi için n, DURAK_SAY=1 ile yapılan kuru koşunun sayımından seçilir).
// Duraklamaların sayısı / süresi ve gzipSync sayısı çıkışta stderr'e yazılır.
import { syncBuiltinESMExports } from "node:module";
import zlib from "node:zlib";

const aralik = Number(process.env.DURAK_ARALIK_MS || 0);
const gzipNo = Number(process.env.DURAK_GZIP_NO || 0);
const enAz = Number(process.env.DURAK_EN_AZ || 150);
const enCok = Number(process.env.DURAK_EN_COK || 300);
const sureler = [];
const durak = () => {
  const ms = enAz + Math.floor(Math.random() * (enCok - enAz + 1));
  const son = performance.now() + ms;
  while (performance.now() < son);
  sureler.push(ms);
};
if (aralik > 0) setInterval(durak, aralik).unref();
let gzipSayi = 0;
if (gzipNo > 0 || process.env.DURAK_SAY) {
  const asil = zlib.gzipSync;
  zlib.gzipSync = function (...args) {
    gzipSayi += 1;
    if (gzipSayi === gzipNo) durak();
    return asil.apply(this, args);
  };
  syncBuiltinESMExports();
}
if (aralik > 0 || gzipNo > 0 || process.env.DURAK_SAY) process.on("exit", () => process.stderr.write(`[durak] ${process.pid} ${sureler.length} duraklama, ${sureler.join(",")} ms; gzipSync ${gzipSayi}\n`));
