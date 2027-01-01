// c621baef8: günü düzeltilen alış ve kart Alış Fiyatı. node k5-alis.mjs <ağaç>
const [agac] = process.argv.slice(2); const { startTestServer, loginAdmin } = await import(`${agac}/test/helpers.mjs`);
const W = "/api/workspace"; const server = await startTestServer({ now: { time: "2026-12-15T09:00:00" }, log: { info() {}, warn() {}, error() {}, debug() {} } }); const api = await loginAdmin(server);
const al = (r, ad) => { const b = r.data ?? r.body; if (r.status !== 200) throw new Error(`${ad} ${r.status} ${JSON.stringify(b).slice(0, 300)}`); return b?.data ?? b; };
const post = async (u, b) => al(await api.post(`${W}/${u}`, b), u), get = async u => al(await api.get(`${W}/${u}`), u); let n = 0; const ara = () => new Promise(r => setTimeout(r, 15));
const g = d => `2026-12-${String(d).padStart(2, "0")}`; const cari = (await post("accounts", { name: "Satıcı", type: "supplier" })).id;
const body = (u, d, f, no, ek = []) => ({ kind: "purchase", scenario: "goods_purchase", accountId: cari, number: no, issueDate: g(d), status: "issued", lines: [{ itemId: u.id, name: u.name, qty: 1, unit: "Adet", unitPrice: f, vatRate: 20 }, ...ek], payment: { cash: [], rest: "open" } });
const alis = async (u, d, f) => { await ara(); const no = `F${++n}`; const r = await post("invoices", body(u, d, f, no)); return { id: r.id, no }; };
const duz = async (u, a, d, f) => { await ara(); const r = await api.post(`${W}/invoices/${a.id}/edit`, body(u, d, f, a.no)); if (r.status !== 200) return console.log("   RED", JSON.stringify(r.data).slice(0, 200)); };
const urun = async ad => post("stock", { name: ad, unit: "Adet", kind: "product" }); const kart = async u => { const r = await get(`stock/${u.id}`); return (r.item || r).unitPrice; };
const H = {
  "8'i 3'e (beklenen 100)": async u => { await alis(u, 5, 100); const b = await alis(u, 8, 130); await duz(u, b, 3, 130); },
  "8'i 3'e ve fiyat 140 (100)": async u => { await alis(u, 5, 100); const b = await alis(u, 8, 130); await duz(u, b, 3, 140); },
  "5'i 10'a (100)": async u => { const a = await alis(u, 5, 100); await alis(u, 8, 130); await duz(u, a, 10, 100); },
  "5'i 10'a ve fiyat 120 (120)": async u => { const a = await alis(u, 5, 100); await alis(u, 8, 130); await duz(u, a, 10, 120); },
  "elle 150, sonra 8'i 3'e (150)": async u => { await alis(u, 5, 100); const b = await alis(u, 8, 130); await ara(); const r = await get(`stock/${u.id}`); const it = r.item || r; al(await api.put(`${W}/stock/${u.id}`, { ...it, unitPrice: 150 }), "kart"); await duz(u, b, 3, 130); },
  "tek fatura, günü değişir (100)": async u => { const a = await alis(u, 5, 100); await duz(u, a, 7, 100); },
  "aynı fiyat 100/100, eskisi 130 olur (100, S-258-25)": async u => { const a = await alis(u, 5, 100); await alis(u, 8, 100); await duz(u, a, 5, 130); },
  "aynı fiyat, eskisi 9'a ve 130 (130)": async u => { const a = await alis(u, 5, 100); await alis(u, 8, 100); await duz(u, a, 9, 130); },
  "8'i 3'e, geri 8'e (130)": async u => { await alis(u, 5, 100); const b = await alis(u, 8, 130); await duz(u, b, 3, 130); await duz(u, b, 8, 130); },
};
try { for (const [ad, f] of Object.entries(H)) { const u = await urun(ad); await f(u); console.log(ad, "→", await kart(u)); } console.log("mutabakat", (await get("ledger/integrity")).ok); } catch (e) { console.log("HATA", e.message); } finally { await server.close(); }
