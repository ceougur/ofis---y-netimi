// S-258-62'nin üçüncü örneği; ikinci işin borcu iki karta bölünmüşse
import { kur, yurut, kisa } from "./lib.mjs";
const A = await kur(process.argv[2]);
const bir = [["2026-09-01", "fatura", 0, 600, "2026-10-01"], ["2026-09-02", "kart", 0, 600, [["2026-10-21", 300], ["2026-11-22", 300]]]];
const tek = [["2026-09-10", "fatura", 1, 500, "2026-10-02"], ["2026-09-11", "kart", 1, 500, [["2026-10-05", 300], ["2026-11-07", 200]]]];
const cift = [["2026-09-10", "fatura", 1, 500, "2026-10-02"], ["2026-09-11", "kart", 1, 300, [["2026-10-05", 300]]], ["2026-09-11", "kart", 1, 200, [["2026-11-07", 200]]]];
const p = (ki, t) => ["2026-09-15", "karttan", "a", 1, t, 0, false, ki], r = t => ["2026-09-20", "iade", "r", 1, t];
const H = {}; for (const [ad, k] of Object.entries({ "tek kart": tek, "iki kart": cift })) for (const ia of [100, 200, 300, 400, 500]) H[`${ad}, karttan 100, iade ${ia}`] = [...bir, ...k, p(0, 100), r(ia)];
H["iki kart, 2. karttan 100, iade 200"] = [...bir, ...cift, p(1, 100), r(200)]; H["iki kart, cariden 100, iade 200"] = [...bir, ...cift, ["2026-09-15", "tahsilat", "a", 100], r(200)];
const q = await yurut(A, { hucreler: H, okuma: ["2026-10-26", "2026-11-25"] });
for (const ad of Object.keys(H)) { const d = q[ad]["2026-10-26"]; const t = x => d.kartlar.filter((k, i) => x(i)).reduce((s, k) => [s[0] + k.al / 100, s[1] + k.kal / 100], [0, 0]); console.log("##", ad, "| ilk iş al/kal", t(i => i === 0).join("/"), "| ikinci iş al/kal", t(i => i > 0).join("/"), q[ad].log.join(";").slice(0, 200), "gec25.11", q[ad]["2026-11-25"].gec / 100, "\n    ", kisa(d)); }
console.log(q.MUT || "ok");
