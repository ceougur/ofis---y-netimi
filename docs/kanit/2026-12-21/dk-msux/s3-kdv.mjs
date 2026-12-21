// (b) KDV mahsuplu Aralık'ta geç gelen fatura; (4) iletiler: kilit yüzünden duran yollar oturumda; Bitir'in durma kartının adımı AYNEN uygulanır.
import { ac, bitir, devret, fark, hal, istemci, kapat, K, L, PAY, nedenler, yenileBaslat, lockOf, liveOf } from "./ort.mjs";
const kur = async side => {
  const c = istemci(side); const ids = {};
  ids.a = (await c.post("cari", "/api/workspace/accounts", { name: "KDV Cari", type: "customer" })).id;
  ids.t = (await c.post("ted", "/api/workspace/accounts", { name: "KDV Tedarikçi", type: "supplier" })).id;
  ids.f1 = (await c.post("kasım", "/api/workspace/invoices", { kind: "sale", accountId: ids.a, issueDate: "2026-11-12", lines: L(1000, 1, 20), payment: PAY, force: true })).id;
  ids.f2 = (await c.post("aralık", "/api/workspace/invoices", { kind: "sale", accountId: ids.a, issueDate: "2026-12-12", lines: L(2000, 1, 20), payment: PAY, force: true })).id;
  await c.post("alış", "/api/workspace/invoices", { kind: "purchase", accountId: ids.t, number: "A1", issueDate: "2026-12-13", lines: L(500, 1, 20), payment: PAY, force: true });
  ids.m11 = (await c.post("m11", "/api/workspace/tax/vat-offset", { month: "2026-11" })).offset.id;
  ids.m12 = (await c.post("m12", "/api/workspace/tax/vat-offset", { month: "2026-12" })).offset.id;
  await c.kilit(K);
  await c.post("ocak", "/api/workspace/invoices", { kind: "sale", accountId: ids.a, issueDate: "2027-01-03", lines: L(100, 1, 20), payment: PAY, force: true });
  return ids;
};
const gec = (c, ids) => c.post("geç fatura", "/api/workspace/invoices", { kind: "sale", accountId: ids.a, issueDate: "2026-12-20", lines: L(700, 1, 20), payment: PAY, force: true });
const akis = async (c, ids) => { await c.kilit("2026-11-30"); await c.post("m12 geri", `/api/workspace/tax/vat-offset/${ids.m12}/reverse`, {}); await gec(c, ids); await c.post("m12 yeniden", "/api/workspace/tax/vat-offset", { month: "2026-12" }); await c.kilit(K); };
const yaz = (ad, r) => console.log(`[${ad}] ${r.status} ${r.data?.code || ""}\n     ${String(r.data?.error || r.error || "").slice(0, 900)}\n     nereye: ${JSON.stringify(r.data?.ileti?.nereye || null)}`);
const k = await ac("Kâhin"); const kid = await kur(k); await akis(istemci(k), kid); await devret(k); const kahin = await hal(k);
const s = await ac("Oturum"); const ids = await kur(s);
// çalışma yılındaki ret metinleri (devirden önce)
const w = istemci(s);
const dene = async (c, tag) => {
  yaz(`${tag} mahsup geri al`, await s.api.post(c.u(`/api/workspace/tax/vat-offset/${ids.m12}/reverse`), {}));
  yaz(`${tag} geç fatura`, await s.api.post(c.u("/api/workspace/invoices"), { kind: "sale", accountId: ids.a, issueDate: "2026-12-20", lines: L(700, 1, 20), payment: PAY, force: true }));
  yaz(`${tag} mahsup yap 12`, await s.api.post(c.u("/api/workspace/tax/vat-offset"), { month: "2026-12" }));
  yaz(`${tag} fatura iptal`, await s.api.post(c.u(`/api/workspace/invoices/${ids.f2}/cancel`), { reason: "deneme" }));
  yaz(`${tag} fatura sil`, await s.api.del(c.u(`/api/workspace/invoices/${ids.f2}`)));
  const f = await s.api.get(c.u(`/api/workspace/invoices/${ids.f2}`)); const x = JSON.stringify(f.data); const m = x.match(/"[^"]*(kilitli dönem|kapatılmış)[^"]*"/g); console.log(`[${tag} fatura kartındaki kilit sözleri]`, m);
  const t = await s.api.get(c.u("/api/workspace/tax/vat-offset?month=2026-12")); console.log(`[${tag} mahsup penceresi]`, (JSON.stringify(t.data).match(/"[^"]*[Kk]ilit[^"]*"/g) || []).slice(0, 6));
};
await dene(w, "ÇALIŞMA YILI");
await devret(s);
const job = await yenileBaslat(s.api, s.company); const c = istemci(s, job);
await dene(c, "OTURUM");
// Yanlış sıra: mahsubu geri al, faturayı gir, kilidi koy, mahsubu yapma → Bitir durmalı; kartın adımları uygulanır.
await c.kilit("2026-11-30"); await c.post("geri", `/api/workspace/tax/vat-offset/${ids.m12}/reverse`, {}); await gec(c, ids); await c.kilit(K);
let r = await bitir(s.api, job); console.log("BİTİR (mahsupsuz)", r.state, JSON.stringify(nedenler(r), null, 1));
await c.kilit("2026-11-30"); await c.post("m12 yeniden", "/api/workspace/tax/vat-offset", { month: "2026-12" }); await c.kilit(K);
r = await bitir(s.api, job); console.log("BİTİR", r.state, r.state === "done" ? "" : JSON.stringify(nedenler(r)));
const f = fark(await hal(s), kahin); console.log("OTURUM ↔ KÂHİN farkı:", f.length, f.slice(0, 20)); console.log("canlı kilit", lockOf(liveOf(s, s.company)));
await kapat();
