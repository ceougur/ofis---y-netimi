import { tablo } from "./ortak.mjs";
const A = (o = {}) => ["05.11", "inv", "A", 900, o], K = (t = 900, o) => ["06.11", "kart", "K", t, o];
const E = (due = "07.11", t = 300) => ["25.09", "debt", t, { due }];
const S = {
 "sade: 450 al, 450 alacak, 100 geri (tek satış)": { dogru: 100, adim: [A(), K(), ["10.11", "in", 450], ["12.11", "credit", 450], ["14.11", "out", 100]] },
 "sade2: 300 al, 100 Alacak Yaz, 300 geri": { dogru: 800, adim: [A(), K(), ["10.11", "in", 300], ["11.11", "credit", 100], ["12.11", "out", 300]] },
 "sade3: 300 al, 100 Alacak Yaz, 100 geri": { dogru: 600, adim: [A(), K(), ["10.11", "in", 300], ["11.11", "credit", 100], ["12.11", "out", 100]] },
 "iki satış: 450 al, 300 geri, 200 al": { dogru: 600, adim: [E("25.12"), A(), K(), ["07.11", "inv", "B", 600], ["07.11", "kart", "KB", 600, { first: "09.11" }], ["10.11", "in", 450], ["11.11", "out", 300], ["12.11", "in", 200]] },
 "iki satış E'siz: B taksidi 200 karttan, A taksidi 300 karttan, 200 cariden geri": { adim: [A(), K(), ["07.11", "inv", "B", 600], ["07.11", "kart", "KB", 600, { first: "09.11" }], ["08.11", "kgir", "K", 300], ["09.11", "kgir", "KB", 200], ["12.11", "out", 200]] },
 "iade yazıldı, parası verildi (B faturası) ": { dogru: 600, adim: [["01.11", "inv", "B", 400], ["02.11", "in", 400], A(), K(), ["08.11", "kgir", "K", 300], ["10.11", "iade", "B", 1], ["10.11", "out", 400]] },
 "iade parası 200 kısmen": { dogru: 600, adim: [["01.11", "inv", "B", 400], ["02.11", "in", 400], A(), K(), ["08.11", "kgir", "K", 300], ["10.11", "iade", "B", 0.5], ["10.11", "out", 200]] },
 "borç verildi 500 (Ödeme), A taksidi 300": { dogru: 600, adim: [A(), K(), ["08.11", "kgir", "K", 300], ["12.11", "out", 500]] },
 "S-124: E 3000 vade 25.11, bugün 3000 ödedi, A 900, kart A": { dogru: 900, adim: [["01.10", "debt", 3000, { due: "25.11" }], ["05.11", "in", 3000], A(), K()] },
 "S-124 + sonra 300": { dogru: 600, adim: [["01.10", "debt", 3000, { due: "25.11" }], ["05.11", "in", 3000], A(), K(), ["10.11", "kgir", "K", 300]] },
 "S-124 + sonra 300 cari": { dogru: 600, adim: [["01.10", "debt", 3000, { due: "25.11" }], ["05.11", "in", 3000], A(), K(), ["10.11", "in", 300]] },
 "S-124 + tutar 1200": { dogru: 1200, adim: [["01.10", "debt", 3000, { due: "25.11" }], ["05.11", "in", 3000], A(), K()], yeni: 1200 },
 "S-124 alacak: E 3000 vade 25.11, alacak 3000 önce": { dogru: 900, adim: [["01.10", "debt", 3000, { due: "25.11" }], ["04.11", "credit", 3000], A(), K()] },
 "eski taksitli B 600 vade 01.12, 200 önce öd": { dogru: 900, adim: [["20.10", "inv", "B", 600], ["21.10", "kart", "KB", 600, { first: "01.12" }], ["04.11", "kgir", "KB", 200], A(), K()] },
 "eski taksitli B 600 vade 01.12, 200 önce cari": { dogru: 900, adim: [["20.10", "inv", "B", 600], ["21.10", "kart", "KB", 600, { first: "01.12" }], ["04.11", "in", 200], A(), K()] },
 "SMM kartlı 300 öd": { dogru: 600, adim: [A({ kind: "smm" }), K(), ["10.11", "in", 300]] },
 "alış kartlı": { tip: "supplier", dogru: 600, adim: [A({ kind: "purchase" }), K(), ["10.11", "out", 300]] },
 "both: alacak 100": { tip: "both", adim: [A(), K(), ["10.11", "credit", 100]] },
 "both: alış 300 kendiliğinden": { tip: "both", dogru: 900, adim: [A(), K(), ["08.11", "inv", "C", 300, { kind: "purchase" }]] },
 "both: alış 300 ödendi cariden, 300 taksit": { tip: "both", dogru: 600, adim: [A(), K(), ["08.11", "inv", "C", 300, { kind: "purchase" }], ["09.11", "out", 300], ["10.11", "in", 300]] },
 "customer alış 300 ödendi cariden, 300 taksit": { dogru: 600, adim: [A(), K(), ["08.11", "inv", "C", 300, { kind: "purchase" }], ["09.11", "out", 300], ["10.11", "in", 300]] },
 "both: alış 300 peşin 300, 300 taksit": { tip: "both", dogru: 600, adim: [A(), K(), ["08.11", "inv", "C", 300, { kind: "purchase", pesin: 300 }], ["10.11", "in", 300]] },
 "both: alış 300 kısmi 200 cari öde, 300 karttan": { tip: "both", dogru: 600, adim: [A(), K(), ["08.11", "kgir", "K", 300], ["08.11", "inv", "C", 300, { kind: "purchase" }], ["12.11", "out", 200]] },
 "alacak mahsup 100 (entry)": { dogru: 800, adim: [A(), K(), ["10.11", "credit", 100], ["11.11", "mahsupA", "A", 100]] },
 "alacak 300'ün 100'ü mahsup, E 300": { adim: [E(), A(), K(), ["10.11", "credit", 300], ["11.11", "mahsupA", "A", 100]] },
};
await tablo(S);
