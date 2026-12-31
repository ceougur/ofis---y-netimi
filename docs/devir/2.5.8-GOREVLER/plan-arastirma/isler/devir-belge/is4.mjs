// İş 4 (S8): 4-p1.md BİLİNEN SINIR 9'un iki örneği. node is4.mjs <ağaç>
import { ikiYil, yaz } from "./ortak4.mjs";
const fat = (gun, tutar, kind, vade, adet = 1) => [gun, async (p, o) => { o.f.push(await p.fatura(o.C, gun, adet, { rest: "open" }, { kind, fiyat: tutar / adet, vade })); }];
const kayit = (gun, kind, tutar) => [gun, (p, o) => p.kayit(o.C, kind, tutar, gun)];
const iade = (gun, sira, adet) => [gun, (p, o) => p.iade(o.C, o.f[sira], gun, adet)];
const kart = (gun, tutar, vade) => [gun, (p, o) => p.kart(o.C, gun, tutar, 1, vade)];
const H = {
  T6: { ad: "Borç Yaz 300, alış 300, satış 50, alıştan 50 iade; 2027'de tahsilat 250, ödeme 250", adim: [kayit("2026-11-05", "debt", 300), fat("2026-11-10", 300, "purchase", "2026-12-10", 6), fat("2026-11-25", 50, "sale", "2026-12-25"), iade("2026-12-05", 0, 1), kayit("2027-03-01", "in", 250), kayit("2027-04-01", "out", 250)] },
  T6b: { ad: "aynı, iadesi satıştan önce", adim: [kayit("2026-11-05", "debt", 300), fat("2026-11-10", 300, "purchase", "2026-12-10", 6), iade("2026-11-20", 0, 1), fat("2026-11-25", 50, "sale", "2026-12-25"), kayit("2027-03-01", "in", 250), kayit("2027-04-01", "out", 250)] },
  T104: { ad: "Borç Yaz 150, alış 150, ödeme 600, 100 iade; 11.01.2027'de 50 iade, sonra 2 × 100 kart", adim: [kayit("2026-11-05", "debt", 150), fat("2026-11-10", 150, "purchase", "2026-12-10", 3), kayit("2026-11-20", "out", 600), iade("2026-12-05", 0, 2), iade("2027-01-11", 0, 1), kart("2027-02-01", 100, "2027-03-01"), kart("2027-02-02", 100, "2027-04-01")] },
  G1: { ad: "günlük: satış 400 + alış 400, 2027'de hareket yok", adim: [fat("2026-11-10", 400, "sale", "2026-12-10"), fat("2026-11-12", 400, "purchase", "2026-12-12")] },
  G2: { ad: "günlük: satış 400 + alış 400; 2027'de satış 1.000, tahsilat 1.000", adim: [fat("2026-11-10", 400, "sale", "2026-12-10"), fat("2026-11-12", 400, "purchase", "2026-12-12"), fat("2027-03-10", 1000, "sale", "2027-04-10"), kayit("2027-05-01", "in", 1000)] },
  G3: { ad: "günlük: 2027'de satış 400 + alış 400", adim: [fat("2027-11-10", 400, "sale", "2027-12-10"), fat("2027-11-12", 400, "purchase", "2027-12-12")] },
  G4: { ad: "tedarikçi: alış 1.000, 200 iade, satış 200; 2027'de ödeme 800", adim: [fat("2026-11-10", 1000, "purchase", "2026-12-10", 5), fat("2026-11-20", 200, "sale", "2026-12-20"), iade("2026-12-05", 0, 1), kayit("2027-02-01", "out", 800)] },
};
const r = await ikiYil(process.argv[2], H, { okumalar: ["2027-05-10", "2028-01-10"] });
yaz(H, r); process.exit(0);
