// dk-kart B1'in en yalın hâli: kapsayan (Mevcut Borç) kart + Alacak Yaz — kartın üstündeki Kalan ile taksit satırları ve borç aynı mı? (KOK=<ağaç>)
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { ac } = await import("/root/destek-ortam/254-hazirlik/dalga2/yenile/ortak.mjs");
const d = await ac("2026-12-01", {}); await d.sirket("B1"); const y = v => Math.round((v || 0) * 100) / 100;
const oku = async (ad, C, K) => { const c = await d.cariOku(C), k = await d.kartOku(K); console.log(`${ad}: borç ${y(c.totals.balance)} | kart Toplam ${y(k.totals.total)} · Tahsil ${y(k.totals.paid)} · İade ${y(k.totals.returned)} · KALAN ${y(k.totals.remaining)} | satırların kalanı ${y(k.items.reduce((a, x) => a + x.remaining, 0))} [${k.items.map(x => `${x.amount}:${x.remaining}`).join(" ")}] | sınır ${y(k.collectLeft ?? k.totals.ownRemaining)}`); };
// 1) Mevcut Borç kartı + Alacak Yaz 100   2) kendi borcunu yazan kart + Alacak Yaz 100   3) taksitli fatura kartı + Alacak Yaz 100
const C1 = await d.cari("Bir"); await d.fatura(C1, "2026-12-01", 3, 300); const K1 = await d.kart(C1, "2026-12-01", 900, 3, "2027-01-15"); await d.kayit(C1, "credit", 100, "2026-12-01"); await oku("1 Mevcut Borç kartı", C1, K1);
const C2 = await d.cari("İki"); const K2 = await d.kart(C2, "2026-12-01", 900, 3, "2027-01-15", { coversBalance: false }); await d.kayit(C2, "credit", 100, "2026-12-01"); await oku("2 kendi borcu olan kart", C2, K2);
const C3 = await d.cari("Üç"); await d.fatura(C3, "2026-12-01", 3, 300, { rest: "installments", installments: { count: 3, firstDue: "2027-01-15", everyMonths: 1 } }); const K3 = (await d.cariOku(C3)).plans?.[0]?.id; await d.kayit(C3, "credit", 100, "2026-12-01"); if (K3) await oku("3 taksitli fatura kartı", C3, K3);
await d.kapat(); process.exit(0);
