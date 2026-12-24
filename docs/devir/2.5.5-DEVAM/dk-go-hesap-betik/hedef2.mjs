// şüpheli / değersiz + gider karşılığı; hatırlatma
import { ac, son, bak, kr, not, A, I, bulgu } from "./ort.mjs";
const g = await ac();
const ozet = async (id, ad) => { const k = await g.kart(id); const d = g.defter(); const v = await g.vade(id); const dl = (await g.api.get(`${A}/${id}/doubtful`)).data;
  not("  ", ad, JSON.stringify({ bakiye: k.totals.balance, gecikmis: k.totals.overdueDebt, hatirlatma: k.totals.reminderDebt, supheliKuyruk: k.totals.doubtfulQueue, avans: k.entries.filter(x => x.avansLeft).map(x => x.avansLeft), vade: v.map(x => [x.label.slice(0, 14), x.amount, x.direction]), kayit: (dl.records || []).map(r => [r.amount, r.remaining ?? r.open, r.status]), 120: d["120"], 128: d["128"], 320: d["320"], 336: d["336"], 136: d["136"], 770: d["770"], "770.90": d["770|770.90"] })); return k; };
const tur = async (c, ad, t) => { const r = await g.api.put(`${A}/${c}`, { name: ad, type: t }); not("   tür →", t, r.status, r.code || "", String(r.error || "").slice(0, 160)); if (r.status !== 200) throw new Error("tür değişmedi"); };
const sup = async (c, amount, date) => { const r = await g.ok("şüpheli", g.api.post(`${A}/${c}/doubtful`, { amount: String(amount), date, reason: "other" })); const k = await g.kart(c); if (k.name !== "S6" && k.name !== "S5") await tur(c, k.name, "other"); return r; };
const deg = async (c, amount, date) => { const r = (await g.api.get(`${A}/${c}/doubtful`)).data.records.find(x => x.status === "open"); return g.api.post(`${A}/${c}/doubtful/${r.id}/write-off`, { amount: String(amount), date }); };
const bolum = async (ad, f) => { not("##", ad); try { await f(); await g.mutabakat(ad); } catch (e) { bulgu.push(ad + " HATA"); not("  HATA", ad, e.message.slice(0, 600)); } };
await bolum("S1 Diğer: ödeme 5.000 avans → 5.000 Şüpheliye Al → Karşılığını Yaz", async () => {
  const AD = "S1"; const c = await g.cari(AD, "customer"); const o = await g.yaz(c, "out", 5000, "2026-09-01"); await sup(c, 5000, "2026-09-10"); await ozet(c, "önce"); const a = (await g.adaylar("?entryId=" + o.entryId)).items; not("   aday", JSON.stringify(a.map(x => [x.amount, x.code, x.reason])));
  const w = await g.ofset([{ entryId: o.entryId, amount: String(a[0].amount), expenseCode: "rent" }]); not("   ofset", w.status, JSON.stringify(w.data)); await ozet(c, "sonra");
});
await bolum("S1b aynı veri: Düzelt'te kutu işaretlenir", async () => {
  const AD = "S1b"; const c = await g.cari(AD, "customer"); const o = await g.yaz(c, "out", 5000, "2026-09-01"); await sup(c, 5000, "2026-09-10"); const r = await g.duz(c, o.entryId, { expense: true, expenseCode: "rent" }); not("   düzelt", r.status, r.code, String(r.error).slice(0, 300)); await ozet(c, "sonra");
});
await bolum("S1c aynı veri: elle Alacak Yaz 5.000 (kıyas)", async () => {
  const AD = "S1c"; const c = await g.cari(AD, "customer"); await g.yaz(c, "out", 5000, "2026-09-01"); await sup(c, 5000, "2026-09-10"); const r = await g.ham(c, { kind: "credit", amount: 5000, date: "2026-09-01" }); not("   alacak", r.status, r.code, String(r.error).slice(0, 300)); await ozet(c, "sonra");
});
await bolum("S2 kısmi: ödeme 5.000 → 2.000 şüpheli → ofset", async () => {
  const AD = "S2"; const c = await g.cari(AD, "customer"); const o = await g.yaz(c, "out", 5000, "2026-09-01"); await sup(c, 2000, "2026-09-10"); const a = (await g.adaylar("?entryId=" + o.entryId)).items; not("   aday", JSON.stringify(a.map(x => [x.amount, x.code])), "avansLeft", JSON.stringify((await g.kart(c)).entries.map(x => x.avansLeft)));
  const w = await g.ofset([{ entryId: o.entryId, amount: String(a[0].amount), expenseCode: "rent" }]); not("   ofset", w.status, JSON.stringify(w.data)); await ozet(c, "sonra");
});
await bolum("S3 Diğer: Borç Yaz 2.000 şüpheli + yeni Gider Ödemesi 3.000", async () => {
  const AD = "S3"; const c = await g.cari(AD, "customer"); await g.yaz(c, "debt", 2000, "2026-09-01"); await sup(c, 2000, "2026-09-10"); const o = await g.gider(c, 3000, "2026-10-01"); bak("K 3000", o.expenseWritten, { amount: 3000, open: 0 }); await ozet(c, "sonra"); await g.sil(c, o.entryId); await g.geri(o.entryId); await ozet(c, "sil+geri");
  await g.yaz(c, "credit", 1000, "2026-10-02").catch(e => not("   alacak red", e.message.slice(0, 300))); await ozet(c, "alacak 1000"); });
