// neden.mjs <yeni|s253|deneme> — geri yüklenen çek / tahsilatın bağı kurulamayınca yazılan neden: geçen yıl faturası başka tahsilatla kapanmış (Devri Yenile YOK)
import { ac, devret, geciciKlasor, islemler, saat, temizle } from "./ortak.mjs";
const s = saat("2026-12-10"), kok = geciciKlasor(); const side = await ac(process.argv[2], kok, s.now), api = side.api;
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
try {
  const company = (await api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(api, company), ik = islemler(api, "sirket-001");
  const kur = async (q, ad) => { const C = await q.cari(ad); const f = await q.ok("fatura", api.post(q.w("invoices"), { kind: "sale", accountId: C, issueDate: "2026-12-01", dueDate: "2027-01-15", lines: [{ name: "Hizmet", qty: 10, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { ...bos, dueDate: "2027-01-15" } })); return { C, id: f.id }; };
  const X = { cek: await kur(p, "Çek"), nakit: await kur(p, "Nakit") }, Y = { cek: await kur(ik, "Çek"), nakit: await kur(ik, "Nakit") };
  s.gun("2027-01-05"); await devret(api, company, "2026-12-31"); s.gun("2027-01-08");
  for (const [q, L, dev] of [[p, X, 1], [ik, Y, 0]]) {
    const hedef = x => (dev ? `devir-2026-kalem-inv:${x.id}` : x.id); const adm = u => (dev ? `${u}?hofCompany=${company}` : u);
    const c = await q.ok("çek", api.post(q.w("cheques"), { direction: "in", instrument: "cheque", accountId: L.cek.C, invoiceId: hedef(L.cek), amount: "400", issueDate: "2027-01-08", dueDate: "2027-02-20", drawer: "Deneme", serialNo: "77", bank: "Ziraat" }));
    const cek = c.id || c.cheque?.id; await q.ok("çek sil", api.del(q.w(`cheques/${cek}`)));
    const t = await q.ok("tahsilat", api.post(q.w(`accounts/${L.nakit.C}/entries`), { kind: "in", amount: "400", method: "cash", date: "2027-01-08", cashForce: true, similarOk: true, invoiceId: hedef(L.nakit) }));
    const giris = t.entryId || t.entry?.id || t.id; if (process.env.DOK) console.log(JSON.stringify(t).slice(0, 300)); const yol = q.w(`accounts/${L.nakit.C}/entries/${giris}`); await q.ok("tahsilat sil", api.del(`${yol}${yol.includes("?") ? "&" : "?"}cashForce=1`));
    for (const x of [L.cek, L.nakit]) await q.kayit(x.C, "in", 1000, "2027-01-08", { invoiceId: hedef(x), cashForce: true });
    const cop = (await api.get(adm("/api/admin/trash"))).data; const L2 = cop.items || cop.rows || cop;
    for (const it of L2) { const r = await api.post(adm("/api/admin/trash/restore"), { id: it.id, cashForce: true, force: true }); console.log(dev ? "devirli" : "ikiz   ", r.status, r.data?.message || r.data?.error || ""); }
  }
} catch (e) { console.log("HATA", e.stack.slice(0, 900)); } finally { await side.kapat().catch(() => {}); temizle(kok); }
