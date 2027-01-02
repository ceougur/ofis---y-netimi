// kos.mjs <ağaç> <dizi.json>: modelin beklediği gider ve bakiye ile programınki; formun sözü (open) = yazılan
import { readFileSync } from "node:fs";
const [agac, yol] = process.argv.slice(2);
const { bootGO, ACC } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-12-20T10:00:00+03:00" } });
const gun = n => new Date(Date.UTC(2026, 7, 1 + n)).toISOString().slice(0, 10);
const say = { ayni: 0, fark: 0, soz: 0 }, ornek = [];
for (const [no, d] of JSON.parse(readFileSync(yol, "utf8")).entries()) {
  const c = await go.cari(`K ${no}`, "other"); const odeme = []; let son = null;
  for (const [g, t, n] of d.olay) {
    const tutar = n * 1000, date = gun(g);
    if (t === "A") await go.alis(c, tutar, date);
    else if (t === "C") await go.alacak(c, tutar, date);
    else if (t === "T") await go.yaz(c, { kind: "in", amount: tutar, date });
    else if (t === "O") { son = { id: (await go.odeme(c, tutar, date)).entryId, amount: tutar, date }; odeme.push(son.id); }
    else if (t === "Y") await go.duzelt(c, son.id, { kind: "out", amount: son.amount, date: son.date, expense: true, expenseCode: "rent" });
    else { const s = (await go.api.get(`${ACC}/${c}/open-payable?date=${date}&amount=${tutar}`)).data; const y = await go.gider(c, tutar, date); odeme.push(y.entryId); if (Math.min(tutar, s.open) !== tutar - go.tutar(y.entryId)) say.soz += 1; }
  }
  const sonuc = [odeme.map(id => go.tutar(id)), await go.bakiye(c)];
  if (JSON.stringify(sonuc) === JSON.stringify([d.gider, d.bakiye])) say.ayni += 1; else { say.fark += 1; ornek.push(`${no} ${d.olay.map(x => x.join("")).join(" ")} | model ${d.gider} ${d.bakiye} | program ${sonuc[0]} ${sonuc[1]}`); }
}
console.log(agac.split("/").at(-1), JSON.stringify(say)); console.log(ornek.slice(0, 8).join("\n"));
await go.mutabakat("son"); process.exit(0);
