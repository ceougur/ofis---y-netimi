import path from "node:path"; import { writeFileSync } from "node:fs";
const KOK = process.env.KOK; const { ortam, UST, W } = await import(path.join(KOK, "test/e2e/gider-255-ortak.mjs"));
const o = await ortam("dk-olcu-2"); const { api, must } = o; let sn = 0;
const satirMetni = () => o.page.$eval(`${UST} form`, f => f.innerText.replace(/\s+/g, " ")).catch(() => "");
const uz = s => (s.match(/(Bu caride açık[^.]*(?:\.\d+[^.]*)*\.|Ödemenin [^!]*?yazılır[^.]*\.|İşaretlemezseniz[^!]*?(?:düşer|yazılır)\.|Bu ödeme [^!]*?\.)/g) || []).slice(0, 4).join(" # ");
const h = (id, kind, amount, date, ek = {}) => must(kind, api.post(`${W}/accounts/${id}/entries`, { kind, amount: String(amount), date, method: "cash", cashForce: true, similarOk: true, ...ek }));
await must("kasa", api.post(`${W}/cash/opening`, { amount: "500000", date: "2026-01-01" }));
const bos = { cash: [], cheques: [], endorse: [], rest: "open" }; const fat = b => must("fat", api.post(`${W}/invoices`, { payment: bos, force: true, cashForce: true, pricesIncludeVat: false, ...b }));
const L = t => [{ name: "Nakliye", qty: 10, unitPrice: t / 10, discountRate: 0, vatRate: 0 }];
const hatali = await o.cari("Ali Yanlış Borç", "other"); await h(hatali, "debt", 5000, "2026-09-02"); await h(hatali, "credit", 5000, "2026-09-05");
const ted = await o.cari("Mert Nakliyat", "supplier"); const s = await fat({ kind: "sale", accountId: ted, issueDate: "2026-09-02", lines: L(5000) }); await fat({ kind: "purchase", number: "A1", accountId: ted, issueDate: "2026-09-05", lines: L(8000) });
const ort = await o.cari("Ortak Veli", "other"); await h(ort, "in", 50000, "2026-09-02"); const u = await h(ort, "out", 20000, "2026-10-02"); await fat({ kind: "purchase", number: "A2", accountId: ort, issueDate: "2026-10-05", lines: L(3000) });
await o.giris();
const oku = async (ad, id) => { const t = await o.bakiye(id); const v = (await must("v", api.get(`${W}/overview/vade-takip?preset=open`))).rows.filter(r => r.ref?.id === id).map(r => [r.label ?? r.title, r.amount]); console.log("  SONUÇ", ad, "bakiye", t, "770", await o.hesap("770"), "vade", JSON.stringify(v)); };
await o.adim("1 yanlış borç düzeltilmiş kişiye kutulu 3.000", async () => {
  await o.form(hatali); await o.doldur("amount", "3000"); await o.page.waitForTimeout(900); console.log("  kutu görünür", await o.gorunur("expense"), "| kutusuz:", uz(await satirMetni())); await o.shot("1a");
  await o.page.click(`${UST} [name="expense"]`); await o.page.waitForTimeout(700); console.log("  işaretli:", uz(await satirMetni())); await o.shot("1b"); console.log("  bildirim:", await o.kaydet()); await oku("1", hatali); await o.kart(hatali); await o.shot("1c"); });
await o.adim("2 satış 5.000 + alış 8.000 tedarikçiye kutulu 10.000", async () => {
  await o.form(ted); await o.doldur("amount", "10000"); await o.page.waitForTimeout(900); if (!(await o.deger("expense"))) await o.page.click(`${UST} [name="expense"]`); await o.page.waitForTimeout(700); console.log("  işaretli:", uz(await satirMetni())); await o.shot("2b"); console.log("  bildirim:", await o.kaydet()); await oku("2", ted); await o.kart(ted); await o.shot("2c"); });
await o.adim("3 ortak: unutulan maaş Düzelt'ten", async () => {
  await o.form(ort, { entry: u.entryId }); await o.page.click(`${UST} [name="expense"]`); await o.page.waitForTimeout(1200); console.log("  işaretli:", uz(await satirMetni())); await o.shot("3b"); console.log("  bildirim:", await o.kaydet()); await oku("3", ort); });
await o.adim("4 taksit kartı: makbuz, ekstre, ipucu", async () => {
  const c = await o.cari("Abdurrahman Gazi Karaosmanoğlu Uluslararası Taşımacılık ve Lojistik Hizmetleri Sanayi Ticaret Limited Şirketi", "customer");
  const p = await must("kart", api.post(`${W}/plans`, { accountId: c, name: "Kart", total: "1234567", mode: "auto", count: "12", firstDue: "2026-12-01", registeredOn: "2026-09-02" })); const pid = p.id ?? p.plan.id;
  const kayit = b => must("taksit", api.post(`${W}/plans/${pid}/entries`, { kind: "in", method: "cash", date: "2026-11-05", similarOk: true, cashForce: true, ...b }));
  const pdf = async (ad, url) => { const r = await api.raw("GET", url); writeFileSync(`${process.env.D}/${ad}.pdf`, r.buffer); console.log("  pdf", ad, r.status, r.buffer.length); };
  const makbuz = async ad => { const k = await must("k", api.get(`${W}/plans/${pid}`)); const e = k.entries.filter(r => r.kind === "in").at(-1); await pdf(ad, `${W}/plans/${pid}/entries/${e.id}/makbuz.pdf`); return k; };
  await kayit({ amount: "234567" }); await makbuz("makbuz-duz");
  await h(c, "credit", 123456, "2026-10-02"); await fat({ kind: "purchase", number: "A3", accountId: c, issueDate: "2026-10-05", lines: L(98760) }); await makbuz("makbuz-kapanan"); await pdf("ekstre", `${W}/plans/${pid}/ekstre.pdf`);
  await h(c, "credit", 2000000, "2026-10-06"); const k = await must("k", api.get(`${W}/plans/${pid}`)); console.log("  kart", JSON.stringify(k.totals));
  await o.kapat(); await o.page.evaluate(id => void (window.HOF.plans.open ?? window.HOF.plans.openPlan)(id), pid); await o.page.waitForSelector('[data-act="pay"]'); await o.page.waitForTimeout(500);
  console.log("  ipucu:", await o.page.$eval('[data-act="pay"]', n => `${n.title} | disabled ${n.disabled}`)); await o.shot("4"); });
const m = await must("m", api.get(`${W}/ledger/integrity`)); console.log("mutabakat", m.ok, "sayfa hataları", o.hatalar.length); await o.browser.close(); await o.server.close(); process.exit(0);