await bolum("S4 açık borç + şüpheli: Borç 2.000 şüpheli, Alacak 500 sonra gider 1.500", async () => {
  const AD = "S4"; const c = await g.cari(AD, "customer"); await g.yaz(c, "debt", 2000, "2026-09-01"); await sup(c, 2000, "2026-09-10"); const x = await g.ham(c, { kind: "credit", amount: 500, date: "2026-09-20" }); not("   alacak", x.status, x.code); const o = await g.gider(c, 1500, "2026-10-01"); not("   ", JSON.stringify(o.expenseWritten)); await ozet(c, "sonra");
});
await bolum("S5 değersiz + ödeme ofset; yeni Alacak Yaz sorusu", async () => {
  const AD = "S5"; const c = await g.cari(AD, "customer"); const o = await g.yaz(c, "out", 5000, "2026-09-01"); await sup(c, 3000, "2026-09-10"); const w0 = await deg(c, 3000, "2026-09-11"); not("   değersiz", w0.status); await tur(c, "S5", "other"); await ozet(c, "değersiz sonrası"); const a = (await g.adaylar("?entryId=" + o.entryId)).items; not("   aday", JSON.stringify(a.map(x => [x.amount, x.code]))); if (a[0].amount) { const w = await g.ofset([{ entryId: o.entryId, amount: String(a[0].amount), expenseCode: "rent" }]); not("   ofset", w.status, JSON.stringify(w.data)); } await ozet(c, "sonra");
  const y = await g.gider(c, 1000, "2026-10-01"); not("   yeni gider", JSON.stringify(y.expenseWritten)); await ozet(c, "gider"); const s = await g.sil(c, y.entryId); not("   gider sil", s.status, s.code); const s2 = await g.sil(c, o.entryId); not("   ofsetli ödemeyi sil", s2.status, s2.code, String(s2.error).slice(0, 200)); const u = await g.duz(c, o.entryId, { amount: "4000" }); not("   4.000'e düşür", u.status, u.code, String(u.error).slice(0, 200)); await ozet(c, "son");
  const q = await g.ham(c, { kind: "credit", amount: 1, date: "2026-10-05" }); not("   Alacak Yaz 1 TL", q.status, q.code, q.error);
});
await bolum("S6 müşteri: Değersiz + reason discount + writeOffOk; dönem/geçmiş", async () => {
  const c = await g.cari("S6", "customer"); await g.yaz(c, "debt", 1000, "2026-09-01"); await sup(c, 1000, "2026-09-10"); await deg(c, 400, "2026-09-11"); await ozet(c, "önce"); for (const b of [{ amount: 600 }, { amount: 600.01 }, { amount: 700, writeOffOk: true, reason: "discount" }, { amount: 700, writeOffOk: "evet" }]) { const q = await g.ham(c, { kind: "credit", date: "2026-10-05", ...b }); not("  ", JSON.stringify(b), q.status, q.code, String(q.error).slice(0, 260)); } await ozet(c, "sonra");
});
await son(g);
