// ÖNERİ SÜZGECİ denemesi, taksit kartı (para-3; ana oturum): aynı günlük iş 2.5.4'ün yayındaki koduyla ve verilen ağaçla AYNI sırayla yürütülür; her adımın yanıtı ve sayıları satır satır yazılır.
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
let gun = "2026-06-01";
let gunNo = 0;
const sonraki = () => new Date(Date.UTC(2026, 5, 1 + (gunNo += 1))).toISOString().slice(0, 10); // saat hiç geri gitmez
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

const kartAc = (accountId, total, ek = {}) => api.post(`${W}/plans`, { name: "Kart", registeredOn: gun, total: String(total), accountId, mode: "auto", count: "4", firstDue: "2027-01-15", ...ek });
const karttan = (kid, tutar, ek = {}) => api.post(`${W}/plans/${kid}/entries`, { kind: "in", amount: String(tutar), date: gun, method: "cash", similarOk: true, ...ek });
const satirlar = p => (p.items || []).map(i => `${para(i.amount)}→${para(i.remaining)}${i.state === "paid" ? "✓" : ""}`).join(" ");
// Bir carinin dört ekrandaki hâli: kart penceresi · Taksitler listesi · cari kartı · (tahsilat formunun önerdiği) sıradaki taksit
const gor = async c => {
  const a = (await api.get(`${W}/accounts/${c}`)).data;
  const liste = (await api.get(`${W}/plans?status=all&limit=500`)).data;
  const dizi = Array.isArray(liste) ? liste : liste.items || liste.plans || liste.rows || [];
  const kartlar = [];
  for (const p of a.plans || []) {
    const d = (await api.get(`${W}/plans/${p.id}`)).data; const t = d.totals || {}; const l = dizi.find(x => x.id === p.id);
    const kapanan = [["tahsil", t.paid], ["iade", t.returned], ["alacak", t.nettedNote], ["alış", t.nettedBuy]].filter(([, n]) => Math.abs(n || 0) > 0.004).map(([ad, n]) => `${ad} ${para(n)}`).join(" + ") || "hiç";
    kartlar.push(`${d.name || p.name}[${d.status || p.status}] ${para(t.total)}: ${kapanan} · KALAN kart ${para(t.remaining)} / liste ${para(l?.totals?.remaining ?? l?.remaining)} / cari ${para(p.totals?.remaining)} · geciken ${para(t.overdue)} · ${satirlar(d)}`);
  }
  return `bakiye ${para(a.totals?.balance)} · gecikmiş ${para(a.totals?.overdueDebt)} ‖ ${kartlar.join(" ‖ ")}`;
};
const idOf = r => r?.id || r?.plan?.id;
const taksitliSatis = async (c, tutar = 1200) => { const r = await dene("taksitli satış", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: c, issueDate: gun, lines: [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { mode: "auto", count: 4, firstDue: "2027-01-15", everyMonths: 1 } } }), { sessiz: true }); return r.data; };

