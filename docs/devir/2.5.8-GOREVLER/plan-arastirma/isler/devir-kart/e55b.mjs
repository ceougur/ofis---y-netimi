// ekranın süzgeci: item.open > 0.004 && !planId (client/assets/hof-accounts.js openInvoiceOptions). Kart önce / tahsilat önce sıraları.
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const kok = process.argv[2]; const X = await import(`${kok}/test/fixtures/ikiz-255-ortak.mjs`); const { fatura, borcKarti, elle, kos, g, once, supheli } = X; const j = x => JSON.stringify(x);
const ekran = async (p, o) => { const r = await p.ok("s", p.api.get(p.w(`invoices?tab=all&status=issued&pay=open&side=sale&account=${o.C}&limit=200`))); const ham = (r.invoices || []).map(i => ({ no: i.displayNo, open: i.open, remaining: i.remaining, planId: i.planId || "", pay: i.payState || i.payment })); console.log("   sunucu:", j(ham), "→ ekranda seçilebilir:", ham.filter(i => !i.planId && i.open > 0.004).length); return r.invoices || []; };
const yaz = gun => once(elle(gun, async (p, o) => { const l = await ekran(p, o); const f = l[0]; const secilir = f && !f.planId && f.open > 0.004;
  const r = await p.api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: "200", date: g(gun), method: "cash", similarOk: true, cashForce: true, invoiceId: secilir ? f.id : "" }); console.log("   tahsilat", r.status, secilir ? "BAĞLI" : "bağsız (ekran sunmadı)", (r.data?.error || "").slice(0, 200)); }));
const S = {
  "kart Aralık'ta, tahsilat Ocak'ta": [fatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 900, 3, "10.01"), supheli("20.12", 300), yaz("04.01")],
  "tahsilat Ocak'ta faturaya, SONRA aynı gün geriye tarihli (02.12) kart": [fatura("01.12", 900, "10.12"), supheli("20.12", 300), yaz("04.01"), once(elle("04.01", async (p, o) => { const r = await p.api.post(p.w("plans"), { name: "Kart", registeredOn: g("28.12"), total: "700", accountId: o.C, mode: "auto", count: "2", firstDue: g("10.01"), coversBalance: true }); console.log("   kart geriye", r.status, j(r.data).slice(0, 200)); if (r.status === 200 || r.status === 201) o.k.push(r.data.id ?? r.data.plan.id); }))],
  "kart faturanın bir kısmını (500) taksitledi, tahsilat Ocak'ta": [fatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 500, 2, "10.01"), supheli("20.12", 300), yaz("04.01")],
  "kısmî kart, şüpheli 600": [fatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 500, 2, "10.01"), supheli("20.12", 600), yaz("04.01")],
  "tahsilat 04.01'de, kart 04.01 tarihli": [fatura("01.12", 900, "10.12"), supheli("20.12", 300), yaz("04.01"), borcKarti("05.01", "05.01", 700, 2, "10.02")],
};
for (const [ad, adim] of Object.entries(S)) for (const devirli of [false, true]) { console.log("==", ad, devirli ? "DEVİRLİ" : "devirsiz");
  try { const r = await kos({ devirli, hucreler: { A: { adim } }, okumalar: ["2027-01-20"], raporlu: false }); const v = r["2027-01-20"].A; console.log("   bakiye", v.bakiye / 100, "gec", v.gecikmis / 100, "şüph", v.supheli / 100, "kart", j(v.kartlar[0]?.satirlar)); }
  catch (e) { console.log("   DURDU", String(e.message).slice(0, 700)); } }
process.exit(0);
