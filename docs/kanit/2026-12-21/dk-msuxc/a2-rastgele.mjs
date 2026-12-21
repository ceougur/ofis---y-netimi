// Tohumlu rastgele sıra: kilit gidiş gelişi × fiyat / alış / çıkış / sayım / tür / silme / satış / iade / tahsilat (ders 17). node a2-rastgele.mjs <ilk tohum> <son tohum>
import { K, karsilastir, kapat, yaz } from "./ortak.mjs";
const rng = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const G = ["2026-08-31", "2026-09-30", "2026-10-31", "2026-11-15", "2026-11-30", "2026-12-15", "2026-12-30", K];
for (let t = Number(process.argv[2]); t <= Number(process.argv[3]); t += 1) {
  const r = rng(t * 7919); for (let i = 0; i < 5; i += 1) r();
  const sec = l => l[Math.floor(r() * l.length)];
  const gun = () => `2026-${sec(["08", "09", "10", "11", "12"])}-${String(1 + Math.floor(r() * 30)).padStart(2, "0")}`;
  const u = () => sec(["u1", "u2", "u3"]);
  const adim = [["kilit", sec(G.slice(0, 6))]];
  for (let i = 0; i < 14; i += 1) {
    const x = r();
    if (x < 0.36) adim.push(["kilit", sec([...G, ""])]);
    else if (x < 0.5) adim.push(["fiyat", u(), 5 + Math.floor(r() * 200)]);
    else if (x < 0.62) adim.push(["alis", u(), gun(), 1 + Math.floor(r() * 5), 10 + Math.floor(r() * 150)]);
    else if (x < 0.68) adim.push(["cikis", u(), gun(), 1 + Math.floor(r() * 3)]);
    else if (x < 0.73) adim.push(["sayim", u(), gun(), 1 + Math.floor(r() * 4)]);
    else if (x < 0.78) adim.push(["tur", u(), sec(["service", "product"])]);
    else if (x < 0.8) adim.push(["sil", u()]);
    else if (x < 0.86) adim.push(["satis", u(), gun(), 1, 90]);
    else if (x < 0.9) adim.push(["iade", gun()]);
    else if (x < 0.93) adim.push(["tahsil", gun(), 100]);
    else adim.push([sec(["gider", "borc"]), gun(), 17]);
  }
  if (r() < 0.8) adim.push(["kilit", K]);
  try { yaz(`tohum ${t}`, await karsilastir(adim)); } catch (e) { console.log(`### tohum ${t} HATA`, e.stack.slice(0, 900)); }
  await kapat();
}
