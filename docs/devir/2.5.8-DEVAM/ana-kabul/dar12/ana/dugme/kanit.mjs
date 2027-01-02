import { tablo } from "./ortak.mjs";
const A = (o = {}) => ["05.11", "inv", "A", 900, o], K = (t = 900, o) => ["06.11", "kart", "K", t, o];
const E = ["25.09", "debt", 300, { due: "07.11" }];
const B = [["07.11", "inv", "B", 900], ["07.11", "kart", "KB", 900, { first: "09.11" }]];
await tablo({
 "1a eski 300 ödendi 10.11, geri verildi 12.11, A taksidi karttan 300 14.11": { dogru: 600, adim: [E, A(), K(), ["10.11", "in", 300], ["12.11", "out", 300], ["14.11", "kgir", "K", 300]] },
 "1a İKİZ: eski 300 hiç ödenmedi": { dogru: 600, adim: [E, A(), K(), ["14.11", "kgir", "K", 300]] },
 "1b iki taksitli satış: A 300 karttan, B 300 karttan, B'ninki cariden geri": { dogru: 600, adim: [A(), K(), ...B, ["08.11", "kgir", "K", 300], ["09.11", "kgir", "KB", 300], ["12.11", "out", 300]] },
 "1b İKİZ: B hiç ödenmedi": { dogru: 600, adim: [A(), K(), ...B, ["08.11", "kgir", "K", 300]] },
 "2a 300 al, 100 Alacak Yaz, 100 geri (tek satış)": { dogru: 600, adim: [A(), K(), ["10.11", "in", 300], ["11.11", "credit", 100], ["12.11", "out", 100]] },
 "2a İKİZ: alacak ve geri ödeme yok": { dogru: 600, adim: [A(), K(), ["10.11", "in", 300]] },
 "2b 300 Alacak Yaz, 300 parayla verildi (tek satış)": { dogru: 900, adim: [A(), K(), ["10.11", "credit", 300], ["12.11", "out", 300]] },
 "2c 300 al, 100 Alacak Yaz, 300 geri (soru 1 + alacak)": { dogru: 800, adim: [A(), K(), ["10.11", "in", 300], ["11.11", "credit", 100], ["12.11", "out", 300]] },
 "3 peşin 200 + taksitlere 800 geldi; peşin satırı silinip düğme": { dogru: 100, adim: [A({ pesin: 200 }), K(700), ["10.11", "in", 800]], form: { pesin: 0 } },
 "3b aynı, tutar 1000 + peşin satırı silindi": { dogru: 200, yeni: 1000, adim: [A({ pesin: 200 }), K(700), ["10.11", "in", 800]], form: { pesin: 0 } },
});
