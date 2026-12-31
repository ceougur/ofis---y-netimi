// Her kayıt türü: kur → oku → sil → oku → Geri Yükle → oku; ilk ve son okuma aynı mı?
import { ac, fark, S, U, W } from "./ortak.mjs";
const yalniz = process.argv[3] || "";
const T = {
  "cari (hareketsiz)": async P => { const C = await P.cari("Boş Cari"); return { sil: () => P.api.del(`${W}accounts/${C}`), id: C }; },
  "tahsilat (nakit, bağsız)": async P => { const C = await P.cari("Ali"); await P.kayit(C, "debt", 1000, "2026-10-01"); const e = await P.kayit(C, "in", 400, "2026-10-10"); return { sil: () => P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`), id: e }; },
  "tahsilat (Kapatılacak Fatura bağlı)": async P => { const C = await P.cari("Ali"); await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 500)]); const f = await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 700)]); const e = await P.kayit(C, "in", 300, "2026-10-10", { invoiceId: f.id }); return { sil: () => P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`), id: e }; },
  "ödeme": async P => { const C = await P.cari("Tedarikçi", "supplier"); await P.kasa("in", 5000, "2026-09-01"); await P.kayit(C, "credit", 1000, "2026-10-01"); const e = await P.kayit(C, "out", 400, "2026-10-10"); return { sil: () => P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`), id: e }; },
  "Borç Yaz (içinde kart)": async P => { const C = await P.cari("Ali"); const e = await P.kayit(C, "debt", 900, "2026-10-01"); await P.kart(C, "2026-10-02", 900, 3, "2026-10-15", true); return { sil: () => P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`), id: e }; },
  "Alacak Yaz": async P => { const C = await P.cari("Ali"); await P.kayit(C, "debt", 900, "2026-10-01"); const e = await P.kayit(C, "credit", 200, "2026-10-05"); return { sil: () => P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`), id: e }; },
  "Yeni Borç kartı (tahsilatlı)": async P => { const C = await P.cari("Ali"); const k = await P.kart(C, "2026-10-01", 900, 3, "2026-10-15"); await P.taksitTahsil(k, 300, "2026-10-15"); return { sil: () => P.api.del(`${W}plans/${k}?cashForce=1`), id: k }; },
  "Mevcut Borç kartı (tahsilatsız)": async P => { const C = await P.cari("Ali"); await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); const k = await P.kart(C, "2026-10-02", 900, 3, "2026-10-15", true); return { sil: () => P.api.del(`${W}plans/${k}?cashForce=1`), id: k }; },
  "Mevcut Borç kartı (cariden 300 alınmış; A35)": async P => { const C = await P.cari("Ali"); await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); const k = await P.kart(C, "2026-10-02", 900, 3, "2026-10-15", true); await P.kayit(C, "in", 300, "2026-10-20"); return { sil: () => P.api.del(`${W}plans/${k}?cashForce=1`), id: k }; },
  "taksit tahsilatı": async P => { const C = await P.cari("Ali"); const k = await P.kart(C, "2026-10-01", 900, 3, "2026-10-15"); const e = await P.taksitTahsil(k, 300, "2026-10-15"); return { sil: () => P.api.del(`${W}plans/${k}/entries/${e}?cashForce=1`), id: e }; },
  "tek taksit": async P => { const C = await P.cari("Ali"); const k = await P.kart(C, "2026-10-01", 900, 3, "2026-10-15"); const i = P.store.get("SELECT id FROM plan_items WHERE plan_id = ? ORDER BY seq DESC LIMIT 1", k).id; return { sil: () => P.api.del(`${W}plans/${k}/items/${i}`), id: i }; },
  "taksit grubu": async P => { const g = await P.ok("grup", P.api.post(`${W}plans/groups`, { name: "Grup A" })); const id = P.store.get("SELECT id FROM plan_groups LIMIT 1").id; return { sil: () => P.api.del(`${W}plans/groups/${id}`), id }; },
  "Kasa hareketi": async P => { const e = await P.kasa("in", 500, "2026-10-01"); return { sil: () => P.api.del(`${W}cash/${e}?cashForce=1`), id: e }; },
  "çek (bağsız)": async P => { const C = await P.cari("Ali"); await P.kayit(C, "debt", 900, "2026-10-01"); const c = await P.ok("çek", P.api.post(`${W}cheques`, { direction: "in", instrument: "cheque", accountId: C, amount: "400", issueDate: "2026-10-05", dueDate: "2026-12-05", serialNo: "C1", bank: "Ziraat" })); return { sil: () => P.api.del(`${W}cheques/${c.id}`), id: c.id }; },
  "stok ürünü (hareketli)": async P => { const I = await P.urun("Vida"); await P.giris(I, 10, 5, "2026-10-01"); return { sil: () => P.api.del(`${W}stock/${I}?force=1`), id: I }; },
  "stok girişi": async P => { const I = await P.urun("Vida"); await P.giris(I, 10, 5, "2026-10-01"); const m = await P.giris(I, 10, 7, "2026-10-05"); return { sil: () => P.api.del(`${W}stock/${I}/moves/${m}?cashForce=1&force=1`), id: m }; },
  "stok satışı (cariye)": async P => { const C = await P.cari("Ali"); const I = await P.urun("Vida"); await P.giris(I, 10, 5, "2026-10-01"); const m = await P.giris(I, 4, 10, "2026-10-05", { kind: "out", pay: "account", accountId: C }); return { sil: () => P.api.del(`${W}stock/${I}/moves/${m}?cashForce=1&force=1`), id: m }; },
  "şüpheli alacak": async P => { const C = await P.cari("Ali"); await P.kayit(C, "debt", 900, "2026-10-01"); await P.ok("ş", P.api.post(`${W}accounts/${C}/doubtful`, { amount: "500", date: "2026-10-10", reason: "other" })); const d = P.store.get("SELECT id FROM doubtful_receivables").id; return { sil: () => P.api.del(`${W}accounts/${C}/doubtful/${d}`), id: d }; },
  "taslak fatura": async P => { const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)], {}, { status: "draft" }); return { sil: () => P.api.del(`${W}invoices/${f.id}`), id: f.id }; },
  "FATURA açık hesap": async P => { const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); return { f }; },
  "FATURA peşin + stok": async P => { const C = await P.cari("Ali"); const I = await P.urun("Vida"); await P.giris(I, 10, 5, "2026-09-01"); const f = await P.fatura(C, "2026-10-01", [U(I, 4, 100, { vatRate: 20 })], { cash: [{ amount: 480, method: "cash" }] }); return { f }; },
  "FATURA taksitli": async P => { const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)], { rest: "installments", installments: { count: 3, firstDue: "2026-10-15", everyMonths: 1 } }); return { f }; },
  "FATURA çekli": async P => { const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)], { cheques: [{ instrument: "cheque", amount: 400, dueDate: "2026-12-01", serialNo: "F1", bank: "Ziraat" }] }); return { f }; },
  "FATURA alış (ürün fiyatı)": async P => { const C = await P.cari("Tedarikçi", "supplier"); const I = await P.urun("Vida"); await P.giris(I, 10, 5, "2026-09-01"); const f = await P.fatura(C, "2026-10-01", [U(I, 10, 8, { vatRate: 20 })], {}, { kind: "purchase", number: "AL-1" }); return { f }; },
  "FATURA bağlı tahsilatlı": async P => { const C = await P.cari("Ali"); await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 500)]); const f = await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 700)]); await P.kayit(C, "in", 300, "2026-10-10", { invoiceId: f.id }); return { f }; },
  "FATURA satıştan iade": async P => { const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 3, 300)]); const o = await P.ok("oku", P.api.get(`${W}invoices/${f.id}`)); const r = await P.fatura(C, "2026-10-05", [{ ...S("Hizmet", 1, 300), originLineId: o.lines[0].id }], {}, { kind: "sale_return", originalId: f.id }); return { f: r }; },
};
let n = 0, ayni = 0;
for (const [ad, kur] of Object.entries(T)) {
  if (yalniz && !yalniz.split("|").some(y => ad.includes(y))) continue;
  const P = await ac(); n++;
  try {
    const x = await kur(P); if (x.f) { x.id = x.f.id; x.sil = () => P.api.del(`${W}invoices/${x.f.id}?force=1&cashForce=1&reason=Deneme`); }
    P.s.gun("2026-11-21");
    const once = await P.oku(); const d = await x.sil();
    if (d.status !== 200) { console.log(`## ${ad}\n   SİLME ${d.status} ${d.error ?? JSON.stringify(d.data).slice(0, 300)}`); continue; }
    const silik = await P.oku(); const c = await P.cop(x.id); const r = await P.geri(x.id);
    const sonra = await P.oku(); const f = fark(once, sonra);
    console.log(`## ${ad}\n   silme sırasında değişen: ${fark(once, silik).length} sayı · Silinenler: ${c ? `"${c.title}" — ${c.note}` : "SATIR YOK"}\n   Geri Yükle: ${r.status} ${r.data?.message ?? r.error ?? ""}\n   ${f.length ? `FARKLI (${f.length}):\n      ${f.map(l => l.slice(0, 420)).join("\n      ")}` : "AYNI"}`);
    if (!f.length) ayni++;
  } catch (e) { console.log(`## ${ad}\n   HATA ${e.message.slice(0, 600)}`); }
  await P.kapat();
}
console.log(`TOPLAM ${n} tür, silmeden önceki hâliyle aynı ${ayni}`);
process.exit(0);
