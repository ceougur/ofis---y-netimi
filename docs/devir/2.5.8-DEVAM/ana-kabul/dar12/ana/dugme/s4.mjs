import { tablo } from "./ortak.mjs";
const A = (o = {}) => ["05.11", "inv", "A", 900, o], K = (t = 900, o) => ["06.11", "kart", "K", t, o];
const S = {
 "çek 300 alındı": { dogru: 600, adim: [A(), K(), ["10.11", "cek", "C", 300]] },
 "çek 300 alındı, karşılıksız": { dogru: 900, adim: [A(), K(), ["10.11", "cek", "C", 300], ["12.11", "donuk", "C"]] },
 "çek 300 karşılıksız, 300 nakit geldi": { dogru: 600, adim: [A(), K(), ["10.11", "cek", "C", 300], ["12.11", "donuk", "C"], ["13.11", "in", 300]] },
 "kendi çeki 200, kart 700, 300 öd": { dogru: 600, kaydet: false, adim: [A({ cek: 200 }), K(700), ["10.11", "in", 300]] },
 "kendi çeki 200 karşılıksız, 300 öd": { dogru: 600, kaydet: false, adim: [A({ cek: 200 }), K(700), ["10.11", "in", 300], ["12.11", "donuk", "kendi"]] },
};
await tablo(S);
