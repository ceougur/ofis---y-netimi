// kullanım: node tablo.mjs <kod ağacı>   — KURAL TABLOSU: beklenen sayılar ELLE (plan.md K0–K6), program koşulmadan ÖNCE yazıldı.
// kart biçimi: Toplam/Tahsil/İade/AlacakYaz/Alış/Kalan ; bekle: [bakiye, Gecikmiş 20.01.2027, ...kartlar]; null = denetlenmez.
const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-10-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company); const { api, w, ok } = p;
const urun = (await ok("ürün", api.post(w("stock"), { name: "Defter", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: "2026-09-01" }))).id;
const trash = ek => w("x").replace(/\/api\/workspace\/x/, `/api/admin/trash${ek}`);
// adımlar: [gün, fn(o)] — günler "AA-GG" (11,12 → 2026; 01.. → 2027)
const G = a => `${a < "10" ? 2027 : 2026}-${a}`;
const borc = (g, t, vade, ad) => [g, async (o, d) => { o[ad] = (await p.kayit(o.C, "debt", t, d, vade ? { dueDate: G(vade) } : {})).entryId; }];
const fat = (g, t, vade, ad) => [g, async (o, d) => { o[ad] = await p.fatura(o.C, d, t / 10, { rest: "open" }, { fiyat: 10, vade: vade ? G(vade) : "" }); }];
const kart = (g, t, tak, ad) => [g, async (o, d) => { const id = (await ok("kart", api.post(w("plans"), { name: ad, registeredOn: d, total: String(t), accountId: o.C, mode: "manual", coversBalance: true }))).id; o.k.push(id); o[ad] = id; const kalan = t - tak.reduce((a, x) => a + x[1], 0); const vadesi = { A: "05-01", B: "06-01", K: "07-01" }[ad];
  for (const [v, tt] of process.env.IKIZ && kalan > 0 ? [...tak, [o.ad.includes("vadesiz") ? { A: "11-01", B: "11-03" }[ad] : o.ad.startsWith("M") ? "03-28" : vadesi, kalan]] : tak) await ok("t", api.post(w(`plans/${id}/items`), { dueDate: G(v), amount: String(tt) })); }];
