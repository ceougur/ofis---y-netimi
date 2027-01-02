import { tablo } from "./ortak.mjs";
const A = (o = {}) => ["05.11", "inv", "A", 900, o], K = (t = 900, o) => ["06.11", "kart", "K", t, o];
const E = ["25.09", "debt", 300, { due: "07.11" }];
const S = {
 "soru1: 300 al 300 ver [900]": { adim: [A(), K(), ["10.11", "in", 300], ["12.11", "out", 300]] },
 "soru2: 300 + 100 ind [500]": { adim: [A(), K(), ["10.11", "in", 300], ["11.11", "ind", "K", 100]] },
 "141: eski 300 ödendi [900]": { adim: [E, A(), K(), ["10.11", "in", 300]] },
 "a: E öd, geri ver, sonra A taksidi karttan 300 [600, bakiye 300]": { adim: [E, A(), K(), ["10.11", "in", 300], ["12.11", "out", 300], ["14.11", "kgir", "K", 300]] },
 "b: A taksidi karttan 300, sonra E öd geri ver [600, bakiye 300]": { adim: [E, A(), K(), ["08.11", "kgir", "K", 300], ["10.11", "in", 300], ["12.11", "out", 300]] },
 "c: karttan 300, karttan geri 300 [900]": { adim: [A(), K(), ["08.11", "kgir", "K", 300], ["12.11", "kver", "K", 300]] },
 "d: karttan 300, cariden geri 300 [900]": { adim: [A(), K(), ["08.11", "kgir", "K", 300], ["12.11", "out", 300]] },
 "e: Alacak Yaz 300, 300 parayla geri verildi [900]": { adim: [A(), K(), ["10.11", "credit", 300], ["12.11", "out", 300]] },
 "f: 300 al ver al [600]": { adim: [A(), K(), ["10.11", "in", 300], ["12.11", "out", 300], ["14.11", "in", 300]] },
 "g: iki kart, B taksidi öd + cariden iade, A taksidi 300 [600, bakiye 900]": { adim: [A(), K(), ["07.11", "inv", "B", 900], ["07.11", "kart", "KB", 900, { first: "09.11" }], ["08.11", "kgir", "K", 300], ["09.11", "kgir", "KB", 300], ["12.11", "out", 300]] },
 "h: pesin 200 silinip yeniden; 800 para geldi [100]": { adim: [A({ pesin: 200 }), K(700), ["10.11", "in", 800]], form: { pesin: 0 } },
 "h2: aynı, peşin formda [0]": { adim: [A({ pesin: 200 }), K(700), ["10.11", "in", 800]] },
 "i: kapora 500 önce, kart 400, 133.33 öd [266.67]": { adim: [["03.11", "in", 500], A(), K(400), ["10.11", "in", 133.33]] },
 "j: kapora 500 önce, kart 400, 500 geri [900]": { adim: [["03.11", "in", 500], A(), K(400), ["10.11", "out", 500]] },
 "k: iade %20 (180) [720]": { adim: [A(), K(), ["10.11", "iade", "A", 0.2]] },
};
await tablo(Object.fromEntries(Object.entries(S).map(([ad, s]) => [ad, { ...s, dogru: Number(/\[([\d.]+)/.exec(ad)[1]) }])));