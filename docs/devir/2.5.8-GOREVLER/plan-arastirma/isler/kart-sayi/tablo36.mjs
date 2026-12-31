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
  "36 A faturası TAM, B borcu KISMEN; A bütünüyle iade, sonra 200": [[fat("11-01", 550, "05-01", "bA"), kart("11-02", 550, [["12-20", 550]], "A"), borc("11-03", 330, "06-01", "bB"), kart("11-04", 330, [["12-01", 90]], "B"), iade("11-10", 550, "bA"), al("11-20", 200)], [130, 0, "0/0/0/0/0/0", "330/200/0/0/0/130"]],
 // soru K (karttan alınan, taksitleri aşan para): beklenen = A şıkkı
 // iş 2 — iade silinir / düzeltilir / iptal edilir: kart hiç yapılmamış ikizine döner; bölünmemiş pay taksit yazılmaz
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
