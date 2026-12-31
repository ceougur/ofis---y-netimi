// Engeller: dönem kilidi, silinmiş cari / ürün, numara başkasında, evrak yeniden girilmiş, banka hesabı silinmiş, bağlı kayıtlar ayrı ayrı silinmiş, iki kişi, 1.000 sınırı. Program ne diyor (iletinin tamamı).
import { ac, fark, S, U, W } from "./ortak.mjs";
const yalniz = process.argv[3] || "";
const de = (ad, r) => console.log(`   ${ad}: ${r.status} ${r.code ? `[${r.code}] ` : ""}${r.error ?? r.data?.message ?? JSON.stringify(r.data).slice(0, 300)}`);
const T = {
  "KİLİT": async P => {
    const C = await P.cari("Ali"), I = await P.urun("Vida"); await P.giris(I, 50, 5, "2026-08-01"); await P.kasa("in", 9000, "2026-08-01");
    const f = await P.fatura(C, "2026-09-10", [S("Hizmet", 1, 900)]); const e = await P.kayit(C, "in", 100, "2026-09-11"); const k = await P.kart(C, "2026-09-12", 600, 2, "2026-09-20"); const t = await P.taksitTahsil((await P.kart(C, "2026-09-12", 600, 2, "2026-09-20")), 50, "2026-09-15");
    const m = await P.giris(I, 1, 5, "2026-09-13"); const ka = await P.kasa("in", 10, "2026-09-14");
    const tp = P.store.get("SELECT plan_id AS p FROM plan_entries WHERE id = ?", t).p;
    const c = (await P.ok("çek", P.api.post(`${W}cheques`, { direction: "in", instrument: "cheque", accountId: C, amount: "40", issueDate: "2026-09-15", dueDate: "2026-12-05", serialNo: "K1", bank: "Ziraat" }))).id;
    const x = { "fatura": [f.id, `invoices/${f.id}?force=1&cashForce=1`], "cari hareketi": [e, `accounts/${C}/entries/${e}?cashForce=1`], "taksit kartı": [k, `plans/${k}?cashForce=1`], "taksit tahsilatı": [t, `plans/${tp}/entries/${t}?cashForce=1`], "stok hareketi": [m, `stock/${I}/moves/${m}?force=1`], "Kasa": [ka, `cash/${ka}?cashForce=1`], "çek": [c, `cheques/${c}`] };
    for (const [ad, [, url]] of Object.entries(x)) { const r = await P.api.del(W + url); if (r.status !== 200) de(`${ad} silinemedi`, r); }
    await P.kilit("2026-09-30");
    for (const [ad, [id]] of Object.entries(x)) de(`${ad} geri yükle`, await P.geri(id));
  },
  "CARİSİ DE SİLİNMİŞ": async P => {
    for (const ad of ["fatura", "cari hareketi", "çek", "Yeni Borç kartı", "stok satışı"]) {
      const C = await P.cari(`Cari ${ad}`); let id, url;
      if (ad === "fatura") { id = (await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)])).id; url = `invoices/${id}?force=1`; }
      if (ad === "cari hareketi") { id = await P.kayit(C, "debt", 100, "2026-10-01"); url = `accounts/${C}/entries/${id}`; }
      if (ad === "çek") { id = (await P.ok("çek", P.api.post(`${W}cheques`, { direction: "in", instrument: "cheque", accountId: C, amount: "40", issueDate: "2026-10-05", dueDate: "2026-12-05", serialNo: "K1", bank: "Ziraat" }))).id; url = `cheques/${id}`; }
      if (ad === "Yeni Borç kartı") { id = await P.kart(C, "2026-10-01", 600, 2, "2026-10-20"); url = `plans/${id}?cashForce=1`; }
      if (ad === "stok satışı") { const I = await P.urun("Vida"); await P.giris(I, 9, 5, "2026-09-01"); id = await P.giris(I, 1, 5, "2026-10-01", { kind: "out", pay: "account", accountId: C }); url = `stock/${I}/moves/${id}?force=1`; }
      const r1 = await P.api.del(W + url); if (r1.status !== 200) { de(`${ad} silinemedi`, r1); continue; }
      const r2 = await P.api.del(`${W}accounts/${C}`); if (r2.status !== 200) { de(`${ad}: cari silinemedi`, r2); continue; }
      de(`${ad} geri yükle`, await P.geri(id));
    }
  },
  "NUMARA": async P => {
    const T1 = await P.cari("Tedarikçi", "supplier"), C = await P.cari("Ali");
    const a = await P.fatura(T1, "2026-10-01", [S("Kira", 1, 900)], {}, { kind: "purchase", number: "AL-1" }); await P.fsil(a.id);
    const b = await P.fatura(T1, "2026-10-02", [S("Kira", 1, 950)], {}, { kind: "purchase", number: "AL-1" }); de("alış AL-1 silindi, AL-1 yeniden girildi, geri yükle", await P.geri(a.id));
    console.log("   listede AL-1 sayısı:", P.store.get("SELECT COUNT(*) AS n FROM invoices WHERE number = 'AL-1'").n);
    const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); await P.fsil(f.id); const h = await P.fatura(C, "2026-10-03", [S("Hizmet", 1, 10)], {}, { paperNo: f.number });
    console.log("   silinen", f.number, "sonraki", h.number); de("satış, numarası başkasında", await P.geri(f.id));
    const f2 = await P.fatura(C, "2026-10-05", [S("Hizmet", 1, 900)]); await P.fatura(C, "2026-10-10", [S("Hizmet", 1, 5)]);
    await P.fsil(f2.id); de("geri yükle, arkasında yeni tarihli belge var", await P.geri(f2.id));
    const f3 = await P.fatura(C, "2026-10-12", [S("Hizmet", 1, 900)]); await P.fatura(C, "2026-10-15", [S("Hizmet", 1, 5)]); await P.fsil(f3.id);
    de("ELLE yeniden giriş kendi tarihiyle (12.10; sonra 15.10 tarihli belge var)", await P.api.post(`${W}invoices`, { kind: "sale", accountId: C, issueDate: "2026-10-12", lines: [S("Hizmet", 1, 900)], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
    const f4 = await P.fatura(C, "2026-10-20", [S("Hizmet", 1, 700)]); await P.fsil(f4.id); await P.fatura(C, "2026-10-18", [S("Hizmet", 1, 5)]); de("silindikten sonra daha eski tarihli belge kesilmiş", await P.geri(f4.id));
  },
  "ÇEK NO YENİDEN GİRİLMİŞ, ÜRÜN SİLİNMİŞ, HESAP SİLİNMİŞ": async P => {
    const C = await P.cari("Ali"); const cek = () => P.ok("çek", P.api.post(`${W}cheques`, { direction: "in", instrument: "cheque", accountId: C, amount: "40", issueDate: "2026-10-05", dueDate: "2026-12-05", serialNo: "K1", bank: "Ziraat" }));
    const c = (await cek()).id; await P.api.del(`${W}cheques/${c}`); await cek(); de("çek geri yükle, aynı no yeniden girilmiş", await P.geri(c));
    const I = await P.urun("Vida"); const m = await P.giris(I, 5, 5, "2026-10-01"); const f = await P.fatura(C, "2026-10-02", [U(I, 1, 50)]); await P.api.del(`${W}stock/${I}/moves/${m}?force=1`); await P.fsil(f.id);
    const r = await P.api.del(`${W}stock/${I}?force=1`); de("ürün sil", r); de("stok hareketi geri yükle, ürünü silinmiş", await P.geri(m)); de("fatura geri yükle, ürünü silinmiş", await P.geri(f.id));
    await P.urun("Vida"); de("ürün geri yükle, aynı adla yenisi açılmış", await P.geri(I));
    const h = await P.ok("hesap", P.api.post(`${W}bank/accounts`, { bankName: "Örnek", name: "Ana", kind: "demand", currency: "TRY" })); const B = h.id ?? h.account?.id;
    const e = await P.kayit(C, "in", 20, "2026-10-08", { method: "bank", bankAccountId: B }); console.log("   bağ:", P.store.get("SELECT fin_ref AS r FROM account_entries WHERE id = ?", e).r ? "hesaba bağlı" : "bağsız");
    await P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1&negativeOk=1`); de("banka hesabı sil", await P.api.del(`${W}bank/accounts/${B}`)); de("havale tahsilatı geri yükle, hesabı silinmiş", await P.geri(e));
    console.log("   Silinenler'de banka hesabı:", (await P.copler()).some(x => /hesap/i.test(x.kindLabel)) ? "var" : "yok");
  },
  "BAĞLI KAYITLAR": async P => {
    const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 700)]); await P.fatura(C, "2026-10-03", [S("Hizmet", 1, 500)]); const e = await P.kayit(C, "in", 300, "2026-10-10", { invoiceId: f.id });
    const once = await P.oku(); await P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`); await P.fsil(f.id);
    de("önce tahsilat geri yükle (faturası silinmiş)", await P.geri(e)); de("sonra fatura", await P.geri(f.id)); console.log("   fark:\n      " + fark(once, await P.oku()).join("\n      ").slice(0, 1800));
    const k = await P.kart(C, "2026-10-12", 100, 2, "2026-10-20"); const t = await P.taksitTahsil(k, 50, "2026-10-20"); await P.api.del(`${W}plans/${k}/entries/${t}?cashForce=1`); await P.api.del(`${W}plans/${k}?cashForce=1`); de("taksit tahsilatı, kartı silinmiş", await P.geri(t));
  },
  "İKİ KİŞİ AYNI ANDA": async P => {
    const C = await P.cari("Ali"); const f = await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 700)]); const e = await P.kayit(C, "in", 300, "2026-10-10"); await P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`); await P.fsil(f.id);
    for (const [ad, id] of [["tahsilat", e], ["fatura", f.id]]) { const c = await P.cop(id); const r = await Promise.all([1, 2].map(() => P.api.post("/api/admin/trash/restore", { id: c.id, cashForce: true }))); r.forEach((x, i) => de(`${ad} istek ${i + 1}`, x)); }
    console.log("   satır sayısı:", P.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE id = ?", e).n, P.store.get("SELECT COUNT(*) AS n FROM invoices WHERE id = ?", f.id).n);
  },
  "12 FATURA BİRLİKTE + 1.000 SINIRI": async P => {
    const C = await P.cari("Ali"); const ids = []; for (let i = 0; i < 12; i++) ids.push((await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 100 + i)])).id);
    const r = await P.ok("toplu", P.api.post(`${W}invoices/bulk-delete`, { ids, reason: "Deneme", force: true })); const l = await P.copler();
    console.log(`   silinen ${r.deleted}, Silinenler'de satır ${l.filter(x => x.kind === "invoice").length}, birlikte silindi bilgisi satırda: ${l.some(x => x.batch) ? "var" : "yok"}, işlem geçmişinde grup ${P.store.get("SELECT COUNT(DISTINCT json_extract(payload_json,'$.batch.id')) AS n FROM audit_events WHERE type = 'invoice.deleted'").n}`);
    P.s.gun("2026-11-21");
    for (let i = 0; i < 1000; i++) { const x = await P.ok("not", P.api.post(`${W}cases/K${i % 9}/notes`, { note: `n${i}`, caseTitle: "x" })); const id = x.id ?? P.store.get("SELECT id FROM notes ORDER BY rowid DESC LIMIT 1").id; await P.ok("not sil", P.api.del(`${W}notes/${id}`)); }
    const l2 = await P.copler(); console.log(`   sonra 1.000 not silindi → listede satır ${l2.length}, faturalardan görünen ${l2.filter(x => x.kind === "invoice").length}, veri dosyasında duran fatura ${P.store.get("SELECT COUNT(*) AS n FROM trash WHERE kind = 'invoice' AND restored_at IS NULL").n}`);
  },
  "PERSONEL, POS, MAHSUP": async P => {
    const p = await P.ok("personel", P.api.post(`${W}staff`, { fullName: "Uydurma Çalışan", phone: "0500 111 22 33" })); de("personel sil", await P.api.del(`${W}staff/${p.id}`)); console.log("   Silinenler'de personel:", (await P.cop(p.id)) ? "var" : "yok", "· tabloda", P.store.get("SELECT COUNT(*) AS n FROM staff_members").n);
    const C = await P.cari("Hem Müşteri Hem Tedarikçi", "both"); const f = await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 700)]); const a = await P.fatura(C, "2026-10-03", [S("Kira", 1, 500)], {}, { kind: "purchase", number: "AL-9" });
    const x = await P.ok("mahsup", P.api.post(`${W}invoices/${f.id}/offsets`, { counterType: "invoice", counterId: a.id, amount: "500", date: "2026-10-05" })); const o = P.store.get("SELECT id FROM invoice_offsets").id; de("mahsup kaldır", await P.api.del(`${W}invoices/${f.id}/offsets/${o}`)); console.log("   Silinenler'de mahsup:", (await P.cop(o)) ? "var" : "yok");
  },
};
for (const [ad, k] of Object.entries(T)) { if (yalniz && !ad.includes(yalniz)) continue; const P = await ac(); console.log(`## ${ad}`); try { await k(P); } catch (e) { console.log("   HATA", e.message.slice(0, 700)); } await P.kapat(); }
process.exit(0);
