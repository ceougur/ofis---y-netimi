// ÖNERİ SÜZGECİ denemesi (ana oturum): aynı günlük iş 2.5.4'ün yayındaki koduyla ve verilen ağaçla AYNI sırayla yürütülür; her adımın yanıtı ve sayıları satır satır yazılır.
// Kullanım: node adim.mjs <ağaç> <sürüm: v2.5.4 | guncel>   · çıktı: "iş | adım | sonuç" (karşılaştırma karsilastir.mjs'de)
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";

const kok = path.resolve(process.argv[2]);
const surum = process.argv[3];
const secim = (process.argv[4] || "").split(",").filter(Boolean);
const { bootVersion } = await import(pathToFileURL(path.join(kok, "test/guvenilirlik/surumler.mjs")).href);
const W = "/api/workspace";
const TAX = `${W}/tax`;
const dir = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "suzgec-"));
let gun = "2026-11-02";
let sn = 0;
const now = () => { sn += 3; return new Date(new Date(`${gun}T09:00:00Z`).getTime() + sn * 1000); };
const app = await bootVersion(surum, { dataDir: path.join(dir, "v"), backupDir: path.join(dir, "y"), now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = await app.login();
let is = "";
const yaz = (adim, sonuc) => console.log(`${is} | ${adim} | ${typeof sonuc === "string" ? sonuc : JSON.stringify(sonuc)}`);
const kisa = r => (r.status === 200 || r.status === 201 ? "OK" : `${r.status} ${r.data?.code || ""} — ${String(r.data?.error || r.data?.message || JSON.stringify(r.data)).slice(0, 420)}`);
const dene = async (adim, p, { sessiz = false } = {}) => { const r = await p; if (!sessiz || !(r.status === 200 || r.status === 201)) yaz(adim, kisa(r)); return r; };
const para = n => (n === undefined || n === null ? "yok" : Number(n).toFixed(2));
let sayac = 0;
const cari = async (name, type = "customer") => (await dene("cari", api.post(`${W}/accounts`, { name: `${name} ${(sayac += 1)}`, type, registeredOn: "2026-01-02" }), { sessiz: true })).data.id;
const satis = async (accountId, tutar, ek = {}, adim = "satış") => (await dene(adim, api.post(`${W}/invoices`, { scenario: "service_sale", accountId, issueDate: gun, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" }, ...ek }), { sessiz: true })).data;
const alis = async (accountId, number, tutar, ek = {}, adim = "alış", sessiz = true) => (await dene(adim, api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId, number, issueDate: gun, pricesIncludeVat: false, lines: [{ name: "Gider", qty: 1, unitPrice: tutar, vatRate: 0, expenseCode: "other" }], payment: { rest: "open" }, ...ek }), { sessiz })).data;
const hareket = (id, kind, tutar, ek = {}) => api.post(`${W}/accounts/${id}/entries`, { kind, amount: String(tutar), date: gun, method: "cash", similarOk: true, cashForce: true, ...ek });
const bakiye = async id => para((await api.get(`${W}/accounts/${id}`)).data?.totals?.balance);
const fatura = async id => (await api.get(`${W}/invoices/${id}`)).data;
const acik = async id => para((await fatura(id))?.open);
const kart = async planId => { const r = (await api.get(`${W}/plans/${planId}`)).data; const items = r.items || r.plan?.items || []; return items.map(i => `${i.dueDate || i.due}:${para(i.amount)}${i.paid ? `(ödenen ${para(i.paid)})` : ""}${i.note ? `[${i.note}]` : ""}`).join(" · "); };
const govde = (doc, ek = {}) => ({
  scenario: doc.scenario, accountId: doc.accountId, issueDate: doc.issueDate, number: doc.number, pricesIncludeVat: doc.pricesIncludeVat, note: doc.note,
  ...(doc.originalId ? { originalId: doc.originalId } : {}),
  lines: doc.lines.map(line => ({ itemId: line.itemId, name: line.name, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: line.vatRate, ...(line.originLineId ? { originLineId: line.originLineId } : {}), ...(line.expenseCode ? { expenseCode: line.expenseCode } : {}) })),
  payment: { cash: doc.payment.cash || [], cheques: doc.payment.cheques || [], endorse: doc.payment.endorse || [], rest: doc.payment.installments ? "installments" : "open", dueDate: doc.dueDate, ...(doc.payment.installments ? { installments: doc.payment.installments } : {}) },
  ...ek,
});
const duzelt = async (id, degis, adim) => { const doc = await fatura(id); const g = govde(doc); degis(g, doc); return dene(adim, api.post(`${W}/invoices/${id}/edit`, { ...g, cashForce: true })); };
const kasa = async () => para((await api.get(`${W}/cash`)).data?.totals?.balance);
const kdv = async ay => { const r = (await api.get(`${W}/report-center/kdv-ozeti?preset=custom&from=${ay}-01&to=${ay}-28`)).data; return JSON.stringify(r).length > 40 ? (r.groups || r.rows || []) : r; };

const isler = {
  // --- Fatura iptali / silme --------------------------------------------------------------------------------------------------------------------
  async "alis-iptal-ayni-numara"() {
    const t = await cari("Tedarikçi", "supplier");
    const f = await alis(t, "A-100", 1000);
    await dene("iptal", api.post(`${W}/invoices/${f.id}/cancel`, { reason: "Tutar yanlış", cashForce: true }));
    const y = await alis(t, "A-100", 1200, {}, "aynı numarayla doğrusu", false);
    yaz("bakiye", await bakiye(t));
    if (y?.id) yaz("yeni faturanın açığı", await acik(y.id));
  },
  async "alis-sil-ayni-numara"() {
    const t = await cari("Tedarikçi", "supplier");
    const f = await alis(t, "B-100", 1000);
    await dene("sil", api.del(`${W}/invoices/${f.id}`));
    await alis(t, "B-100", 1200, {}, "aynı numarayla doğrusu", false);
    yaz("bakiye", await bakiye(t));
  },
  async "satis-iptal-sonra-sil"() {
    const c = await cari("Müşteri");
    const f = await satis(c, 1000);
    await dene("iptal", api.post(`${W}/invoices/${f.id}/cancel`, { reason: "Müşteri vazgeçti", cashForce: true }));
    yaz("bakiye", await bakiye(c));
    await dene("sil", api.del(`${W}/invoices/${f.id}`));
    const liste = (await api.get(`${W}/invoices?kind=sale&status=cancelled`)).data;
    yaz("iptal edilenlerde duruyor mu", (liste.invoices || []).some(r => r.id === f.id));
  },
  async "satis-pesinli-iptal"() {
    const c = await cari("Müşteri");
    const once = await kasa();
    const f = await satis(c, 1000, { payment: { cash: [{ amount: 400, method: "cash" }], rest: "open" } });
    yaz("bakiye (400 peşin)", await bakiye(c));
    await dene("iptal", api.post(`${W}/invoices/${f.id}/cancel`, { reason: "x", cashForce: true }));
    yaz("bakiye", await bakiye(c));
    yaz("kasa farkı", para(Number(await kasa()) - Number(once)));
  },
  async "satis-tahsilatli-iptal"() {
    for (const [ad, t] of [["eksik", 600], ["tam", 1000], ["fazla", 1300]]) {
      const c = await cari("Müşteri");
      const f = await satis(c, 1000);
      await dene(`${ad} tahsilat`, hareket(c, "in", t, { invoiceId: f.id }));
      yaz(`${ad}: bakiye`, await bakiye(c));
      await dene(`${ad}: iptal`, api.post(`${W}/invoices/${f.id}/cancel`, { reason: "x", cashForce: true }));
      yaz(`${ad}: iptalden sonra bakiye`, await bakiye(c));
      const y = await satis(c, 1500);
      yaz(`${ad}: sonraki 1.500'lük faturanın açığı`, await acik(y.id));
    }
  },
  // --- Taksitli fatura ---------------------------------------------------------------------------------------------------------------------------
  async "taksitli-duzelt"() {
    for (const [ad, odenen] of [["ödemesiz", 0], ["eksik", 100], ["tam", 300], ["fazla", 350], ["hepsi", 900], ["borçtan çok", 1000]]) {
      for (const [yon, yeni] of [["artar", 960], ["azalır", 840]]) {
        const c = await cari("Taksitli");
        const f = await satis(c, 900, { payment: { rest: "installments", installments: { count: 3, firstDue: "2026-12-02", everyMonths: 1 } } });
        const d = await fatura(f.id);
        if (odenen) await dene(`${ad}: tahsilat`, hareket(c, "in", odenen), { sessiz: true });
        await duzelt(f.id, g => { g.lines[0].unitPrice = yeni; }, `${ad} / ${yon}: 900 → ${yeni}`);
        const s = await fatura(f.id);
        yaz(`${ad} / ${yon}: taksitler`, s.planId ? await kart(s.planId) : "kart yok");
        yaz(`${ad} / ${yon}: bakiye · açık`, `${await bakiye(c)} · ${para(s.open)}`);
        if (!d.planId) yaz("uyarı", "kart kurulmadı");
      }
    }
  },
  async "taksitli-elle-vade"() {
    for (const [ad, odenen] of [["ödemesiz", 0], ["eksik", 100], ["tam", 300], ["fazla", 350]]) {
      for (const yeni of [960, 840, 250]) {
        const c = await cari("Söz Veren");
        const f = await satis(c, 900, { payment: { rest: "installments", installments: { count: 3, firstDue: "2026-12-02", everyMonths: 1 } } });
        const d = await fatura(f.id);
        const p = (await api.get(`${W}/plans/${d.planId}`)).data; const items = p.items || p.plan?.items || [];
        await dene("taksit düzelt", api.put(`${W}/plans/${d.planId}/items/${items[1].id}`, { dueDate: "2027-01-25", amount: "300", note: "söz verdi" }), { sessiz: true });
        if (odenen) await dene(`${ad}: tahsilat`, hareket(c, "in", odenen), { sessiz: true });
        await duzelt(f.id, g => { g.lines[0].unitPrice = yeni; }, `${ad}: 900 → ${yeni}`);
        let s = await fatura(f.id);
        yaz(`${ad} → ${yeni}: taksitler`, s.planId ? await kart(s.planId) : "kart yok");
        yaz(`${ad} → ${yeni}: bakiye · açık`, `${await bakiye(c)} · ${para(s.open)}`);
        if (yeni === 250) { await duzelt(f.id, g => { g.lines[0].unitPrice = 900; }, `${ad}: 250 → 900`); s = await fatura(f.id); yaz(`${ad} → 900 geri: taksitler`, s.planId ? await kart(s.planId) : "kart yok"); }
      }
    }
  },
  async "taksitli-iadeli"() {
    const c = await cari("İadeli");
    const f = await satis(c, 900, { lines: [{ name: "Hizmet", qty: 9, unitPrice: 100, vatRate: 0 }], payment: { rest: "installments", installments: { count: 3, firstDue: "2026-12-02", everyMonths: 1 } } });
    const d = await fatura(f.id);
    const i = (await dene("iade 200", api.post(`${W}/invoices`, { kind: "sale_return", accountId: c, originalId: f.id, issueDate: gun, lines: [{ originLineId: d.lines[0].id, qty: 2 }], payment: {} }))).data;
    yaz("iadeden sonra taksitler", await kart(d.planId));
    if (i?.id) { await duzelt(i.id, g => { g.note = "Açıklama düzeltildi"; }, "iadenin yalnız açıklaması"); yaz("taksitler", await kart((await fatura(f.id)).planId)); yaz("bakiye", await bakiye(c)); }
    await duzelt(f.id, g => { g.lines[0].unitPrice = 110; }, "iadeli faturanın fiyatı 100 → 110");
    yaz("taksitler", (await fatura(f.id)).planId ? await kart((await fatura(f.id)).planId) : "yok"); yaz("bakiye", await bakiye(c));
  },
  // --- Mahsup ve aynı gün iki fatura --------------------------------------------------------------------------------------------------------------
  async "mahsuplu-fatura"() {
    const c = await cari("İki Yönlü"); const o = await cari("Öbür");
    const f = await satis(c, 1000); const a = await alis(c, "M-1", 400);
    await dene("mahsup 400", api.post(`${W}/invoices/${f.id}/offsets`, { counterType: "invoice", counterId: a.id, amount: "400", date: gun }));
    await duzelt(f.id, g => { g.lines[0].unitPrice = 700; }, "tutar 700 (mahsubun üstünde)");
    await duzelt(f.id, g => { g.lines[0].unitPrice = 300; }, "tutar 300 (mahsubun altında)");
    yaz("bakiye · açık", `${await bakiye(c)} · ${await acik(f.id)}`);
    await duzelt(f.id, g => { g.accountId = o; }, "cari değiştir");
    yaz("bakiye eski / yeni cari", `${await bakiye(c)} / ${await bakiye(o)}`);
    await dene("mahsuplu faturayı sil", api.del(`${W}/invoices/${f.id}`));
    await dene("mahsuplu faturayı iptal et", api.post(`${W}/invoices/${f.id}/cancel`, { reason: "x" }));
    yaz("bakiye", await bakiye(c));
  },
  async "ayni-gun-iki-fatura"() {
    for (const [ad, t] of [["eksik", 900], ["tam", 1200], ["fazla", 1500], ["hepsinden çok", 4000]]) {
      const c = await cari("Aynı Gün");
      const a = await satis(c, 1200); const b = await satis(c, 2400);
      await dene(`${ad}: tahsilat`, hareket(c, "in", t), { sessiz: true });
      yaz(`${ad}: açıklar`, `${await acik(a.id)} / ${await acik(b.id)}`);
      await duzelt(a.id, g => { g.note = "Not"; }, `${ad}: ilk faturanın notu düzeltilir`);
      yaz(`${ad}: açıklar (düzeltmeden sonra)`, `${await acik(a.id)} / ${await acik(b.id)}`);
      yaz(`${ad}: bakiye`, await bakiye(c));
    }
  },
  // --- Gider Ödemesi (kutusuz: bugünkü yol) ---------------------------------------------------------------------------------------------------------
  async "tedarikciye-avans"() {
    for (const [ad, borc, od] of [["borç yok", 0, 5000], ["borçtan az", 3000, 2000], ["borç kadar", 3000, 3000], ["borçtan çok", 3000, 12000]]) {
      const t = await cari("Tedarikçi", "supplier");
      if (borc) await alis(t, `T-${sayac}`, borc);
      await dene(`${ad}: ödeme ${od} (kutusuz)`, hareket(t, "out", od));
      yaz(`${ad}: bakiye`, await bakiye(t));
      const y = await alis(t, `TS-${sayac}`, 12000);
      yaz(`${ad}: sonra gelen 12.000'lik alışın açığı · bakiye`, `${await acik(y.id)} · ${await bakiye(t)}`);
      const v = (await api.get(`${W}/overview/vade-takip?preset=open`)).data?.rows?.filter(r => r.source === "account" && r.ref?.id === t) || [];
      yaz(`${ad}: Vade Takip`, v.map(r => `${r.kindLabel || r.kind || r.typeLabel || ""}:${para(r.amount ?? r.open ?? r.left)}`).join(" · ") || "yok");
    }
    const t = await cari("Avanslı", "supplier");
    await dene("avans 5.000", hareket(t, "out", 5000), { sessiz: true });
    const v = (await api.get(`${W}/overview/vade-takip?preset=open`)).data?.rows?.filter(r => r.source === "account" && r.ref?.id === t) || [];
    yaz("yalnız avans: Vade Takip", v.map(r => JSON.stringify(r).slice(0, 260)).join(" · ") || "yok");
  },
  // --- Alacak Yaz / Değersiz -------------------------------------------------------------------------------------------------------------------
  async "alacak-yaz"() {
    for (const [ad, t] of [["eksik", 200], ["tam", 1000], ["fazla", 1300]]) {
      const c = await cari("İndirimli"); const f = await satis(c, 1000);
      await dene(`${ad}: Alacak Yaz ${t}`, hareket(c, "credit", t));
      yaz(`${ad}: bakiye · fatura açığı`, `${await bakiye(c)} · ${await acik(f.id)}`);
    }
    const c = await cari("Davalık"); await satis(c, 1000);
    const s = (await dene("Şüpheliye Al 1.000", api.post(`${W}/accounts/${c}/doubtful`, { amount: "1000", date: gun, reason: "lawsuit" }))).data;
    await dene("Alacak Yaz 200 (davalık)", hareket(c, "credit", 200)); yaz("bakiye", await bakiye(c));
    await dene("Değersiz Alacak Yaz 800", api.post(`${W}/accounts/${c}/doubtful/${s.record?.id}/write-off`, { amount: "800", date: gun })); yaz("bakiye", await bakiye(c));
    await dene("Değersizden sonra Alacak Yaz 100", hareket(c, "credit", 100)); yaz("bakiye", await bakiye(c));
    await dene("Değersizden sonra tahsilat 100", hareket(c, "in", 100)); yaz("bakiye", await bakiye(c));
  },
  // --- Çek ---------------------------------------------------------------------------------------------------------------------------------------
  async "cek-numarasi"() {
    const c = await cari("Çekli"); const f = await satis(c, 1000);
    const k = (await dene("çek 600", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", serialNo: "111", bank: "Akbank", accountId: c, amount: "600", issueDate: gun, dueDate: "2027-01-10", invoiceId: f.id }))).data;
    await dene("çekin numarası ve vadesi düzeltilir", api.put(`${W}/cheques/${k.id}`, { direction: "in", instrument: "cheque", serialNo: "222", bank: "Garanti", accountId: c, amount: "600", issueDate: gun, dueDate: "2027-02-10", invoiceId: f.id }));
    const r = (await api.get(`${W}/accounts/${c}`)).data; yaz("ekstre yazıları", (r.ledger || []).map(l => `${l.label}|${l.note || ""}`).join(" · ")); yaz("bakiye · açık", `${await bakiye(c)} · ${await acik(f.id)}`);
    await dene("vadesiz çekli satış", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: c, issueDate: gun, lines: [{ name: "Hizmet", qty: 1, unitPrice: 500, vatRate: 0 }], payment: { cheques: [{ instrument: "cheque", serialNo: "9", bank: "Akbank", amount: 500, dueDate: "" }], rest: "open" } }));
  },
  async "mahsuplu-ay"() {
    gun = "2026-11-10";
    const t = await cari("KDV Tedarikçisi", "supplier"); const cs = []; const fs = [];
    for (let i = 0; i < 4; i += 1) { const c = await cari("KDV Müşterisi"); cs.push(c); fs.push(await satis(c, 1000, { lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, vatRate: 20 }] })); }
    await alis(t, "K-1", 400, { lines: [{ name: "Gider", qty: 1, unitPrice: 400, vatRate: 20, expenseCode: "other" }] });
    const mizan = async ad => { const m = (await api.get(`${W}/ledger`)).data?.trial?.accounts || []; yaz(`${ad}: mizan`, m.filter(r => ["120", "391", "191", "190", "360", "600", "610"].includes(r.code)).map(r => `${r.code}:${para(r.balance)}`).join(" ")); };
    gun = "2026-12-03";
    await dene("Kasım mahsubu", api.post(`${TAX}/vat-offset`, { month: "2026-11" })); await mizan("mahsuptan sonra");
    await dene("Kasım faturasını sil", api.del(`${W}/invoices/${fs[0].id}`)); await mizan("silden sonra");
    await duzelt(fs[1].id, g => { g.lines[0].unitPrice = 900; }, "Kasım faturasının tutarı 1.000 → 900"); await mizan("düzenleden sonra");
    await duzelt(fs[2].id, g => { g.note = "Not"; }, "Kasım faturasının yalnız notu");
    await dene("Kasım faturasını Aralık'ta iptal et", api.post(`${W}/invoices/${fs[3].id}/cancel`, { reason: "x", cashForce: true })); await mizan("iptalden sonra");
    for (const [i, c] of cs.entries()) yaz(`bakiye ${i + 1}`, await bakiye(c));
    const v = (await api.get(`${TAX}/vat-offset?month=2026-11`)).data; yaz("Kasım mahsubunun hâli", JSON.stringify(v).slice(0, 300));
    const v2 = (await api.get(`${TAX}/vat-offset?month=2026-12`)).data; yaz("Aralık mahsubu ön izleme", JSON.stringify(v2).slice(0, 300));
  },
  // --- Kim aldı: faturayı Ayşe keser, Mehmet Düzenle ile peşin ekler ---------------------------------------------------------------------------------
  async "kim-aldi"() {
    gun = "2026-12-05";
    const kisi = async (username, name) => { await dene(`kullanıcı ${name}`, api.post("/api/admin/users", { username, name, role: "admin", password: "Personel-2026!", mustChangePassword: false }), { sessiz: true }); return app.login(username, "Personel-2026!"); };
    const ayse = await kisi("ayse", "Ayşe"); const mehmet = await kisi("mehmet", "Mehmet");
    const c = await cari("Kim Aldı");
    const f = (await ayse.post(`${W}/invoices`, { scenario: "service_sale", accountId: c, issueDate: gun, lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, vatRate: 0 }], payment: { cash: [{ amount: 100, method: "cash" }], rest: "open" } })).data;
    gun = "2026-12-06";
    const g = govde((await mehmet.get(`${W}/invoices/${f.id}`)).data); g.payment.cash = [...g.payment.cash, { amount: 400, method: "cash" }];
    yaz("Mehmet 400 peşin ekler", kisa(await mehmet.post(`${W}/invoices/${f.id}/edit`, { ...g, cashForce: true })));
    for (const rapor of ["kasa-hareketleri", "kasa-gun-sonu", "kasa-kullanici"]) {
      const r = await api.get(`${W}/report-center/${rapor}?preset=custom&from=2026-12-05&to=2026-12-06`); if (r.status !== 200) continue;
      const d = r.data; for (const row of d.rows || d.groups?.flatMap(x => x.rows) || []) yaz(`${rapor}`, JSON.stringify(row.cells || row).slice(0, 260));
    }
    const k = (await api.get(`${W}/cash?from=2026-12-05&to=2026-12-06`)).data; for (const e of (k.entries || []).filter(x => x.date >= "2026-12-05").slice(0, 6)) yaz("Kasa ekranı", `${e.date} ${e.amount} ${e.actorName || e.createdByName || JSON.stringify(e).slice(0, 200)}`);
    const h = (await api.get(`${W}/accounts/${c}`)).data; for (const e of h.entries || []) yaz("cari satırı", `${e.date} ${e.kind} ${e.amount} ${e.actorName || ""}`);
  },
  // --- Yeniden taksitlendirme: müşteriyle yeni anlaşma (para-3'ün emrinden önce) ---------------------------------------------------------------------
  async "yeniden-taksit"() {
    gun = "2026-12-07";
    const kartAc = (accountId, total, ek = {}) => api.post(`${W}/plans`, { name: "Kart", registeredOn: gun, total: String(total), accountId, mode: "auto", count: "3", firstDue: "2027-01-07", ...ek });
    const kartlar = async c => { const r = (await api.get(`${W}/accounts/${c}`)).data; return (r.plans || []).map(p => `${p.name}:${p.status}:${para(p.totals?.total)}/${para(p.totals?.remaining)}`).join(" · "); };
    for (const [ad, kur] of [["fatura + Mevcut Borç kartı", async c => { await satis(c, 900); return (await kartAc(c, 900, { coversBalance: true })).data; }], ["Yeni Borç kartı", async c => (await kartAc(c, 900, { coversBalance: false })).data], ["taksitli fatura", async c => { const f = await satis(c, 900, { payment: { rest: "installments", installments: { count: 3, firstDue: "2027-01-07", everyMonths: 1 } } }); return { id: (await fatura(f.id)).planId }; }]]) {
      const c = await cari("Yeniden"); const k = await kur(c); const kid = k?.id || k?.plan?.id;
      yaz(`${ad}: kurulum`, `${await kartlar(c)} · bakiye ${await bakiye(c)}`);
      await dene(`${ad}: karttan 200 tahsilat`, api.post(`${W}/plans/${kid}/entries`, { kind: "in", amount: "200", date: gun, method: "cash", similarOk: true }));
      await dene(`${ad}: kart açıkken ikinci Mevcut Borç kartı 700`, kartAc(c, 700, { coversBalance: true, name: "İkinci" }));
      yaz(`${ad}: kartlar`, `${await kartlar(c)} · bakiye ${await bakiye(c)}`);
      const c2 = await cari("Yeniden Kapat"); const k2 = await kur(c2); const kid2 = k2?.id || k2?.plan?.id;
      await dene(`${ad}: karttan 200 tahsilat (2)`, api.post(`${W}/plans/${kid2}/entries`, { kind: "in", amount: "200", date: gun, method: "cash", similarOk: true }), { sessiz: true });
      await dene(`${ad}: Kartı Kapat, Borçta Kalsın`, api.post(`${W}/plans/${kid2}/close`, { rule: "keep", keep: true, mode: "keep", confirm: true }));
      yaz(`${ad}: kapattıktan sonra`, `${await kartlar(c2)} · bakiye ${await bakiye(c2)}`);
      await dene(`${ad}: kapattıktan sonra Mevcut Borç kartı 700`, kartAc(c2, 700, { coversBalance: true, name: "Yeni Anlaşma" }));
      yaz(`${ad}: sonuç`, `${await kartlar(c2)} · bakiye ${await bakiye(c2)}`);
      const c3 = await cari("Yeniden Sil"); const k3 = await kur(c3); const kid3 = k3?.id || k3?.plan?.id;
      await dene(`${ad}: karttan 200 tahsilat (3)`, api.post(`${W}/plans/${kid3}/entries`, { kind: "in", amount: "200", date: gun, method: "cash", similarOk: true }), { sessiz: true });
      await dene(`${ad}: kartı sil`, api.del(`${W}/plans/${kid3}`));
      yaz(`${ad}: sildikten sonra`, `${await kartlar(c3)} · bakiye ${await bakiye(c3)}`);
      await dene(`${ad}: sildikten sonra Mevcut Borç kartı 700`, kartAc(c3, 700, { coversBalance: true, name: "Yeni Anlaşma" }));
      yaz(`${ad}: sonuç (sil)`, `${await kartlar(c3)} · bakiye ${await bakiye(c3)}`);
      const c4 = await cari("Yeniden Dağıt"); const k4 = await kur(c4); const kid4 = k4?.id || k4?.plan?.id;
      await dene(`${ad}: karttan 200 tahsilat (4)`, api.post(`${W}/plans/${kid4}/entries`, { kind: "in", amount: "200", date: gun, method: "cash", similarOk: true }), { sessiz: true });
      await dene(`${ad}: kartta Otomatik Dağıt (900, 5 taksit)`, api.post(`${W}/plans/${kid4}/distribute`, { total: "900", count: 5, firstDue: "2027-02-01", everyMonths: 1 }));
      yaz(`${ad}: sonuç (dağıt)`, `${await kart(kid4)} · bakiye ${await bakiye(c4)}`);
    }
  },
  async "kapat-yeniden"() {
    gun = "2026-12-07";
    const kartAc = (accountId, total, ek = {}) => api.post(`${W}/plans`, { name: "Kart", registeredOn: gun, total: String(total), accountId, mode: "auto", count: "3", firstDue: "2027-01-07", ...ek });
    const gorunum = async c => { const r = (await api.get(`${W}/accounts/${c}`)).data; return `${(r.plans || []).map(p => `${p.name}:${p.status}:${para(p.totals?.total)}/${para(p.totals?.remaining)}`).join(" · ")} · bakiye ${para(r.totals?.balance)} · gecikmiş ${para(r.totals?.overdueDebt)}`; };
    for (const [ad, kur] of [["Mevcut Borç kartı", async c => { await satis(c, 900); return (await kartAc(c, 900, { coversBalance: true })).data; }], ["Yeni Borç kartı", async c => (await kartAc(c, 900, { coversBalance: false })).data]]) {
      const c = await cari("Kapat"); const k = await kur(c); const kid = k?.id || k?.plan?.id;
      await dene(`${ad}: karttan 200`, api.post(`${W}/plans/${kid}/entries`, { kind: "in", amount: "200", date: gun, method: "cash", similarOk: true }), { sessiz: true });
      const p = (await api.get(`${W}/plans/${kid}`)).data;
      const onay = await api.put(`${W}/plans/${kid}`, { name: p.name || "Kart", status: "closed", total: "900" }); yaz(`${ad}: Kartı Kapat (onaysız)`, kisa(onay));
      if (onay.status !== 200) await dene(`${ad}: Kartı Kapat, Borçta Kalsın`, api.put(`${W}/plans/${kid}`, { name: p.name || "Kart", status: "closed", total: "900", closeConfirm: onay.data?.remaining ?? onay.data?.confirm ?? 700, confirmRemaining: onay.data?.remaining ?? 700, keep: true }));
      gun = "2026-12-09"; yaz(`${ad}: iki gün sonra`, await gorunum(c));
      await dene(`${ad}: yeni Mevcut Borç kartı 700`, kartAc(c, 700, { coversBalance: true, name: "Yeni Anlaşma" })); yaz(`${ad}: sonuç`, await gorunum(c));
      const d = await cari("Yeniden Aç"); gun = "2026-12-09"; const k2 = await kur(d); const kid2 = k2?.id || k2?.plan?.id;
      await dene(`${ad}: karttan 200 (2)`, api.post(`${W}/plans/${kid2}/entries`, { kind: "in", amount: "200", date: gun, method: "cash", similarOk: true }), { sessiz: true });
      const o2 = await api.put(`${W}/plans/${kid2}`, { name: "Kart", status: "closed", total: "900" }); if (o2.status !== 200) await api.put(`${W}/plans/${kid2}`, { name: "Kart", status: "closed", total: "900", closeConfirm: 700, confirmRemaining: 700, keep: true });
      await dene(`${ad}: Yeniden Aç`, api.put(`${W}/plans/${kid2}`, { name: "Kart", status: "active", total: "900" }));
      await dene(`${ad}: Otomatik Dağıt (900, 5 taksit)`, api.post(`${W}/plans/${kid2}/distribute`, { total: "900", count: 5, firstDue: "2027-02-01", everyMonths: 1 })); yaz(`${ad}: Yeniden Aç + Dağıt sonucu`, `${await kart(kid2)} · ${await gorunum(d)}`);
    }
  },
};

for (const [ad, f] of Object.entries(isler)) {
  if (secim.length && !secim.includes(ad)) continue;
  is = ad;
  try { await f(); } catch (error) { yaz("HATA", `${error.message}`.slice(0, 300)); }
}
is = "son";
const mt = (await api.get("/api/admin/integrity")).data;
yaz("Mutabakat Testi", mt?.ok === true ? "TEMİZ" : JSON.stringify((mt?.checks || []).filter(c => !c.ok).map(c => `${c.id || c.name}: ${String(c.detail || c.message || "").slice(0, 200)}`)).slice(0, 900) || Object.keys(mt || {}).join(","));
await app.close();
rmSync(dir, { recursive: true, force: true });
