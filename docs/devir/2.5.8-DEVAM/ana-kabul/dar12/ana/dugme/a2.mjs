// ana oturum: bağlı tahsilat ve borç vermenin ikizi
import { tablo } from "./ortak-kart.mjs";
const E = (v = "2026-11-07") => ["25.09", "debt", 300, { due: v }], A = (t = 900, e = {}) => ["05.11", "inv", "A", t, e], K = (t = 900) => ["06.11", "kart", "K", t, {}];
await tablo({
  "İKİZ: A'ya bağlı tahsilat 300, E duruyor": { adim: [E(), A(), K(), ["08.11", "in", 300, { bag: "A" }]] },
  "A'ya bağlı tahsilat 300, E öd + geri": { adim: [E(), A(), K(), ["08.11", "in", 300, { bag: "A" }], ["10.11", "in", 300], ["12.11", "out", 300]] },
  "A'ya bağlı 300, geri 300 (E yok)": { adim: [A(), K(), ["08.11", "in", 300, { bag: "A" }], ["12.11", "out", 300]] },
  "karttan 300, geri 300": { adim: [A(), K(), ["08.11", "kgir", "K", 300], ["12.11", "out", 300]] },
  "karttan 300, 500 verildi": { adim: [A(), K(), ["08.11", "kgir", "K", 300], ["12.11", "out", 500]] },
});
