// kb3m'in sorusu: 1.100 şüphelide, fatura seçmeden 300 ödeme, kalan 800 değersiz
import { it } from "node:test";
import { OCAK, SUBAT, elle, fatura, g, kos, ozet, supheli, tahsilat, faturaya } from "/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4/test/fixtures/ikiz-255-ortak.mjs";
const yaz = (gun, tutar) => elle(gun, async (p, o) => { const row = (await p.ok("şüpheli", p.api.get(p.w(`accounts/${o.C}/doubtful`)))).records.find(r => r.stateKey === "open"); console.log(o.ad, "kayıtta açık", JSON.stringify({ a: row.amountMinor, k: row.openMinor ?? row.remainingMinor })); await p.ok("değersiz", p.api.post(p.w(`accounts/${o.C}/doubtful/${row.id}/write-off`), { amount: String(tutar), date: g(gun) })); });
const f2 = [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.02"), supheli("01.12", 1100)];
const hucreler = {
  "300 serbest, 800 değersiz": { adim: [...f2, tahsilat("05.12", 300), yaz("10.12", 800)] },
  "300 faturası seçilerek, 800 değersiz": { adim: [...f2, faturaya("05.12", 1, 300), yaz("10.12", 800)] },
  "300 serbest, değersiz yok": { adim: [...f2, tahsilat("05.12", 300)] },
};
it("mehmet", { timeout: 200000 }, async () => { for (const devirli of [false, true]) { const s = await kos({ devirli, hucreler }); for (const no of Object.keys(hucreler)) for (const gun of [OCAK, SUBAT]) console.log(devirli ? "devirli" : "devirsiz", "|", no, "|", gun, "| gecikmiş", ozet(s[gun][no]), "| açık", JSON.stringify(s[gun][no].acikFaturalar.map(r => [r.vade, r.kalan / 100])), "| bakiye", s[gun][no].bakiye); } });
