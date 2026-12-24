// K1: Devri Yenile'nin kart cümlesi — her hâl ayrı müşteri; cümle, kartın son hâli, önerilen yolun sonucu.
const T = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a34a2d33cee999732/test/";
const { bitir, yenileBaslat } = await import(T + "fixtures/d4c2-yenile-ortak.mjs");
const { elle, iade, kartiKapat, kos, once, taksitliFatura, taksitVadesi } = await import(T + "fixtures/ikiz-255-ortak.mjs");
const iadeIptali = gun => elle(gun, (p, o) => p.iptal(o.i[0].id ?? o.i[0]));
const put = (p, o, g) => p.api.get(p.w(`plans/${o.k[0]}`)).then(async r => p.ok("kart yaz", p.api.put(p.w(`plans/${o.k[0]}`), { name: r.data.name, refNo: r.data.refNo || "", note: r.data.note || "", phone: r.data.phone || "", groupId: r.data.groupId || "", ...g })));
const oge = async (p, o, n, g) => { const k = (await p.api.get(p.w(`plans/${o.k[0]}`))).data; const r = await p.api.put(p.w(`plans/${o.k[0]}/items/${k.items[n - 1].id}`), g); console.log("  taksit yaz", JSON.stringify(g), r.status, String(r.data?.error || "").slice(0, 200)); };
const on = [taksitliFatura("02.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01")];
const H = {
  degismedi: [], siraNo: [elle("09.01", (p, o) => put(p, o, { refNo: "R-1" }))], ad: [elle("09.01", (p, o) => put(p, o, { name: "Yeni Ad" }))], tel: [elle("09.01", (p, o) => put(p, o, { phone: "05321112233" }))],
  kapali: [kartiKapat("09.01", 0)], kapaliAd: [elle("09.01", (p, o) => put(p, o, { name: "Kapalı Yeni Ad", refNo: "K-9" })), kartiKapat("10.01", 0)],
  acKapa: [kartiKapat("09.01", 0), elle("10.01", (p, o) => put(p, o, { status: "active" }))],
  vade: [taksitVadesi("09.01", 0, 2, "25.02")], vadeKapali: [taksitVadesi("09.01", 0, 2, "25.02"), kartiKapat("10.01", 0)],
  tutar: [elle("09.01", (p, o) => oge(p, o, 2, { amount: "150" }))], taksitNotu: [elle("09.01", (p, o) => oge(p, o, 2, { note: "taksit notu" }))], beklenen: [elle("09.01", (p, o) => oge(p, o, 2, { expectedDate: "2027-03-15", expectedOn: "2027-03-15", promisedOn: "2027-03-15" }))],
  vadeGeri: [elle("09.01", async (p, o) => { const k = (await p.api.get(p.w(`plans/${o.k[0]}`))).data, v = k.items[1].dueDate; await oge(p, o, 2, { dueDate: "2027-02-25" }); await oge(p, o, 2, { dueDate: v }); })],
  silindi: [elle("09.01", async (p, o) => { const r = await p.api.del(p.w(`plans/${o.k[0]}`)); console.log("  kart sil", r.status, String(r.data?.error || "").slice(0, 300)); })],
  carisi: [elle("09.01", async (p, o) => { const y = await p.cari("Başka " + o.ad); const k = (await p.api.get(p.w(`plans/${o.k[0]}`))).data; const r = await p.api.put(p.w(`plans/${o.k[0]}`), { name: k.name, accountId: y }); console.log("  kart carisi", r.status, String(r.data?.error || "").slice(0, 300)); })],
  tahsilat: [elle("09.01", async (p, o) => { const r = await p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount: "50", method: "cash", date: "2027-01-09", similarOk: true, cashForce: true }); console.log("  tahsilat", r.status); })],
};
await kos({ devirli: true, raporlu: false, okumalar: ["2027-01-20"], hucreler: Object.fromEntries(Object.entries(H).map(([k, v]) => [k, { adim: [...on, ...v] }])), sonra: async ({ p, O, side, company }) => {
  const oku = async o => { const k = (await p.api.get(p.w(`plans/${o.k[0]}`))).data; const c = (await p.api.get(p.w(`accounts/${o.C}`))).data; return `${k.name} · ref ${k.refNo || "-"} · ${k.status} · toplam ${k.totals?.total} · taksitler ${(k.items || []).map(i => `${i.dueDate}:${i.amount}/${i.remaining}`).join(" ")} · bakiye ${c.totals?.balance}`; };
  for (const [no, o] of Object.entries(O)) console.log("ÖNCE ", no, await oku(o));
  const tur = async ad => { const job = await yenileBaslat(side.api, company); const son = await bitir(side.api, job); console.log(ad, son.state, JSON.stringify(son.nedenler || "").slice(0, 900)); for (const u of son.uyarilar || []) if (/kart/.test(u.kod)) console.log(JSON.stringify(u, null, 1)); return son; };
  const s1 = await tur("YENİLE 1"); if (s1.state !== "done") return;
  for (const [no, o] of Object.entries(O)) console.log("SONRA", no, await oku(o));
  // Önerilen yol: 'eksikse taksit ekleyin'
  for (const no of ["vade", "tutar"]) { const o = O[no]; const r = await p.api.post(p.w(`plans/${o.k[0]}/items`), { dueDate: "2027-03-10", amount: no === "vade" ? "200" : "250", note: "" }); console.log("TAKSİT EKLE", no, r.status, String(r.data?.error || "").slice(0, 400)); console.log("  →", await oku(o)); }
  try { await p.mutabakat("sonunda"); console.log("Mutabakat yeşil"); } catch (e) { console.log(String(e).slice(0, 500)); }
} });
// aynı yol devredilmemiş dosyada (ikiz) — bakiye karşılaştırması için
process.exit(0);
