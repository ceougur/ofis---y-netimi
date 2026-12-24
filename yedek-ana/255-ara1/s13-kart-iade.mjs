// S-255-22 alt durumu: 3 × 300; 1. taksit 300, 3. taksit 200 ödenmiş; karttan 100 geri ödenir → hangi taksit açılır (bugünkü program). Ayrıca kart geri yükleme (arada para). DEPO=<ağaç>
const T = `${process.env.DEPO}/test/`;
const { boot, must } = await import(`${T}banka-210-ortak.mjs`);
let simdi = "2026-10-01";
const side = await boot({ now: () => new Date(`${simdi}T09:00:00Z`) });
const W = "/api/workspace";
const { api } = side;
const cari = async ad => (await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
const kartOku = async id => { const r = await must("kart", api.get(`${W}/plans/${id}`)); const p = r.plan || r; return `taksit kalan ${p.items.map(i => i.remaining).join(" / ")} · Tahsil ${p.totals.paid} Kalan ${p.totals.remaining}`; };
const A = await cari("A2");
const k = await must("kart", api.post(`${W}/plans`, { name: "Kart", registeredOn: simdi, total: "900", accountId: A, mode: "auto", count: "3", firstDue: "2026-12-10", coversBalance: false }));
const kid = k.id ?? k.plan.id;
const items = (await must("oku", api.get(`${W}/plans/${kid}`))); const it = (items.plan || items).items;
const giris = (kind, amount, itemId) => api.post(`${W}/plans/${kid}/entries`, { kind, amount: String(amount), date: simdi, method: "cash", note: "t", ...(itemId ? { itemId } : {}), cashForce: true, force: true, similarOk: true });
simdi = "2026-10-05"; console.log("3. taksite 200:", (await giris("in", 200, it[2].id)).status);
simdi = "2026-10-06"; console.log("1. taksite 300:", (await giris("in", 300, it[0].id)).status, await kartOku(kid));
simdi = "2026-10-07"; const g = await giris("out", 100); console.log("geri ödeme 100:", g.status, String(g.error || "").slice(0, 200), await kartOku(kid));
// kart geri yükleme
simdi = "2026-10-08"; const B = await cari("Geri");
simdi = "2026-10-08"; await must("borç", api.post(`${W}/accounts/${B}/entries`, { kind: "debt", amount: "900", date: simdi, note: "b" }));
const kk = async (total, firstDue) => { const r = await api.post(`${W}/plans`, { name: `K${total}`, registeredOn: simdi, total: String(total), accountId: B, mode: "auto", count: "2", firstDue, coversBalance: true }); return r.status === 200 ? (r.data.data?.id ?? r.data.data?.plan?.id ?? r.data.id) : `${r.status} ${r.error}`; };
const k300 = await kk(300, "2026-12-10"), k600 = await kk(600, "2026-12-20");
console.log("kartlar", String(k300).slice(0, 12), String(k600).slice(0, 12));
simdi = "2026-10-09"; console.log("600 silinir", (await api.del(`${W}/plans/${k600}`)).status);
simdi = "2026-10-10"; console.log("bağsız 400", (await api.post(`${W}/accounts/${B}/entries`, { kind: "in", amount: "400", date: simdi, method: "cash", similarOk: true, cardOk: true, planChoice: "none" })).status);
const cop = await must("Silinenler", api.get("/api/admin/trash"));
const r = await api.post("/api/admin/trash/restore", { id: cop.find(x => x.kind === "plan")?.id }); console.log("geri yükle", r.status, String(r.error || r.data?.error || "").slice(0, 330));
side.server.close(); process.exit(0);
