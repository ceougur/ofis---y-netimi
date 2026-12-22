// Serbest sayfada sütun taşıma: tek hücre / tek sütun başvurusu sütunla birlikte gider; birden çok sütunu kapsayan aralık ancak sütunlar yan yana kalırsa.
import { al } from "./ortak.mjs"; const { mapReferences, computeSheet } = await al("server/lib/formula/sheet.mjs");
const dene = (ad, kol, sat, yeni) => { const yer = kol.map(k => yeni.indexOf(k)); let engel = 0;
  const cevir = f => mapReferences(f, r => { const lo = Math.min(r.c1, r.c2), hi = Math.max(r.c1, r.c2); if (hi >= kol.length) { engel += 1; return undefined; } const p = yer.slice(lo, hi + 1); const a = Math.min(...p), b = Math.max(...p); if (b - a !== hi - lo) { engel += 1; return undefined; } return { ...r, c1: a, c2: b }; });
  const hesap = (k, s) => { const rows = s.map((_, i) => ({ id: `r${i}` })), columns = k.map(id => ({ id, name: id })); return computeSheet({ columns, rows, raw: (r, c) => s[r][c] ?? "" }).map(x => Object.fromEntries(k.map((id, c) => [id, x[c].display]))); };
  const once = hesap(kol, sat), sonra = hesap(yeni, sat.map(r => yeni.map(id => cevir(r[kol.indexOf(id)] ?? "")))); const ayni = kol.every(id => once.every((r, i) => r[id] === sonra[i][id])); console.log(`${ad}: yeni formül ${sat.map(r => cevir(r.at(-1))).join(" ; ")} | değerler aynı: ${ayni} | engel: ${engel > 0}`); };
dene("tek başvuru", ["AD", "ADET", "FİYAT", "TUTAR"], [["a", "2", "10", "=B1*C1"], ["b", "3", "20", "=B2*C2"], ["", "", "", "=TOPLA(D1:D2)"]], ["TUTAR", "FİYAT", "AD", "ADET"]);
dene("aralık, yan yana kaldı", ["OCAK", "ŞUBAT", "MART", "TOPLAM"], [["1", "2", "4", "=TOPLA(A1:C1)"]], ["TOPLAM", "MART", "OCAK", "ŞUBAT"]);
dene("aralık, bölündü", ["OCAK", "ŞUBAT", "MART", "TOPLAM"], [["1", "2", "4", "=TOPLA(A1:B1)"]], ["OCAK", "MART", "ŞUBAT", "TOPLAM"]);
