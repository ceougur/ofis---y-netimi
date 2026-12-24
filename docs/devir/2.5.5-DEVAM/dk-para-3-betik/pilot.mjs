import { A, yurut, fark, yenile } from "./surucu.mjs";
import { writeFileSync } from "node:fs";
const H = {
  A1: [A.fatura("10.11", 600, "", { taksit: 3, ilk: "10.01" }), A.karttan("15.12", 0, 0, 100), A.iade("12.01", 0, 100), A.oneriyle("20.01", 0)],
  A2: [A.fatura("10.11", 500, "10.12"), A.faturaya("20.11", 0, 200), A.iade("15.12", 0, 100), A.kayit("10.01", "in", 50), A.faturaya("12.01", 0, 50)],
  A3: { tip: "supplier", adim: [A.fatura("10.11", 500, "10.12", { tur: "purchase" }), A.kayit("20.12", "out", 200), A.iade("15.01", 0, 100), A.fatura("16.01", 300, "10.02", { tur: "purchase" })] },
  A4: [A.fatura("10.11", 300, "10.12"), A.fatura("11.12", 200, "20.01", { tur: "purchase" }), A.cek("12.12", 100, "10.01"), A.cekIs("12.01", 0, "bounce"), A.fatura("13.01", 100, "20.01")],
};
const ham = { i: {}, d: {} };
const i = await yurut({ devirli: false, hucreler: H, okumalar: ["06.01", "25.01"], ham: ham.i });
const d = await yurut({ devirli: true, hucreler: H, okumalar: ["06.01", "25.01"], ham: ham.d, yenileler: { "24.01": ({ side, company }) => yenile(side, company) } });
writeFileSync("/root/destek-ortam/dk-para-3/pilot.json", JSON.stringify({ i, d, ham }, null, 1));
console.log(JSON.stringify(i.yanit, null, 1)); console.log(JSON.stringify([d.yenile, i.mutabakat, d.mutabakat]).slice(0, 1500)); console.log(fark(i.yanit, d.yanit).join("\n")); console.log(fark(i.okuma, d.okuma).join("\n"));
