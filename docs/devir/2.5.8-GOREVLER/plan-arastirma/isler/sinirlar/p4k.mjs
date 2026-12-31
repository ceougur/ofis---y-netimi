// 4-p1 sınır 1: 31.12'de karşılıklı kapanmış faturaya Ocak'ta devirden önce bağlı tahsilat, caride şüpheli kayıt
import { hazir } from "./ikiz.mjs"; import { yaz } from "./fark.mjs";
const h = await hazir(process.argv[2]);
const o = ["2027-01-20", "2027-02-20"];
const temel = [["2026-11-05", "satis", 50], ["2026-11-10", "alis", 400], ["2026-11-20", "satis", 600, { vade: "2027-02-10" }]];
const H = {
  "1 sınırdaki örnek": { adim: [...temel, ["2026-12-10", "supheli", 50], ["2027-01-02", "bagli", 50, { f: 0 }]], oku: o },
};
const hesap = async ({ p }) => ({ "120": await p.hesap("120") / 100, "128": await p.hesap("128") / 100 });
let a, b; try { a = await h.kos(H, { devirli: false, sonra: hesap }); b = await h.kos(H, { devirli: true, sonra: hesap }); yaz(a, b); console.log("mizan devirsiz", JSON.stringify(a.ek), "devirli", JSON.stringify(b.ek)); } catch (e) { console.log("HATA", e.message.slice(0, 900)); }
process.exit(0);

