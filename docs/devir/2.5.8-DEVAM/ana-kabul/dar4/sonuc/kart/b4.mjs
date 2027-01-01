// Bir işin borcu iki karta bölünmüş; iade; sonra cariden para: Alınan'ların toplamı > alınan para
import { kur, yurut, kisa } from "./lib.mjs";
const A = await kur(process.argv[2]);
const is0 = [["2026-10-04", "fatura", 0, 400, "2027-03-03"], ["2026-10-05", "kart", 0, 240, [["2026-11-20", 120], ["2026-12-30", 120]], false], ["2026-10-05", "kart", 0, 160, [["2026-11-02", 80], ["2026-12-17", 80]], false]];
const is1 = [["2026-10-08", "fatura", 1, 500, "2027-02-08"], ["2026-10-09", "kart", 1, 150, [["2026-11-19", 70], ["2027-01-20", 80]], false], ["2026-10-09", "kart", 1, 350, [["2026-11-08", 170], ["2027-01-20", 180]], false]];
const k20 = ["2026-11-05", "karttan", "a", 1, 20, 0, false, 0], r = ["2026-11-09", "iade", "r", 1, 200], t = ["2026-12-09", "tahsilat", "t", 170];
const H = { "iki iş, karttan 20, iade 200": [...is0, ...is1, k20, r], "iki iş, karttan 20, iade 200, cariden 170": [...is0, ...is1, k20, r, t], "iki iş, karttan 20, cariden 170, iade 200": [...is0, ...is1, k20, ["2026-11-08", "tahsilat", "t", 170], r],
  "iki iş, iade 200, cariden 170": [...is0, ...is1, r, t], "tek iş, karttan 20, iade 200, cariden 170": [...is1, k20, r, t], "iki iş, karttan 20, iade 200, cariden 300": [...is0, ...is1, k20, r, ["2026-12-09", "tahsilat", "t", 300]], "iki iş, karttan 100, iade 200": [...is0, ...is1, ["2026-11-05", "karttan", "a", 1, 100, 0, false, 0], r] };
const q = await yurut(A, { hucreler: H, okuma: ["2026-12-15"] });
for (const ad of Object.keys(H)) { const d = q[ad]["2026-12-15"]; console.log("##", ad, "Alınan toplamı", d.kartlar.reduce((s, k) => s + k.al, 0) / 100, q[ad].log.join(";").slice(0, 200), "\n    ", kisa(d)); }
console.log(q.MUT || "ok");
