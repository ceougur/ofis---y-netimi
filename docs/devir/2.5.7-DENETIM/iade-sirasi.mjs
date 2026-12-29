// iade-sirasi.mjs <kod kopyası> — kart-kalan-sinir-255 L21 örneğinin aynı işleri, yalnız iadenin GÜNÜ değişir: karar "hangi sırayla yazılırsa yazılsın" diyor (S-256-10 = A).
const agac = process.argv[2];
const X = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const { kos, parcaliFatura, fatura, borcKarti, faturaya, karttan, iade, OCAK, SUBAT } = X;
const bas = [parcaliFatura("11.11", 250, "10.02"), fatura("20.11", 250, "20.12"), borcKarti("03.12", "03.12", 300, 3, "20.12")];
const hucreler = {
  "A iade 11.01 (sınama)": { adim: [...bas, faturaya("13.12", 0, 100), karttan("19.12", 0, 50), iade("11.01", 0, 200)] },
  "B iade 05.12, ödemelerden ÖNCE": { adim: [...bas, iade("05.12", 0, 200), faturaya("13.12", 0, 100), karttan("19.12", 0, 50)] },
  "C iade 16.12, arada": { adim: [...bas, faturaya("13.12", 0, 100), iade("16.12", 0, 200), karttan("19.12", 0, 50)] },
  "D iade 28.12, kilitten önce": { adim: [...bas, faturaya("13.12", 0, 100), karttan("19.12", 0, 50), iade("28.12", 0, 200)] },
};
const r = await kos({ devirli: false, hucreler, raporlu: false, mutabakat: false });
for (const ad of Object.keys(hucreler)) for (const gun of [OCAK, SUBAT]) {
  const d = r[gun][ad];
  console.log(`${ad.padEnd(34)} ${gun} bakiye ${d.bakiye / 100} · gecikmiş ${d.gecikmis / 100} · kart ${JSON.stringify(d.kartlar?.[0]?.satirlar?.map(x => x.split("→").map((v, i) => (i ? Number(v) / 100 : v)).join("→")))}`);
}
process.exit(0);
