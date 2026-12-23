// tek.mjs <devirli|devirsiz> <tohum> <no> <gun> — rastgele dizinin TEK müşterisi (PROFIL ortamdan); o günkü cari kartının gecikmiş satırları ve borç kalemleri
import { kos, musteri } from "./dk.mjs";
const [yol, tohum, no, gun] = process.argv.slice(2);
const adim = musteri(+tohum * 7919 + +no * 31);
await kos({ KOD: process.env.KOD, devirli: yol === "devirli", tohum: 0, adet: 1, kilit: +(process.env.KILIT || 0), musteriler: [adim], DBG: async ({ gun: g, p, liste, side }) => {
  if (g !== gun) return;
  const [o] = liste;
  const c = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  console.log(yol, "toplamlar", JSON.stringify(c.totals)); console.log("alanlar", Object.keys(c).join(","));
  for (const ad of ["dues", "upcoming", "overdueItems", "openItems", "queue", "gecikmis"]) if (c[ad]) console.log(ad, JSON.stringify(c[ad]).slice(0, 1800));
  const ob = side.server.app.context?.companies ? null : null;
  const vt = await p.ok("vt", p.api.get(p.w("overview/vade-takip?from=2026-01-01&to=2028-12-31")));
  for (const r of vt.rows || vt.items) console.log("  vade", r.date, r.amount, r.direction, r.source, (r.label || r.title || "").slice(0, 60), (r.note || "").slice(0, 60));
} });
process.exit(0);
