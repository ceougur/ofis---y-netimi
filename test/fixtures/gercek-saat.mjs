// Playwright saat çağrılarını gerçek Date ile yapar (ders 67; gerekçe test/helpers.mjs installPageClock'un üstünde). Kendi dosyasındadır: sunucu kodunu içe aktarmayan
// ekran denemeleri de (eski sürümün ağacıyla koşanlar) kullanır.
import { REAL_DATE } from "./surec-saati.mjs";

let realDateDepth = 0;
let shiftedDate = null;
export async function withRealDate(work) {
  const real = globalThis[REAL_DATE];
  if (!real) return work();
  if (realDateDepth === 0) {
    shiftedDate = globalThis.Date;
    globalThis.Date = real;
  }
  realDateDepth += 1;
  try {
    return await work();
  } finally {
    realDateDepth -= 1;
    if (realDateDepth === 0) globalThis.Date = shiftedDate;
  }
}
