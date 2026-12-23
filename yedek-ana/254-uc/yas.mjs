// İkinci yıl devrinden sonra faturasız borcun yaşı: Borç Yaz 08.06.2026 (vadesiz ve vadeli), şüpheli paylı eşi. Kullanım: node yas.mjs <kök> <devirli 0|1>
import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [kok, dev] = process.argv.slice(2), al = p => import(pathToFileURL(path.join(kok, p)).href);
const { boot } = await al("test/banka-210-ortak.mjs"); const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs"); const { waitJob } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { islemler, saat } = await import("/root/destek-ortam/ana-yk/aday2-254/test/fixtures/para-254-ortak.mjs");
const s = saat("2026-01-02"), side = await boot({ now: s.now }), api = side.api;
const co = (await api.post("/api/companies", { name: "Yaş" })).data.company.id, p = islemler(api, co);
const devret = async cutoff => { const g = { company: co, cutoff, option: "borc-alacak" }; const o = await previewOf(api, g); if (o.state !== "done") throw new Error(JSON.stringify(o.error || o).slice(0, 500)); const b = await api.post("/api/admin/devir/uygula", { ...g, previewId: o.id }); const i = await waitJob(api, b.data.id); if (i.state !== "done") throw new Error(JSON.stringify(i.error || i).slice(0, 500)); };
s.gun("2026-06-08");
const M = { vadesiz: await p.cari("Vadesiz Borç"), vadeli: await p.cari("Vadeli Borç"), supheli: await p.cari("Şüpheli Borç"), alacak: await p.cari("Alacak Yaz") };
await p.kayit(M.vadesiz, "debt", 300, "2026-06-08"); await p.kayit(M.vadeli, "debt", 300, "2026-06-08", { dueDate: "2026-07-15" }); await p.kayit(M.supheli, "debt", 300, "2026-06-08"); await p.kayit(M.alacak, "credit", 300, "2026-06-08");
s.gun("2026-06-20"); await p.supheli(M.supheli, 100, "2026-06-20");
for (const [gun, k] of [["2027-01-05", "2026-12-31"], ["2028-01-05", "2027-12-31"]]) { s.gun(gun); if (dev === "1") await devret(k); if (gun < "2028") { s.gun("2027-01-20"); for (const r of (await p.rapor("alacak-yaslandirma")).rows) console.log("2027", JSON.stringify(r).slice(0, 260)); } }
s.gun("2028-01-20"); for (const r of (await p.rapor("alacak-yaslandirma")).rows) console.log("2028", JSON.stringify(r).slice(0, 260));
for (const [ad, C] of Object.entries(M)) { const o = await p.oku(C); console.log(ad, `bakiye ${o.bakiye / 100} gecikmiş ${JSON.stringify(o.gecikmis)} şüpheli ${o.supheli / 100}`); }
await side.server.close(); process.exit(0);
