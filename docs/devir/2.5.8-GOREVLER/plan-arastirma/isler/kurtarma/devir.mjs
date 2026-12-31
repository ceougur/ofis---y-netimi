// 2026'da silinen kayıtlar, yıl devredildikten sonra Silinenler'den: yeni yıl dosyası ne diyor; Devri Yenile'ye gerek var mı; arşiv yılı.
import { agac, fark, S, W } from "./ortak.mjs";
const { apiOf, boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { devret } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const { at } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now, bankPickLegacy: true });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company); const api = side.api;
const de = (ad, r) => console.log(`${ad}: ${r.status} ${r.code ? `[${r.code}] ` : ""}${r.error ?? r.data?.message ?? String(JSON.stringify(r.data)).slice(0, 200)}`);
s.gun("2026-11-10"); const C = await p.cari("Ali"), D2 = await p.cari("Boş Cari");
const f0 = await p.fatura(C, "2026-11-01", 1, { rest: "open" }); const f = await p.fatura(C, "2026-11-02", 3, { rest: "open" }); const t = (await p.kayit(C, "in", 100, "2026-11-03")).entryId; const b = (await p.kayit(C, "debt", 50, "2026-11-03")).entryId; const k = await p.kart(C, "2026-11-04", 600, 2, "2027-02-01");
const c = (await p.ok("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: C, amount: "40", issueDate: "2026-11-05", dueDate: "2027-02-05", serialNo: "K1", bank: "Ziraat" }))).id;
for (const [ad, u] of [["fatura", `invoices/${f.id}?force=1&cashForce=1`], ["tahsilat", `accounts/${C}/entries/${t}?cashForce=1`], ["Borç Yaz", `accounts/${C}/entries/${b}`], ["kart", `plans/${k}?cashForce=1`], ["çek", `cheques/${c}`], ["boş cari", `accounts/${D2}`]]) de(`2026'da sil ${ad}`, await api.del(p.w(u)));
s.gun("2027-01-05"); await devret(api, company); console.log("devir yapıldı");
const cop = async () => p.ok("Silinenler", api.get(at("/api/admin/trash", company)));
const L = await cop(); console.log("yeni yılda Silinenler satırı:", L.map(x => `${x.kindLabel} ${x.title}`).join(" | "));
for (const [ad, id] of [["fatura", f.id], ["tahsilat", t], ["Borç Yaz", b], ["kart", k], ["çek", c], ["boş cari", D2]]) { const x = L.find(y => y.ref === id || y.id.endsWith(`:${id}`)); de(`yeni yılda geri yükle ${ad}`, x ? await api.post(at("/api/admin/trash/restore", company), { id: x.id, cashForce: true }) : { status: "YOK" }); }
console.log("Ali bakiye", (await p.oku(C)).bakiye);
side.server.close(); process.exit(0);
