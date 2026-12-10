// CIK İŞ 2 zorla üretim (node --import; yalnız ölçüm, ürüne / depoya girmez): süreç içinde DURAK_ARALIK_MS'de bir, DURAK_EN_AZ–DURAK_EN_COK ms
// arası TEK seferlik eşzamanlı duraklama (çöp toplama / sanal makine duraklaması benzetimi). Duraklamaların sayısı ve süresi çıkışta stderr'e yazılır.
const aralik = Number(process.env.DURAK_ARALIK_MS || 0);
const enAz = Number(process.env.DURAK_EN_AZ || 150);
const enCok = Number(process.env.DURAK_EN_COK || 300);
if (aralik > 0) {
  const sureler = [];
  const t = setInterval(() => {
    const ms = enAz + Math.floor(Math.random() * (enCok - enAz + 1));
    const son = performance.now() + ms;
    while (performance.now() < son);
    sureler.push(ms);
  }, aralik);
  t.unref();
  process.on("exit", () => process.stderr.write(`[durak] ${process.pid} ${sureler.length} duraklama, ${sureler.join(",")} ms\n`));
}