const isler = {
  // 1) En sık iş: taksitli satış, sonra eksik / tam / fazla tahsilat (karttan ve cariden)
  async "tahsilat"() {
    for (const [ad, tutar] of [["eksik", 100], ["bir taksit", 300], ["fazla", 500], ["tamamı", 1200], ["tamamından fazla", 1500]]) {
      gun = sonraki(); const c = await cari("Karttan"); const f = await taksitliSatis(c); gun = sonraki();
      const p = (await api.get(`${W}/accounts/${c}`)).data.plans[0];
      await dene(`karttan ${ad} ${tutar}`, karttan(p.id, tutar)); yaz(`karttan ${ad}`, await gor(c));
      gun = sonraki(); const d = await cari("Cariden"); await taksitliSatis(d); gun = sonraki();
      await dene(`cariden ${ad} ${tutar}`, hareket(d, "in", tutar)); yaz(`cariden ${ad}`, await gor(d));
      void f;
    }
  },
  // 2) İndirim / Alacak Yaz ve müşteriden alış (mahsup)
  async "indirim-alis"() {
    for (const [ad, yap] of [["Alacak Yaz", (c, t) => hareket(c, "credit", t, { method: undefined })], ["Alış", (c, t) => api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId: c, number: `AL-${(sayac += 1)}`, issueDate: gun, pricesIncludeVat: false, lines: [{ name: "Gider", qty: 1, unitPrice: t, vatRate: 0 }], payment: { rest: "open" } })]]) {
      for (const tutar of [150, 300, 1200, 1500]) {
        gun = sonraki(); const c = await cari(ad); await taksitliSatis(c); gun = sonraki();
        await dene(`${ad} ${tutar}`, yap(c, tutar)); yaz(`${ad} ${tutar}`, await gor(c));
        gun = sonraki(); const p = (await api.get(`${W}/accounts/${c}`)).data.plans[0];
        await dene(`${ad} ${tutar} sonra karttan 300`, karttan(p.id, 300)); yaz(`${ad} ${tutar} + karttan 300`, await gor(c));
      }
    }
  },
  // 3) Taksitli satıştan mal iadesi, ardından indirim
  async "iade"() {
    for (const t of [200, 300, 1200]) {
      gun = sonraki(); const c = await cari("İadeli"); const f = await taksitliSatis(c); gun = sonraki();
      const doc = await fatura(f.id || f.invoice?.id);
      await dene(`iade ${t}`, api.post(`${W}/invoices`, { scenario: "service_sale_return", kind: "sale_return", accountId: c, originalId: doc.id, issueDate: gun, lines: [{ name: "Hizmet", qty: t / 10, unitPrice: 10, vatRate: 0, originLineId: doc.lines[0].id }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
      yaz(`iade ${t}`, await gor(c));
      gun = sonraki(); await dene(`iade ${t} + Alacak Yaz 100`, hareket(c, "credit", 100, { method: undefined })); yaz(`iade ${t} + indirim 100`, await gor(c));
    }
  },
  // 4) Davalık müşteri: iki taksit geçti, kalanı şüpheliye
  async "davalik"() {
    gun = sonraki(); const c = await cari("Davalık"); await taksitliSatis(c);
    gun = sonraki(); await dene("Alacak Yaz 100", hareket(c, "credit", 100, { method: undefined }));
    await dene("Şüpheliye Al 500", api.post(`${W}/accounts/${c}/doubtful`, { amount: "500", date: gun, reason: "other" })); yaz("şüpheli", await gor(c));
    const r = (await api.get(`${W}/accounts/${c}/doubtful`)).data.records?.[0];
    gun = sonraki(); await dene("Değersiz 200", api.post(`${W}/accounts/${c}/doubtful/${r?.id}/write-off`, { amount: "200", date: gun })); yaz("değersiz 200", await gor(c));
    gun = sonraki(); await dene("tahsilat 400", hareket(c, "in", 400)); yaz("tahsilat 400", await gor(c));
  },
  // 5) Var olan borcu taksitlendirme: sınır (eksik / tam / fazla), avanslı, kısmen ödenmiş, ikinci alışveriş
  async "mevcut-borc"() {
    const kur = async (ad, once, istenen) => {
      gun = sonraki(); const c = await cari(ad); await once(c); gun = sonraki();
      for (const t of istenen) { const r = await kartAc(c, t, { coversBalance: true, name: `K${t}` }); yaz(`${ad}: Mevcut Borç kartı ${t}`, kisa(r)); if (r.status === 200) break; }
      yaz(ad, await gor(c)); return c;
    };
    await kur("tek fatura 1000", async c => { await satis(c, 1000); }, [1001, 1000]);
    await kur("300 ödenmiş", async c => { await satis(c, 1000); gun = sonraki(); await hareket(c, "in", 300); }, [1000, 701, 700]);
    await kur("400 avanslı", async c => { await hareket(c, "in", 400); gun = sonraki(); await satis(c, 1000); }, [1000, 601, 600]);
    await kur("150 indirimli", async c => { await satis(c, 1000); gun = sonraki(); await hareket(c, "credit", 150, { method: undefined }); }, [851, 850]);
    const c = await kur("ikinci alışveriş: önce 700 kart", async x => { await satis(x, 1000); }, [700]);
    gun = sonraki(); await satis(c, 500); yaz("500 daha aldı", await gor(c));
    for (const t of [801, 800]) { const r = await kartAc(c, t, { coversBalance: true, name: `İkinci ${t}` }); yaz(`kalan borca ikinci kart ${t}`, kisa(r)); if (r.status === 200) break; }
    yaz("iki kartlı", await gor(c)); gun = sonraki(); await dene("cariden 650", hareket(c, "in", 650)); yaz("cariden 650", await gor(c));
  },
  // 6) Yeni Borç kartı (kartın kendisi borç yazar) ve aynı borca ikinci kart
  async "yeni-borc"() {
    gun = sonraki(); const c = await cari("Yeni Borç"); await dene("Yeni Borç kartı 1000", kartAc(c, 1000, { coversBalance: false, name: "Yeni" })); yaz("açılınca", await gor(c));
    gun = sonraki(); await dene("indirim 100", hareket(c, "credit", 100, { method: undefined })); yaz("indirim 100", await gor(c));
    await dene("aynı borca Mevcut Borç kartı 900", kartAc(c, 900, { coversBalance: true, name: "Mükerrer" })); yaz("ikinci kart denemesi", await gor(c));
    gun = sonraki(); await satis(c, 400); await dene("yeni 400'lük satışa kart", kartAc(c, 400, { coversBalance: true, name: "Satış Kartı" })); yaz("satışa kart", await gor(c));
  },
  // 7) Toplu taksitlendirme
  async "toplu"() {
    gun = sonraki(); const ids = [];
    for (const [ad, yap] of [["borcu 1000", async c => { await satis(c, 1000); }], ["yarısı kartta", async c => { await satis(c, 1000); await kartAc(c, 600, { coversBalance: true, name: "Eski" }); }], ["hepsi kartta", async c => { await taksitliSatis(c); }], ["indirimli kart", async c => { await taksitliSatis(c); await hareket(c, "credit", 200, { method: undefined }); }], ["borçsuz", async () => {}], ["avanslı", async c => { await hareket(c, "in", 250); }]]) { const c = await cari(ad); await yap(c); ids.push([ad, c]); }
    gun = sonraki(); const r = await dene("toplu kart (bakiye kadar)", api.post(`${W}/accounts/bulk-plan`, { ids: ids.map(x => x[1]), amountMode: "balance", count: 2, firstDue: "2027-02-01", everyMonths: 1 }));
    yaz("toplu sonuç", JSON.stringify({ açılan: r.data?.created?.length ?? r.data?.created, atlanan: (r.data?.skipped || []).map?.(x => x.reason || x) ?? r.data?.skipped }).slice(0, 500));
    for (const [ad, c] of ids) yaz(`toplu: ${ad}`, await gor(c));
  },
  // 8) Kartı kapat (kalanıyla) → yeniden anlaşma; kartı sil; Alacak Yaz'ı sil
  async "kapat-sil"() {
    gun = sonraki(); const c = await cari("Kapat"); await dene("Yeni Borç kartı 900", kartAc(c, 900, { coversBalance: false, name: "Eski Kart", count: "3" }), { sessiz: true });
    const p = (await api.get(`${W}/accounts/${c}`)).data.plans[0]; await karttan(p.id, 200); gun = sonraki(); await hareket(c, "credit", 100, { method: undefined });
    const o = await api.put(`${W}/plans/${p.id}`, { name: "Eski Kart", status: "closed", total: "900" }); yaz("Kartı Kapat (ilk yanıt)", kisa(o));
    if (o.status !== 200) await dene("Kartı Kapat, onayla", api.put(`${W}/plans/${p.id}`, { name: "Eski Kart", status: "closed", total: "900", closeConfirm: o.data?.remaining ?? o.data?.confirm ?? 600, confirmRemaining: o.data?.remaining ?? 600, keep: true }));
    yaz("kapalı", await gor(c)); await dene("yeniden anlaşma 600", kartAc(c, 600, { coversBalance: true, name: "Yeni Anlaşma" }));
    await dene("Yeniden Aç", api.put(`${W}/plans/${p.id}`, { name: "Eski Kart", status: "active", total: "900" })); await dene("Otomatik Dağıt 900 / 6", api.post(`${W}/plans/${p.id}/distribute`, { total: "900", count: 6, firstDue: "2027-02-01", everyMonths: 1 })); yaz("yeniden dağıtılmış", await gor(c));
    gun = sonraki(); const e = (await api.get(`${W}/accounts/${c}`)).data.entries?.find(x => x.kind === "credit"); if (e) await dene("Alacak Yaz satırını sil", api.del(`${W}/accounts/${c}/entries/${e.id}`)); yaz("indirim silinince", await gor(c));
  },
  // 9) Çekle ödenen taksit ve karşılıksız dönüş
  async "cek"() {
    gun = sonraki(); const c = await cari("Çekli"); await taksitliSatis(c); gun = sonraki(); await hareket(c, "credit", 100, { method: undefined });
    const p = (await api.get(`${W}/accounts/${c}`)).data.plans[0];
    const q = await dene("taksite 300'lük çek", api.post(`${W}/cheques`, { direction: "in", kind: "cheque", accountId: c, planId: p.id, issueDate: gun, date: gun, items: [{ no: "C-1", bankName: "Banka", dueDate: "2027-01-20", amount: "300" }] })); yaz("çek alınca", await gor(c));
    const id = q.data?.items?.[0]?.id || q.data?.ids?.[0] || q.data?.cheques?.[0]?.id; gun = sonraki();
    if (id) { await dene("karşılıksız", api.post(`${W}/cheques/${id}/bounce`, { date: gun })); yaz("dönünce", await gor(c)); }
  },
};

for (const [ad, f] of Object.entries(isler)) {
  if (secim.length && !secim.includes(ad)) continue;
  is = ad;
  try { await f(); } catch (error) { yaz("HATA", `${error.message}`.slice(0, 300)); }
}
is = "son";
const mt = (await api.get(`${W}/ledger/integrity`)).data;
yaz("Mutabakat Testi", mt?.ok === true ? "TEMİZ" : JSON.stringify((mt?.checks || []).filter(c => !c.ok).map(c => `${c.id || c.name}: ${String(c.detail || c.message || "").slice(0, 200)}`)).slice(0, 900) || Object.keys(mt || {}).join(","));
await app.close();
rmSync(dir, { recursive: true, force: true });
