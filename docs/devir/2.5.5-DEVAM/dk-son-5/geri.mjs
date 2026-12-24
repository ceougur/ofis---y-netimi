import path from "node:path"; import { pathToFileURL } from "node:url";
const T = process.argv[2]; const im = f => import(pathToFileURL(path.join(T, f)).href);
const { degersiz } = await im("test/fixtures/degersiz-kdv-255-ortak.mjs"); const { dosyaAc } = await im("test/fixtures/fatura-255-ortak.mjs"); const { removeTestDir } = await im("test/helpers.mjs");
const E = await dosyaAc("2026-09-10"); const D = degersiz(E); const F = "2026-08-05", S = "2026-09-01", Y = "2026-09-10"; const kutuk = D.w("").replace("/workspace/", "/admin/trash");
const kur = async (ad, faturalar, tutar) => { const C = await D.cari(ad); const f = []; for (const [i, x] of faturalar.entries()) f.push(await D.fatura(C, F, { ...x, vade: `2026-08-${10 + i}` })); const did = await D.supheliAl(C, tutar, S); return { C, did, f }; };
const geri = async (ad, sec) => { const list = (await D.ok("s", D.api.get(kutuk))).filter(i => sec(i)); D.tik(); const r = await D.api.post(`${kutuk}/restore`, { id: list[0].id }); console.log(`${ad} → ${r.status} ${r.data?.code ?? r.code ?? ""} ${String(r.data?.error ?? r.error ?? "").slice(0, 330)}`); return r; };
const wo = i => i.kind === "doubtful-writeoff"; const v = { vatShare: true }; const yaz = (x, t, k = v) => D.degersiz(x.C, x.did, t, Y, k); const sil = x => D.sil2(x.C, x.did, D.satir(x.did)); const p = (ad, x) => console.log(`   ${ad} paylar`, JSON.stringify(D.paylar(x.did)));
const AB = [{ net: 5000, kdv: 20 }, { net: 5000, kdv: 10 }];
let x = await kur("G4", AB, 11500); await yaz(x, 5500); await sil(x); await yaz(x, 5500); await geri("G4 (hücre 4)", wo); p("G4", x); await yaz(x, 5500); p("G4 yol", x);
x = await kur("G5", [{ net: 5000, kdv: 20 }], 6000); await yaz(x, 3000); await sil(x); await yaz(x, 3000); await geri("G5 (hücre 5)", wo); p("G5", x);
x = await kur("G6 kutusuz satır", AB, 11500); await yaz(x, 5500, {}); await sil(x); await yaz(x, 5500); await geri("G6 kutusuz silinen", wo); p("G6", x);
x = await kur("G7 kutulu silinir, kutusuz yazılır", AB, 11500); await yaz(x, 5500); await sil(x); await yaz(x, 5500, {}); await geri("G7", wo); p("G7", x);
// G8: karışık oranlı fatura, silindikten sonra %20'lik kalem iade
{ const C = await D.cari("G8 karışık fatura"); const f = await D.fatura(C, F, { lines: [{ name: "a", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }, { name: "b", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 1 }], vade: "2026-08-10" }); const did = await D.supheliAl(C, 11050, S); x = { C, did }; await yaz(x, 5000); p("G8", x); await sil(x); const l = (await D.oku(`invoices/${f}`)).lines.find(z => z.vatRate === 20); await D.fatura(C, Y, { kind: "sale_return", originalId: f, lines: [{ originLineId: l.id, qty: 1 }] }); await geri("G8 iadeden sonra geri yükleme (başka Değersiz satırı YOK)", wo); p("G8", x); await yaz(x, 5000).catch(e => console.log("  G8 yol", e.message.slice(0, 200))); p("G8 yol", x); }
// G9: tek faturanın tamamı yazılıp silinir, geri yüklenir
x = await kur("G9 sil geri yükle", [{ net: 5000, kdv: 20 }], 6000); await yaz(x, 6000); await sil(x); await geri("G9 sade geri yükleme", wo); p("G9", x);
// G10: üç satır, kuruşlu yuvarlama
x = await kur("G10 kuruş", [{ net: 333.33, kdv: 20 }], 400); for (const t of [133.33, 133.33, 133.34]) await yaz(x, t); p("G10", x); const ilk = D.satirlar("SELECT id FROM account_entries WHERE source='doubtful' AND source_id=? ORDER BY rowid", x.did)[0].id; await D.sil2(x.C, x.did, ilk); await yaz(x, 133.33); const son = D.satir(x.did); p("G10 yeniden", x); await D.sil2(x.C, x.did, son); await geri("G10 (en son silinen)", wo); p("G10", x);
// G10b: ortadaki satır silinir, sonraki yazılmış, geri yüklenir → toplam pay faturanın KDV'sini aşmaz
x = await kur("G11 kuruş sığma", [{ net: 333.33, kdv: 20 }], 400); await yaz(x, 133.33); await yaz(x, 133.33); p("G11", x); const i1 = D.satirlar("SELECT id FROM account_entries WHERE source='doubtful' AND source_id=? ORDER BY rowid", x.did)[0].id; await D.sil2(x.C, x.did, i1); await yaz(x, 133.34); p("G11 yazıldı", x); await geri("G11 geri yükle (faturaya 400,00 / 66,67 sığmalı)", wo); p("G11", x);
// G12: aynı oranlı iki fatura
x = await kur("G12 aynı oran", [{ net: 5000, kdv: 20 }, { net: 5000, kdv: 20 }], 12000); await yaz(x, 5500); await sil(x); await yaz(x, 5500); await geri("G12 aynı oranlı iki fatura", wo); p("G12", x); await yaz(x, 5500); p("G12 yol", x);
// G13: öbür öğe
{ const C = await D.cari("G13"); await D.kayit(C, "debt", 100, Y); const id = D.satirlar("SELECT id FROM account_entries WHERE account_id=?", C)[0].id; await D.yaz("sil", `accounts/${C}/entries/${id}`, undefined, "del"); await geri("G13 cari hareketi", i => !wo(i)); }
await D.mutabakat("son"); await E.close(); removeTestDir(E.yer.root); console.log("BİTTİ");
