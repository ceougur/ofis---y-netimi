// KABUL — devrin sakladığı geçmiş (BM-255-PARA-YOLU; tablo adı ve sütunlar zemin Z1): cari başına tek satır, kişisel bilgi yok (KVKK), 'Yalnız Bakiye'de hiç yazılmaz, Devri Geri Al ile gider, yeniden devirde bir kez yazılır.
import { inflateSync } from "node:zlib"; import { DatabaseSync } from "node:sqlite";
import { boot, saat, dosyaAc, yurut, cariOku, mutabakat, guvenli, bitis, liveOf, read, geriAl, devret } from "./ortak-kabul.mjs"; import { H as HEPSI } from "./hucreler-devir.mjs";
const K = "2026-12-31", AD = "Gizlenecek Müşteri Adı", NOT = "in 350"; // kayit() açıklaması "in <tutar>"
const H = { D01: HEPSI.D01, D07: { ...HEPSI.D07, cariAdi: AD }, D17: HEPSI.D17 }; for (const h of Object.values(H)) h.adim = h.adim.filter(a => a[0] <= K);
const s = saat("2026-10-30"), side = await boot({ now: s.now }), api = side.api;
const D = { tam: await dosyaAc(api, "Geçmiş Tam", H, { devir: { "2027-01-05": K } }), yalin: await dosyaAc(api, "Yalnız Bakiye", H, { devir: { "2027-01-05": K }, secenek: "sadece-bakiye" }) };
await yurut({ s, api, H, dosyalar: D }); s.gun("2027-01-20");
const satirlar = d => read(liveOf(side, d.co), "SELECT account_id AS cari, year AS yil, run_id AS kosu, data FROM devir_history");
const sayim = d => { const r = satirlar(d), n = no => r.filter(x => x.cari === d.O[no].C).length; return `D01 ${n("D01")} · D07 ${n("D07")} · koşu ${new Set(r.map(x => x.kosu)).size} · yıl ${[...new Set(r.map(x => x.yil))].join(",")}`; };
const coz = data => { const i = data.indexOf("|"); try { return data + inflateSync(Buffer.from(data.slice(i + 1), "base64")).toString("utf8"); } catch { return `${data} ÇÖZÜLEMEDİ`; } };
const oku = async (d, no) => { const c = await cariOku(d.p, d.O[no]); return `${c.gec} · ${c.kart} · ${c.bakiye}`; };
// Bugün: tablo yok (G1–G3, G5, G6, G8 "no such table"); G4, G7 taksite yazılmış para en eskiye yazılır.
const BUGUN_TUTMAZ = ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"];
for (const [ad, d] of Object.entries(D)) await guvenli(`DEĞİŞMEZ-devir-${ad}`, "devir biter", "bitti", () => d.durdu || "bitti");
await guvenli("G1", "geçmiş: cari başına bir satır, tek çalışma", "D01 1 · D07 1 · koşu 1", () => sayim(D.tam).split(" · yıl")[0]);
await guvenli("G2", "geçmişte ad ve açıklama metni yok (KVKK)", "çözüldü, ad yok, açıklama yok", () => { const m = coz(satirlar(D.tam).find(x => x.cari === D.tam.O.D07.C).data); return m.includes("ÇÖZÜLEMEDİ") ? "çözülemedi" : `çözüldü, ad ${m.includes(AD) ? "VAR" : "yok"}, açıklama ${m.includes(NOT) ? "VAR" : "yok"}`; });
await guvenli("G3", "'Yalnız Bakiye' devrinde geçmiş yazılmaz", "0", () => String(satirlar(D.yalin).length));
await guvenli("DEĞİŞMEZ-yalin-bakiye", "'Yalnız Bakiye': bakiyeler (D01 1.000 − 350 = 650; D07 400 + 250 − 350 = 300; hareketsiz 0)", "650 300 0", async () => (await Promise.all(["D01", "D07", "D17"].map(async no => (await cariOku(D.yalin.p, D.yalin.O[no])).bakiye))).join(" "));
// Devirden sonra olay yok (20.01): D01 250 · 250,250,150 · 650. D07: 350 kart (12.01) 350 → 50; fatura (15.01) 250 → Gecikmiş 300.
await guvenli("G4", "D01 devirden sonra", "250 · 250@15.01 250@15.02 150@15.03 · 650", () => oku(D.tam, "D01")); await guvenli("DEĞİŞMEZ-D07", "D07 devirden sonra (kart değişmedi)", "300 · 50@12.01 · 300", () => oku(D.tam, "D07"));
const kod = (await api.get("/api/companies")).data.companies?.find(c => c.id === D.tam.co)?.code;
await guvenli("DEĞİŞMEZ-geri-al", "Devri Geri Al biter", "done", async () => (await geriAl(api, { company: D.tam.co, code: kod })).job.state);
await guvenli("DEĞİŞMEZ-geri-D01", "geri alınca D01 devredilmemiş hâli", "250 · 250@15.01 250@15.02 150@15.03 · 650", () => oku(D.tam, "D01"));
await guvenli("G5", "geri alınca geçmiş kalmaz", "0", () => String(satirlar(D.tam).length));
await guvenli("DEĞİŞMEZ-yeniden-devir", "yeniden devir biter", "bitti", async () => { await devret(api, D.tam.co, K); return "bitti"; });
await guvenli("G6", "yeniden devirden sonra yine cari başına bir satır", "D01 1 · D07 1 · koşu 1", () => sayim(D.tam).split(" · yıl")[0]);
await guvenli("G7", "yeniden devirden sonra D01", "250 · 250@15.01 250@15.02 150@15.03 · 650", () => oku(D.tam, "D01")); await guvenli("DEĞİŞMEZ-mutabakat", "Mutabakat Testi", "yeşil", () => mutabakat(D.tam.p));
// G8: geçmişi okunması GEREKEN caride (kart yeni yılda yeniden dağıtılmış) satır elle bozulur → sessizce eski sayı gösterilmez, açık hata (iş emri 3.3-8'in kodu).
await guvenli("G8", "bozuk geçmiş: sayı yerine açık hata", "RET 500 devir-history-unreadable", async () => {
  const p = D.tam.p, o = D.tam.O.D07; await p.ok("dağıt", api.post(p.w(`plans/${o.kart.a}/distribute`), { count: "1", firstDue: "2027-03-01", everyMonths: "1" }));
  const db = new DatabaseSync(liveOf(side, D.tam.co)); try { db.prepare("UPDATE devir_history SET data = '+9bozuk|bozuk' WHERE account_id = ?").run(o.C); } finally { db.close(); }
  const r = await api.get(p.w(`accounts/${o.C}`)); return r.status === 200 ? `KABUL Gecikmiş ${r.data.totals.overdueDebt}` : `RET ${r.status} ${r.code || r.data?.code}`;
});
await side.server.close(); bitis(BUGUN_TUTMAZ);
