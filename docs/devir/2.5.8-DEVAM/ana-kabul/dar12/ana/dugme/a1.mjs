// ana oturum: iadeli, iki yönlü ve kısmi geri verme örnekleri
import { tablo } from "./ortak.mjs";
const A = (t = 900, e = {}) => ["05.11", "inv", "A", t, e], K = (t = 900) => ["06.11", "kart", "K", t, {}];
await tablo({
  "both: alış 300 kısmi 200 cari öde, 300 karttan": { tip: "both", dogru: 600, adim: [A(), K(), ["08.11", "kgir", "K", 300], ["08.11", "inv", "C", 300, { kind: "purchase" }], ["12.11", "out", 200]] },
  "both: alış 100, 300 al, 250 öde (100 alış + 150 geri)": { tip: "both", dogru: 750, adim: [A(), K(), ["08.11", "in", 300], ["09.11", "inv", "C", 100, { kind: "purchase" }], ["12.11", "out", 250]] },
  "300 al, 300 iade (mal), 300 parayla verildi": { adim: [A(), K(), ["08.11", "in", 300], ["10.11", "iade", "A", 1 / 3], ["12.11", "out", 300]] },
  "tam öde, mal iade yok, 200 geri": { dogru: 200, adim: [A(), K(), ["08.11", "in", 900], ["12.11", "out", 200]] },
  "300 al, 500 verildi (200 borç)": { dogru: 900, adim: [A(), K(), ["08.11", "in", 300], ["12.11", "out", 500]] },
  "geri verme yok, 300 borç verildi, sonra 300 al": { adim: [A(), K(), ["08.11", "out", 300], ["12.11", "in", 300]] },
});