const al = (g, t, ad = "h") => [g, async (o, d) => { o[ad] = (await p.kayit(o.C, "in", t, d)).entryId; }];
const alacak = (g, t, ad = "y") => [g, async (o, d) => { o[ad] = (await p.kayit(o.C, "credit", t, d)).entryId; }];
const alis = (g, t) => [g, (o, d) => p.fatura(o.C, d, t / 10, { rest: "open" }, { fiyat: 10, kind: "purchase" })];
const kt = (g, t, ad) => [g, (o, d) => p.karttan(o.C, t, d, o[ad])];
const stok = (g, t, ad = "m") => [g, async (o, d) => { o[ad] = (await ok("stok iade", api.post(w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(t / 10), unitPrice: "10", pay: "account", accountId: o.C, date: d }))).moveId; }];
const stokSil = (g, ad = "m") => [g, o => ok("stok sil", api.del(w(`stock/${urun}/moves/${o[ad]}?cashForce=1&force=1`)))];
const stokDuz = (g, t, ad = "m") => [g, async (o, d) => { await ok("stok düzelt", api.put(w(`stock/${urun}/moves/${o[ad]}`), { kind: "in", reason: "return", qty: String(t / 10), unitPrice: "10", pay: "account", accountId: o.C, date: d, force: true, cashForce: true })); }];
const geri = (g, ad) => [g, async o => { const c = (await ok("silinenler", api.get(trash("")))).find(r => r.ref === o[ad] || r.id.endsWith(`:${o[ad]}`)); await ok("geri", api.post(trash("/restore"), { id: c.id, force: true, cashForce: true })); }];
const sil = (g, ad) => [g, o => ok("sil", api.del(w(`accounts/${o.C}/entries/${o[ad]}?cashForce=1`)))];
const iade = (g, t, ad, y = "r") => [g, async (o, d) => { o[y] = await p.iade(o.C, o[ad], d, t / 10); }];
const iptal = (g, ad) => [g, o => p.iptal(o[ad].id ?? o[ad])];
const dagit = (g, ad, n, ilk) => [g, o => ok("dağıt", api.post(w(`plans/${o[ad]}/distribute`), { count: String(n), firstDue: G(ilk) }))];
const AB = (tA = [["12-01", 300]], tB = [["01-01", 300]], va = "05-01", vb = "06-01", yaz = borc) => [yaz("11-01", 600, va, "bA"), kart("11-02", 600, tA, "A"), yaz("11-03", 600, vb, "bB"), kart("11-04", 600, tB, "B")];
const T = {
 "01 tek kart TAM, 350": [[borc("11-01", 600, "05-01", "bA"), kart("11-02", 600, [["12-01", 300], ["02-01", 300]], "A"), al("11-10", 350)], [250, 0, "600/350/0/0/0/250"]],
 "02 tek kart KISMEN, 350": [[borc("11-01", 600, "05-01", "bA"), kart("11-02", 600, [["12-01", 300]], "A"), al("11-10", 350)], [250, 0, "600/350/0/0/0/250"]],
 "03 tek kart HİÇ, 350": [[borc("11-01", 600, "05-01", "bA"), kart("11-02", 600, [], "A"), al("11-10", 350)], [250, 0, "600/350/0/0/0/250"]],
 "04 tek kart KISMEN, borcun 400'ü kart dışı, 500": [[borc("11-01", 1000, "05-01", "bA"), kart("11-02", 600, [["12-01", 300]], "A"), al("11-10", 500)], [500, 0, "600/300/0/0/0/300"]],
 "05 iki kart TAM, 700": [[...AB([["12-01", 300], ["02-01", 300]], [["01-01", 300], ["03-01", 300]]), al("11-10", 700)], [500, 0, "600/400/0/0/0/200", "600/300/0/0/0/300"]],
 "06 iki kart KISMEN, 700": [[...AB(), al("11-10", 700)], [500, 0, "600/400/0/0/0/200", "600/300/0/0/0/300"]],
 "07 iki kart KISMEN, 1000": [[...AB(), al("11-10", 1000)], [200, 0, "600/600/0/0/0/0", "600/400/0/0/0/200"]],
 "08 iki kart KISMEN, 1200 (tamamı)": [[...AB(), al("11-10", 1200)], [0, 0, "600/600/0/0/0/0", "600/600/0/0/0/0"]],
 "09 iki kart KISMEN, 1500 (fazla)": [[...AB(), al("11-10", 1500)], [-300, 0, "600/600/0/0/0/0", "600/600/0/0/0/0"]],
 "10 iki kart KISMEN, vadesiz borçlar, 700": [[...AB(undefined, undefined, "", ""), al("11-10", 700)], [500, 500, "600/400/0/0/0/200", "600/300/0/0/0/300"]],
 "11 iki kart HİÇ, 700": [[...AB([], []), al("11-10", 700)], [500, 0, "600/600/0/0/0/0", "600/100/0/0/0/500"]],
 "12 iki kart KISMEN, Alacak Yaz 700": [[...AB(), alacak("11-10", 700)], [500, 0, "600/0/0/400/0/200", "600/0/0/300/0/300"]],
 "13 iki kart KISMEN, alış 300 + 700": [[...AB(), alis("11-10", 300), al("11-11", 700)], [200, 0, "600/300/0/0/300/0", "600/400/0/0/0/200"]],
 "14 iki kart KISMEN, B kartından 500": [[...AB(), kt("11-10", 500, "B")], [700, 300, "600/0/0/0/0/600", "600/500/0/0/0/100"]],
 "15 iki kart KISMEN, stoktan iade 200, sonra 700": [[...AB(), stok("11-10", 200), al("11-11", 700)], [300, 0, "600/600/0/0/0/0", "400/100/0/0/0/300"]],
 "16 iki kart KISMEN, 700, sonra stoktan iade 200": [[...AB(), al("11-10", 700), stok("11-11", 200)], [300, 0, "600/400/0/0/0/200", "400/300/0/0/0/100"]],
 "17 iki kart KISMEN (fatura), 700, B'den 200 iade": [[...AB(undefined, undefined, "05-01", "06-01", fat), al("11-10", 700), iade("11-11", 200, "bB")], [300, 0, "600/600/0/0/0/0", "400/100/0/0/0/300"]],
 "06f iki FATURA, iki kart KISMEN, 700": [[...AB(undefined, undefined, "05-01", "06-01", fat), al("11-10", 700)], [500, 0, "600/400/0/0/0/200", "600/300/0/0/0/300"]],
 "08f iki FATURA, iki kart KISMEN, 1200": [[...AB(undefined, undefined, "05-01", "06-01", fat), al("11-10", 1200)], [0, 0, "600/600/0/0/0/0", "600/600/0/0/0/0"]],
 "10f iki vadesiz FATURA, iki kart KISMEN, 700": [[...AB(undefined, undefined, "", "", fat), al("11-10", 700)], [500, 500, "600/400/0/0/0/200", "600/300/0/0/0/300"]],
 "25 fatura A + Borç Yaz B, iki kart KISMEN, 700": [[fat("11-01", 600, "05-01", "bA"), kart("11-02", 600, [["12-01", 300]], "A"), borc("11-03", 600, "06-01", "bB"), kart("11-04", 600, [["01-01", 300]], "B"), al("11-10", 700)], [500, 0, "600/400/0/0/0/200", "600/300/0/0/0/300"]],
 "26 tek kart KISMEN, 350, sonra stoktan iade 100": [[borc("11-01", 600, "05-01", "bA"), kart("11-02", 600, [["12-01", 300]], "A"), al("11-10", 350), stok("11-11", 100)], [150, 0, "500/350/0/0/0/150"]],
 "27 A TAM, B KISMEN, B kartından 500": [[...AB([["12-01", 300], ["02-01", 300]]), kt("11-10", 500, "B")], [700, 300, "600/0/0/0/0/600", "600/500/0/0/0/100"]],
 "18 iki kart KISMEN (fatura), 700, B iptal": [[...AB(undefined, undefined, "05-01", "06-01", fat), al("11-10", 700), iptal("11-11", "bB")], [-100, 0, "600/600/0/0/0/0", null]],
 "19 iki kart KISMEN, 400, B borcu silinir": [[...AB(), al("11-10", 400), sil("11-11", "bB")], [200, 0, "600/400/0/0/0/200", null]],
 "20 iki kart KISMEN, 700 yazılıp silinir": [[...AB(), al("11-10", 700), sil("11-11", "h")], [1200, 600, "600/0/0/0/0/600", "600/0/0/0/0/600"]],
 "21 tek borç 1200, iki kart KISMEN, 700": [[borc("11-01", 1200, "05-01", "bA"), kart("11-02", 600, [["12-01", 300]], "A"), kart("11-04", 600, [["01-01", 300]], "B"), al("11-10", 700)], [500, 0, "600/400/0/0/0/200", "600/300/0/0/0/300"]],
 "22 üç kart KISMEN 600 + 600 + 400 (200), 1000": [[...AB(), borc("11-05", 400, "07-01", "bC"), kart("11-06", 400, [["02-01", 200]], "K"), al("11-10", 1000)], [600, 0, "600/500/0/0/0/100", "600/300/0/0/0/300", "400/200/0/0/0/200"]],
 "23 paylar farklı (A 200, B 450 bölünmüş), 800": [[...AB([["12-01", 200]], [["01-01", 450]]), al("11-10", 800)], [400, 0, "600/350/0/0/0/250", "600/450/0/0/0/150"]],
 "24 B borcu 500, B kartı 500 (200 bölünmüş), 1100": [[borc("11-01", 600, "05-01", "bA"), kart("11-02", 600, [["12-01", 300]], "A"), borc("11-03", 500, "06-01", "bB"), kart("11-04", 500, [["01-01", 200]], "B"), al("11-10", 1100)], [0, 0, "600/600/0/0/0/0", "500/500/0/0/0/0"]],
 "28 iki kart TAM, stoktan iade 800 (ikinci kart bütünüyle biter)": [[...AB([["12-01", 300], ["02-01", 300]], [["01-01", 300], ["03-01", 300]]), stok("11-10", 800)], [400, 300, "400/0/0/0/0/400", "0/0/0/0/0/0"]],
 "30 tek kart KISMEN, karttan 500": [[borc("11-01", 600, "05-01", "bA"), kart("11-02", 600, [["12-01", 300]], "A"), kt("11-10", 500, "A")], [100, 0, "600/500/0/0/0/100"]],
  "36 A faturası TAM, B borcu KISMEN; A bütünüyle iade, sonra 200": [[fat("11-01", 550, "05-01", "bA"), kart("11-02", 550, [["12-20", 550]], "A"), borc("11-03", 330, "06-01", "bB"), kart("11-04", 330, [["12-01", 90]], "B"), iade("11-10", 550, "bA"), al("11-20", 200)], [130, 0, "0/0/0/0/0/0", "330/200/0/0/0/130"]],
  "35 tek kart TAM, stoktan iade 200": [[borc("11-01", 600, "05-01", "bA"), kart("11-02", 600, [["12-01", 300], ["02-01", 300]], "A"), stok("11-10", 200)], [400, null, "400/0/0/0/0/400"]],
 // soru K (karttan alınan, taksitleri aşan para): beklenen = A şıkkı
 "29 A borcu 500 KARTSIZ (vadesi 01.12), B KISMEN, B kartından 500": [[borc("11-01", 500, "12-01", "bA"), borc("11-03", 600, "06-01", "bB"), kart("11-04", 600, [["01-01", 300]], "B"), kt("11-10", 500, "B")], [600, 500, "600/500/0/0/0/100"]],
 "31 14 + kart seçmeden 400": [[...AB(), kt("11-10", 500, "B"), al("11-11", 400)], [300, 0, "600/400/0/0/0/200", "600/500/0/0/0/100"]],
 "32 14 + stoktan iade 100": [[...AB(), kt("11-10", 500, "B"), stok("11-11", 100)], [600, 300, "600/0/0/0/0/600", "500/500/0/0/0/0"]],
 "33 14 + 300'ü şüpheli (davalık)": [[...AB(), kt("11-10", 500, "B"), ["11-11", (o, d) => p.supheli(o.C, 300, d)]], [700, null, "600/0/0/0/0/600", "600/500/0/0/0/100"]],
 "34 B kartından 600 (tamamı)": [[...AB(), kt("11-10", 600, "B")], [600, 300, "600/0/0/0/0/600", "600/600/0/0/0/0"]],
 // iş 2 — iade silinir / düzeltilir / iptal edilir: kart hiç yapılmamış ikizine döner; bölünmemiş pay taksit yazılmaz
 "M1 kart 900 (300 bölünmüş), stoktan iade 700, silinir": [[borc("11-01", 900, "03-28", "bA"), kart("11-02", 900, [["12-01", 300]], "A"), stok("11-10", 700), stokSil("11-11")], [900, 300, "900/0/0/0/0/900"]],
 "M2 taksitsiz kart 480, stoktan iade 200, silinir": [[borc("11-01", 480, "03-28", "bA"), kart("11-02", 480, [], "A"), stok("11-10", 200), stokSil("11-11")], [480, 0, "480/0/0/0/0/480"]],
 "M3 M1, silinmez 100'e düzeltilir": [[borc("11-01", 900, "03-28", "bA"), kart("11-02", 900, [["12-01", 300]], "A"), stok("11-10", 700), stokDuz("11-11", 100)], [800, null, "800/0/0/0/0/800"]],
 "M4 M1 faturayla, iade faturası iptal": [[fat("11-01", 900, "03-28", "bA"), kart("11-02", 900, [["12-01", 300]], "A"), iade("11-10", 700, "bA"), iptal("11-11", "r")], [900, 300, "900/0/0/0/0/900"]],
 "M5 araya 100 tahsilat, sonra silinir": [[borc("11-01", 900, "03-28", "bA"), kart("11-02", 900, [["12-01", 300]], "A"), stok("11-10", 700), al("11-11", 100), stokSil("11-12")], [800, 200, "900/100/0/0/0/800"]],
 "M6 iki kart KISMEN, stoktan iade 700, silinir": [[...AB(), stok("11-10", 700), stokSil("11-11")], [1200, 600, "600/0/0/0/0/600", "600/0/0/0/0/600"]],
 "M7 M1, silinir, geri yüklenir, yine silinir": [[borc("11-01", 900, "03-28", "bA"), kart("11-02", 900, [["12-01", 300]], "A"), stok("11-10", 700), stokSil("11-11"), geri("11-12", "m"), stokSil("11-13")], [900, 300, "900/0/0/0/0/900"]],
};
const M15 = { "01": 250, "02": 250, "03": 250, "04": 500, "05": 500, "06": 200, "07": 0, "08": 0, "09": 0, "10": 500, "11": 0, "12": 200, "13": 0, "15": 0, "16": 200, "17": 0, "18": 0, "19": 200, "20": 900, "21": 500, "22": 100, "23": 250, "24": 0, "06f": 200, "08f": 0, "10f": 500, "25": 200, "26": 150, "27": 600, "14": 700 - 100, M1: 900, M2: 480, M3: 800, M4: 900, M5: 800, M6: 900, M7: 900 }; // Gecikmiş 15.05.2027, elle
const O = []; let n = 0;
for (const [ad, [adim, bekle]] of Object.entries(T)) O.push({ ad, adim, bekle, k: [], C: await p.cari(`Cari ${++n}`), i: 0 });
const sira = [...new Set(O.flatMap(o => o.adim.map(a => a[0])))].sort((a, b) => (G(a) < G(b) ? -1 : 1));
for (const g of sira) { s.gun(G(g)); for (const o of O) for (const [gg, fn] of o.adim) if (gg === g && !o.red) try { await fn(o, G(g)); } catch (e) { o.red = `${g}: ${String(e.message).slice(0, 220)}`; } }
s.gun("2027-01-20");
let iyi = 0; const kotu = [];
const ocak = new Map(); for (const o of O) ocak.set(o, Number((await ok("c", api.get(w(`accounts/${o.C}`)))).totals.overdueDebt));
s.gun("2027-05-15");
for (const o of O) {
  const c = await ok("c", api.get(w(`accounts/${o.C}`)));
  const kk = []; const tk = [];
  for (const id of o.k) { const { status, data } = await api.get(w(`plans/${id}`)); if (status !== 200) { kk.push(`yok(${status})`); tk.push(""); continue; } const t = data.totals; kk.push([t.total, t.paid, t.returned || 0, t.nettedNote || 0, t.nettedBuy || 0, t.remaining].map(Number).join("/")); tk.push(data.items.map(i => `${i.dueDate.slice(5)}:${i.amount}→${i.remaining}`).join(" ")); }
  const bulunan = [Number(c.totals.balance), ocak.get(o), ...kk];
  const f = o.bekle.map((b, i) => (b === null || String(b) === String(bulunan[i]) ? "" : `${["bakiye", "Gecikmiş"][i] || `kart ${i - 1}`} beklenen ${b}`)).filter(Boolean);
  const m = Number(c.totals.overdueDebt); const mb = M15[o.ad.split(" ")[0]]; if (mb !== undefined && mb !== m) f.push(`15.05 Gecikmiş ${m}, beklenen ${mb}`);
  if (o.red) f.push(`RED ${o.red}`);
  if (f.length) kotu.push(o.ad); else iyi += 1;
  console.log(`${f.length ? "YANLIŞ" : "doğru "} ${o.ad} | ${bulunan.join(" | ")}${process.env.TAKSIT ? ` [${tk.join("] [")}]` : ""}${f.length ? ` <<< ${f.join(" · ")}` : ""}`);
}
console.log(`TOPLAM doğru ${iyi} / ${O.length}`);
side.server.close(); process.exit(0);
