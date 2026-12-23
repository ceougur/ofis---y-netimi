import { cpSync, existsSync, writeFileSync, readFileSync } from "node:fs";
export const YENI = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a9c3814fb93de3077";
export const ESKI = "/root/destek-ortam/dk-rapor/eski";
export const SON3 = "/root/destek-ortam/ana-yk/son3";
const { islemler, saat, kurus, hucreKurus } = await import(`${YENI}/test/fixtures/para-254-ortak.mjs`);
const { at, waitJob } = await import(`${YENI}/test/fixtures/devir-d4b2-ortak.mjs`);
const { pdfText, xlsxRows } = await import(`${YENI}/test/fixtures/rapor-dosya-oku.mjs`);
export { islemler, saat, kurus, hucreKurus, at, waitJob, pdfText, xlsxRows };
export async function ac(root, dir, now) {
  const h = await import(`${root}/test/helpers.mjs`);
  const o = await import(`${root}/test/banka-210-ortak.mjs`);
  const server = await h.startTestServer({ dataDir: `${dir}/data`, backupDir: `${dir}/yedek`, now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const client = await h.loginAdmin(server);
  return { server, client, api: o.apiOf(client), h, o, kapat: () => server.close() };
}
/** Sınıflar. beklenen = [20.12.2026'da, 10.01.2027'de] kuruş, ELLE. */
export async function kur(side, S, company = "sirket-001") {
  const { api } = side; const x = islemler(api, company); const { ok, w } = x;
  const C = {}; const sorun = [];
  const G = gun => S.gun(gun);
  G("2026-12-20");
  const c = async (ad, a, b, type = "customer") => { const id = await x.cari(ad, type); C[ad] = { id, b: [a * 100, b * 100] }; return id; };
  const dene = async (ad, f) => { try { return await f(); } catch (e) { sorun.push(`${ad}: ${String(e.message).slice(0, 260)}`); return null; } };
  const P = v => ({ rest: "open" }); const T = (count, firstDue) => ({ rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
  const opening = { date: "2026-01-01", amount: "0", confirmed: true };
  await ok("setup", api.post(at("/api/workspace/bank/setup/dismiss", company), {}));
  const banka = (await ok("banka", api.post(w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Z", kind: "demand", currency: "TRY", usePos: true, useCheque: true, useNote: true, opening }))).id;
  const pos = await ok("pos", api.post(w("bank/pos"), { name: "POS", bankAccountId: banka, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }));
  // Faturalar tarih sırasıyla (numara): hepsi 2026-10-01..; aynı gün serbest.
  const F = {}; const f = async (ad, gun, qty, vade, ek = {}, pay) => (F[ad] = await x.fatura(C[ad].id, gun, qty, pay || P(), { vade, ...ek }));
  const V = "2026-11-01", D0 = "2026-10-01";
  await c("F1 Vadesi Geçmiş", 600, 600); await f("F1 Vadesi Geçmiş", D0, 2, V);
  for (const [ad, a, b] of [["K1 Kısmi Nakit", 500, 500], ["K2 Kısmi Havale", 450, 450], ["K3 Kısmi POS", 480, 480], ["K4 Kısmi Çek", 400, 400], ["K5 Kısmi Senet", 470, 470], ["K6 Ciro Edilen Çek", 430, 430], ["K7 Mahsup Et", 390, 390], ["K8 Alacak Yaz", 510, 510], ["K9 Bağsız Nakit", 520, 520], ["I1 Satış İadesi", 300, 300], ["I2 Tam İade", 0, 0], ["V1 Avansı Olan", 0, 0], ["V2 Kısmi Avans", 400, 400], ["S1 Şüpheli Tümü", 0, 0], ["S2 Şüpheli Payı", 350, 350], ["S3 Değersiz", 300, 300], ["Y1 İki Yönlü", 390, 390], ["Y2 İki Yönlü Alacaklı", 0, 0], ["N1 İptal Fatura", 0, 0], ["M1 Para İadesi", 680, 680]]) await c(ad, a, b);
  await ok("avans", x.kayit(C["V1 Avansı Olan"].id, "in", 700, "2026-09-01").then(data => ({ status: 200, data })));
  await x.kayit(C["V2 Kısmi Avans"].id, "in", 200, "2026-09-01");
  for (const ad of Object.keys(C)) if (!F[ad]) await f(ad, D0, 2, V);
  await c("P1 Pasif", 120, 120); await f("P1 Pasif", D0, 1, V, { fiyat: 120 });
  await c("R1 Geri Yüklenen", 140, 140); await f("R1 Geri Yüklenen", D0, 1, V, { fiyat: 140 });
  await c("T3 Taksitli Fatura İade", 600, 600); await f("T3 Taksitli Fatura İade", D0, 3, "", {}, T(3, "2026-10-15"));
  await c("T4 Mevcut Borç Kartı", 300, 600); await f("T4 Mevcut Borç Kartı", D0, 2, V);
  await c("F5 Karışık Vade", 210, 210); await f("F5 Karışık Vade", D0, 1, V, { fiyat: 210 }); 
  await f("F5 Karışık Vade", "2026-10-02", 1, "2027-02-15", { fiyat: 330 });
  await c("F4 Vadesiz Fatura", 350, 350); await f("F4 Vadesiz Fatura", "2026-12-01", 1, "", { fiyat: 350 });
  await c("F2 Bugün Dolan", 0, 500); await f("F2 Bugün Dolan", "2026-12-01", 1, "2026-12-20", { fiyat: 500 });
  await c("F3 Gelecek", 0, 400); await f("F3 Gelecek", "2026-12-01", 1, "2027-01-05", { fiyat: 400 });
  // Tahsilatlar
  const kay = (ad, kind, tutar, gun, ek) => x.kayit(C[ad].id, kind, tutar, gun, ek);
  await kay("K1 Kısmi Nakit", "in", 100, "2026-12-05", { invoiceId: F["K1 Kısmi Nakit"].id });
  await dene("havale", () => kay("K2 Kısmi Havale", "in", 150, "2026-12-05", { method: "bank", bankAccountId: banka, invoiceId: F["K2 Kısmi Havale"].id }));
  await dene("pos", () => kay("K3 Kısmi POS", "in", 120, "2026-12-05", { method: "card", posId: pos.id, posInstallments: 1, invoiceId: F["K3 Kısmi POS"].id }));
  const cek = async (ad, instrument, tutar, no) => (await ok(`evrak ${ad}`, api.post(w("cheques"), { direction: "in", instrument, serialNo: no, bank: "Akbank", amount: String(tutar), issueDate: "2026-12-05", dueDate: "2027-03-01", accountId: C[ad].id }))).id;
  await dene("çek", () => cek("K4 Kısmi Çek", "cheque", 200, "C1"));
  await dene("senet", () => cek("K5 Kısmi Senet", "note", 130, "S1"));
  await c("TD1 Tedarikçi", 0, 0, "supplier"); await f("TD1 Tedarikçi", D0, 1, V, { fiyat: 1000, kind: "purchase" });
  await c("TD2 Ciro Alan Tedarikçi", 0, 0, "supplier"); await f("TD2 Ciro Alan Tedarikçi", D0, 1, V, { fiyat: 900, kind: "purchase" });
  await c("TD3 Avans Verilen Tedarikçi", 310, 310, "supplier"); await kay("TD3 Avans Verilen Tedarikçi", "out", 310, "2026-11-10");
  await c("DG Diğer Türü", 160, 160, "other"); await f("DG Diğer Türü", "2026-12-02", 1, "2026-12-10", { fiyat: 160 });
  await dene("ciro", async () => { const id = await cek("K6 Ciro Edilen Çek", "cheque", 170, "C2"); await ok("ciro", api.post(w(`cheques/${id}/actions`), { action: "endorse", date: "2026-12-06", accountId: C["TD2 Ciro Alan Tedarikçi"].id, method: "cash", cashForce: true })); });
  await dene("mahsup", async () => { const a = await x.fatura(C["K7 Mahsup Et"].id, D0, 1, P(), { fiyat: 210, kind: "purchase", vade: V }); await x.mahsup(F["K7 Mahsup Et"].id, "invoice", a.id, 210, "2026-12-07"); });
  await kay("K8 Alacak Yaz", "credit", 90, "2026-12-05");
  await kay("K9 Bağsız Nakit", "in", 80, "2026-12-05");
  await kay("M1 Para İadesi", "out", 80, "2026-12-05");
  await x.iade(C["I1 Satış İadesi"].id, F["I1 Satış İadesi"], "2026-12-05", 1);
  await x.iade(C["I2 Tam İade"].id, F["I2 Tam İade"], "2026-12-05", 2);
  await x.iade(C["T3 Taksitli Fatura İade"].id, F["T3 Taksitli Fatura İade"], "2026-12-05", 1);
  await x.supheli(C["S1 Şüpheli Tümü"].id, 600, "2026-12-08"); await x.supheli(C["S2 Şüpheli Payı"].id, 250, "2026-12-08");
  await x.supheli(C["S3 Değersiz"].id, 300, "2026-12-08"); await x.degersiz(C["S3 Değersiz"].id, 300, "2026-12-09");
  await x.fatura(C["Y1 İki Yönlü"].id, D0, 1, P(), { fiyat: 210, kind: "purchase", vade: V });
  await x.fatura(C["Y2 İki Yönlü Alacaklı"].id, D0, 1, P(), { fiyat: 900, kind: "purchase", vade: V });
  await x.iptal(F["N1 İptal Fatura"].id);
  // Kartlar
  await c("T1 Bağlı Tahsilat", 600, 600); const t1 = await x.kart(C["T1 Bağlı Tahsilat"].id, D0, 900, 3, "2026-10-10"); await x.karttan(C["T1 Bağlı Tahsilat"].id, 300, "2026-12-05", t1);
  await c("T2 Bağsız Tahsilat", 500, 500); await x.kart(C["T2 Bağsız Tahsilat"].id, D0, 900, 3, "2026-10-10"); await kay("T2 Bağsız Tahsilat", "in", 400, "2026-12-05");
  await x.borcKarti(C["T4 Mevcut Borç Kartı"].id, "2026-12-01", 600, 2, "2026-12-10");
  await c("T5 Kapalı Kart", 310, 310); const t5 = await x.kart(C["T5 Kapalı Kart"].id, D0, 620, 2, "2026-10-10"); await x.karttan(C["T5 Kapalı Kart"].id, 310, "2026-12-05", t5);
  G("2026-12-15"); await ok("kart kapat", api.put(w(`plans/${t5}`), { status: "closed" })); G("2026-12-20");
  await c("T6 İki Kart", 450, 700); await x.kart(C["T6 İki Kart"].id, D0, 600, 2, "2026-10-10"); await x.kart(C["T6 İki Kart"].id, D0, 500, 2, "2026-11-25"); await kay("T6 İki Kart", "in", 400, "2026-12-05");
  await c("T7 Kart Şüpheli", 400, 400); await x.kart(C["T7 Kart Şüpheli"].id, D0, 600, 2, "2026-10-10"); await x.supheli(C["T7 Kart Şüpheli"].id, 200, "2026-12-08");
  await c("T8 Kart + Fatura", 330, 460); await f("T8 Kart + Fatura", "2026-12-02", 1, "2026-12-10", { fiyat: 200 }); await x.kart(C["T8 Kart + Fatura"].id, "2026-12-02", 260, 2, "2026-12-10");
  // Açılış ve borç kayıtları
  C["A1 Vadeli Açılış"] = { id: (await ok("açılış", api.post(w("accounts"), { name: "A1 Vadeli Açılış", type: "customer", registeredOn: "2026-06-01", openingBalance: "720", openingSide: "auto", openingDueDate: "2026-11-15" }))).id, b: [72000, 72000] };
  C["A2 Gelecek Vadeli Açılış"] = { id: (await ok("açılış", api.post(w("accounts"), { name: "A2 Gelecek Vadeli Açılış", type: "customer", registeredOn: "2026-06-01", openingBalance: "730", openingSide: "auto", openingDueDate: "2027-01-08" }))).id, b: [0, 73000] };
  await c("B1 Borç Kaydı", 250, 250); await kay("B1 Borç Kaydı", "debt", 250, "2026-12-15");
  await c("B2 Bugünkü Borç", 0, 260); await kay("B2 Bugünkü Borç", "debt", 260, "2026-12-20");
  await c("B3 Vadeli Borç", 0, 270); await kay("B3 Vadeli Borç", "debt", 270, "2026-12-10", { dueDate: "2027-01-03" });
  await c("B4 Sözlü Borç", 280, 280); await kay("B4 Sözlü Borç", "debt", 280, "2026-12-10", { dueDate: "2026-12-12", expectedDate: "2027-01-20" });
  await c("H0 Hareketsiz", 0, 0);
  // Durumlar
  await ok("pasif", api.put(w(`accounts/${C["P1 Pasif"].id}`), { status: "passive" }));
  const cop = async (kind, id) => { const list = await ok("çöp", api.get(at("/api/admin/trash", company))); const items = list.items || list.trash || list; return items.find(i => i.kind === kind && (i.entityId === id || i.refId === id || JSON.stringify(i).includes(id))); };
  const silGeri = async (ad, geri) => { const id = await x.cari(ad); const e = await x.kayit(id, "debt", 145, "2026-12-01"); C[ad] = { id, b: geri ? [14500, 14500] : ["yok", "yok"] };
    const eid = (await ok("cari oku", api.get(w(`accounts/${id}`)))).ledger[0].entryId || e.entry?.id || e.id;
    const once = new Set(((l) => (l.items || l.trash || l).map(i => i.id))(await ok("çöp", api.get(at("/api/admin/trash", company)))));
    const yeniler = async () => { const l = await ok("çöp", api.get(at("/api/admin/trash", company))); return (l.items || l.trash || l).filter(i => !once.has(i.id)); };
    const satir = (await ok("cari oku", api.get(w(`accounts/${id}`)))).ledger[0];
    await ok("hareket sil", api.del(w(`accounts/${id}/entries/${satir.id}`)));
    await ok("sil", api.del(w(`accounts/${id}`)));
    if (geri) { const l = await yeniler(); for (const kind of ["account", "x"]) for (const i of l.filter(q => (kind === "account" ? q.kind === "account" : q.kind !== "account"))) await ok(`geri ${i.kind}`, api.post(at("/api/admin/trash/restore", company), { id: i.id })); } };
  await dene("X1", () => silGeri("X1 Silinen", false)); await dene("R2", () => silGeri("R2 Geri Yüklenen Borç", true));
  return { C, F, x, sorun };
}
const kay2 = (x, id, tutar) => x.kayit(id, "debt", tutar, "2026-12-01");
/** Okuma: her cari için rapor, kart, Cari ekranı, Vade Takip; toplamlar; süzgeçler. */
export async function oku(side, C, company = "sirket-001", { yeni = true } = {}) {
  const { api } = side; const x = islemler(api, company); const { ok, w } = x; const hata = [];
  const r = await x.rapor("cari-listesi"); const son = r.headers.length - 1;
  const liste = (await ok("liste", api.get(w("accounts?status=all&limit=5000")))); const byId = new Map(liste.accounts.map(a => [a.id, a]));
  const bugun = liste.today;
  const vt = await ok("vade", api.get(w("overview/vade-takip?preset=all&from=2020-01-01&to=2030-01-01")));
  const satirlar = {};
  for (const [ad, { id }] of Object.entries(C)) {
    const row = r.rows.find(s => s[1] === ad); const kart = await api.get(w(`accounts/${id}`));
    const vade = vt.rows.filter(v => (v.party === ad || String(v.detail || "").includes(`Cari: ${ad}`)) && v.direction === "in" && v.date < bugun && v.source !== "cheque" && v.source !== "note").reduce((s, v) => s + kurus(v.amount), 0);
    satirlar[ad] = { rapor: row ? hucreKurus(row[son]) : "yok", kart: kart.status === 200 ? kurus(kart.data.totals.overdueDebt) : `HTTP ${kart.status}`, ekran: byId.has(id) ? kurus(byId.get(id).overdue) : "yok", vade, bakiye: byId.has(id) ? kurus(byId.get(id).balance) : "", borc: row ? [5, 6, 7].map(i => row[i]).join("/") : "" };
    const e = byId.get(id); if (row && e && (hucreKurus(row[5]) !== kurus(e.debit) || hucreKurus(row[6]) !== kurus(e.credit) || hucreKurus(row[7]) !== Math.abs(kurus(e.balance)))) hata.push(`${ad}: borç/alacak/bakiye rapor≠ekran`);
  }
  const ozet = Object.fromEntries(r.summary); const ov = await ok("anlık", api.get(w("overview")));
  const br = await ok("birleşik", api.get("/api/companies/report")); const k = br.headers.findIndex(h => /Gecik/.test(h));
  const toplam = { satir: r.rows.reduce((s, row) => s + (hucreKurus(row[son]) || 0), 0), footer: r.footer && hucreKurus(r.footer[son]), ozet: hucreKurus(r.summary.at(-1)[1]), ozetAd: r.summary.at(-1)[0], sutun: r.headers.at(-1), anlik: kurus(ov.receivable.overdue), ekran: kurus(liste.totals.overdue), birlesikAd: br.headers[k], birlesik: br.rows.map(row => `${row.code}:${kurus(row.overdue)}`).join(" "), birlesikToplam: kurus(br.totals[k]), satirSayisi: r.total };
  return { bugun, satirlar, toplam, hata, r };
}
export function tablo(ad, o, C, faz) {
  const n = v => (typeof v === "number" ? (v / 100).toString() : String(v)); let fark = 0;
  console.log(`\n## ${ad} (bugün ${o.bugun})`);
  for (const [cari, s] of Object.entries(o.satirlar)) {
    const b = C[cari].b[faz]; const esit = s.rapor === s.kart && s.rapor === s.ekran; const el = b === null || C[cari].b[faz] === undefined || b === 0 * NaN ? true : Number.isNaN(b) ? true : b === s.rapor;
    const im = [esit ? "" : "≠KART/EKRAN", el ? "" : `≠ELLE(${n(b)})`, s.vade === s.rapor || s.rapor === "yok" ? "" : `vade ${n(s.vade)}`].filter(Boolean).join(" ");
    if (!esit || !el) fark += 1;
    console.log(`${cari.padEnd(30)} rapor ${n(s.rapor).padStart(7)} kart ${n(s.kart).padStart(7)} ekran ${n(s.ekran).padStart(7)} bakiye ${n(s.bakiye).padStart(7)} ${im}`);
  }
  console.log("TOPLAM", JSON.stringify(o.toplam)); console.log("fark satırı", fark, "hata", JSON.stringify(o.hata));
  return fark;
}
export const kaydet = (dosya, v) => writeFileSync(dosya, JSON.stringify(v)); export const yukle = dosya => JSON.parse(readFileSync(dosya, "utf8")); export { cpSync, existsSync };
