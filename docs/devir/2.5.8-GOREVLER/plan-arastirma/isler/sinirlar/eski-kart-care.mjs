// 2-p3 sınır: 2.5.6'nın fazla kestiği kart 2.5.7'de. 1) eski kod yazar, 2) aynı klasör yeni kodla açılır.
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
import { mkdtempSync } from "node:fs"; import path from "node:path";
const [eski, yeni] = process.argv.slice(2); const kok = mkdtempSync(path.join(process.env.TMPDIR, "destekofis-test-"));
const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
const d = n => `2026-11-${String(n).padStart(2, "0")}`;
const O = {};
const H = {
  "tek kart 600, 350 kart seçmeden, Alacak Yaz 100": [["borc", 600], ["kart"], ["in", 350], ["alacak", 100]],
  "tek kart 600, 350 kart seçmeden, faturalı 300 iptal": [["borc", 600], ["kart"], ["fatura", 300], ["in", 350], ["iptal"]],
  "fatura 600 kartı, 350 kart seçmeden, 100 iade": [["fatura", 600], ["kart"], ["in", 350], ["iade", 100]],
};
async function ac(agac, gun) {
  const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
  const s = saat(gun); const side = await boot({ ...dizin, log: createLogger("silent"), now: s.now }); return { s, side, p: islemler(side.api, "sirket-001") };
}
const oku = async (p, ad) => { for (const [no, o] of Object.entries(O)) { const x = await p.oku(o.C); const t = (await p.taksitler(o.k)).satirlar.join(" "); console.log(ad.padEnd(8), no.padEnd(52), `bakiye ${x.bakiye / 100} gecikmiş ${x.gecikmis} kart ${x.kart} taksitler ${t}`); } };
{ const { s, side, p } = await ac(eski, "2026-11-01"); let g = 1;
  for (const no in H) O[no] = { C: await p.cari(no.slice(0, 40)) };
  for (let i = 0; i < 5; i += 1) { s.gun(d(g += 2)); for (const [no, a] of Object.entries(H)) { const o = O[no]; const [t, x] = a[i] || []; const gun = d(g);
    if (t === "borc") await p.kayit(o.C, "debt", x, gun); if (t === "in") await p.kayit(o.C, "in", x, gun); if (t === "alacak") await p.kayit(o.C, "credit", x, gun);
    if (t === "kart") o.k = await p.borcKarti(o.C, gun, 600, 6, "2026-11-20"); if (t === "fatura") o.f = await p.fatura(o.C, gun, x / 10, { rest: "open" }, { fiyat: 10 }); if (t === "iptal") await p.iptal(o.f.id); if (t === "iade") await p.iade(o.C, o.f, gun, x / 10); } }
  s.gun("2027-01-03"); await oku(p, "2.5.6"); await side.server.app.close(); }
{ const { s, side, p } = await ac(yeni, "2027-01-04"); await oku(p, "2.5.7");
  // çare: açık taksitlerin vadesi doğru aylara alınır (kart penceresi › taksit › vade)
  for (const [no, o] of Object.entries(O)) { const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k}`))); console.log("taksit günleri", no, items.map(i => `${i.dueDate} ${i.amount}`).join(", ")); const acik = items.filter(i => i.remaining > 0); const vade = ["2027-02-20", "2027-03-20", "2027-04-20"]; for (let i = acik.length - 1, v = 0; i >= 0; i -= 1, v += 1) await p.ok("vade", p.api.put(p.w(`plans/${o.k}/items/${acik[i].id}`), { dueDate: vade[acik.length - 1 - v] })); }
  await oku(p, "vade düzeltilince"); await side.server.close(); }
process.exit(0);
