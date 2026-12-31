// 1-k1 :93 — 205 taslak seçilip silinir; sunucu yalnız ilk 200'ü işler
const { startTestServer, loginAdmin } = await import(`${process.argv[2]}/test/helpers.mjs`);
const s = await startTestServer({}); const lg = await loginAdmin(s); const api = lg?.post ? lg : (s.client || lg); const W = "/api/workspace";
const must = async (ad, q) => { const r = await q; if (r.status !== 200) throw new Error(ad + JSON.stringify(r.data).slice(0, 300)); return r.data.data ?? r.data; };
const c = (await must("cari", api.post(`${W}/accounts`, { name: "Deneme Ltd", type: "customer" }))).id;
const ids = []; for (let i = 0; i < 205; i++) ids.push((await must("taslak", api.post(`${W}/invoices`, { kind: "sale", status: "draft", accountId: c, issueDate: new Date().toISOString().slice(0, 10), lines: [{ name: "Mal", qty: 1, unitPrice: 10 + i, vatRate: 20 }] }))).id);
const r = await must("sil", api.post(`${W}/invoices/bulk-delete`, { ids, force: true, reason: "Deneme", typedCount: 205 }));
console.log("seçilen", ids.length, "| yanıt silinen", r.deleted, "başarısız", r.failed, "sonuç satırı", r.results.length, "| kalan", (await must("liste", api.get(`${W}/invoices?limit=500`))).total, "| yanıtta kalan bilgisi:", Object.keys(r).join(","));
process.exit(0);
