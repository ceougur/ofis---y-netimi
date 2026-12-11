// 11.12.2026 — ana oturum: O-1 'K sonrası mahsubun pozitif farkı' kuşkusu, SAF İŞLEV yeniden üretimi (programın gerçek davranışı DEĞİL; dar kontrole 'değerlendir').
// Kullanım: TZ=UTC node kusku-postK.mjs <preflight.mjs tam yolu>
// Senaryo: Aralık mahsubu İ 10.000 (kuruş), Ocak mahsubu İ 5.000. Y = Aralık'a ait alış silindi (İ 1.000 azaldı), X = Ocak mahsubundan SONRA Ocak'a geç alış.
// (2) kolu K'den sonraki mahsubun pozitif farkını (max(0, δ)) 'önceki azalışı karşıladı' sayar; ama pozitif fark Ocak'ın kendi geç artışından da doğar.
const m = await import(process.argv[2]);
const f = m.kdvMahsupSonrasiAylar;
const run = (ad, months, active) => {
  const r = f({ months: new Map(Object.entries(months)), active, K: "2026-12-31", lock: "" });
  console.log(ad.padEnd(66), JSON.stringify(r.map(x => ({ ay: x.ay, eskiI: x.eskiIndirilecekMinor, I: x.indirilecekMinor, azalis: !!x.azalis }))));
};
const A = jan => [{ month: "2026-12", outMinor: 20000, inMinor: 10000 }, ...(jan === undefined ? [] : [{ month: "2027-01", outMinor: 15000, inMinor: jan }])];
run("KONTROL-1 Y=1000, Ocak mahsubu yok", { "2026-12": { out: 20000, input: 9000 } }, A());
run("KONTROL-2 (j) Y=1000 Ocak mahsubundan ONCE, Ocak fisi I=4000 sogurdu", { "2026-12": { out: 20000, input: 9000 }, "2027-01": { out: 15000, input: 5000 } }, A(4000));
run("KUSKU-0 Y=1000 iki mahsuptan SONRA, X=0", { "2026-12": { out: 20000, input: 9000 }, "2027-01": { out: 15000, input: 5000 } }, A(5000));
run("KUSKU-1 Y=1000 iki mahsuptan SONRA, X=1000 (gizlenir)", { "2026-12": { out: 20000, input: 9000 }, "2027-01": { out: 15000, input: 6000 } }, A(5000));
run("KUSKU-2 Y=1000 iki mahsuptan SONRA, X=1500 (gizlenir)", { "2026-12": { out: 20000, input: 9000 }, "2027-01": { out: 15000, input: 6500 } }, A(5000));
run("KUSKU-3 Y=1000 iki mahsuptan SONRA, X=400 (tutar 600, gercek 1000)", { "2026-12": { out: 20000, input: 9000 }, "2027-01": { out: 15000, input: 5400 } }, A(5000));
