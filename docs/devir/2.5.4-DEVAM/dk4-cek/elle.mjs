// Kullanım: node elle.mjs <ağaç> <etiket>   (DK4: elle seçilmiş durumlar; (b), (c), (4), (5))
import { pathToFileURL } from "node:url";
const [, , ROOT, TAG] = process.argv;
const { bootBank, openAccount, BANK } = await import(pathToFileURL(`${ROOT}/test/banka-210-hesap-ortak.mjs`));
const { must } = await import(pathToFileURL(`${ROOT}/test/banka-210-ortak.mjs`));
const W = "/api/workspace";
const { api, store, server, app } = await bootBank();
const yaz = (ad, x) => console.log(`${TAG}\t${ad}\t${typeof x === "string" ? x : JSON.stringify(x)}`);
const sonuc = r => (r.status === 200 ? "200" : `${r.status} ${r.code || ""} ${r.error || ""}`);
try {
  const cari = (name, ek = {}) => must("cari", api.post(`${W}/accounts`, { name, type: "customer", ...ek }));
  const M = await cari("Müşteri Bir"); const M2 = await cari("Müşteri İki");
  const T = await cari("Tedarikçi", { type: "supplier" });
  await must("kasa", api.post(`${W}/cash/opening`, { amount: "50.000", date: "2026-09-01" }));
  const mal = await must("ü", api.post(`${W}/stock`, { name: "Mal", unit: "Adet", salePrice: "500" }));
  await must("sg", api.post(`${W}/stock/${mal.id}/moves`, { kind: "in", qty: "1000", pay: "none", date: "2026-09-15" }));
  const kalem = [{ itemId: mal.id, qty: 10, unitPrice: 100, vatRate: 0 }];
  const cek = (amount, serialNo, ek = {}) => ({ instrument: "cheque", amount, dueDate: "2026-12-15", serialNo, bank: "X", drawer: "K", ...ek });
  const govde = (cheques, ek = {}) => ({ scenario: "goods_sale", accountId: M.id, issueDate: "2026-10-02", lines: kalem, payment: { rest: "open", cheques, cash: ek.cash || [] }, ...ek.g });
  const oku = id => must("oku", api.get(`${W}/invoices/${id}`));
  const duz = async (id, fn, g = {}) => { const d = await oku(id); return api.post(`${W}/invoices/${id}/edit`, { scenario: d.scenario, accountId: d.accountId, issueDate: d.issueDate, number: d.number, lines: d.lines.map(l => ({ itemId: l.itemId, name: l.name, unit: l.unit, qty: l.qty, unitPrice: l.unitPrice, vatRate: l.vatRate })), payment: { cash: d.payment.cash, cheques: fn(d.payment.cheques), endorse: d.payment.endorse, rest: "open", dueDate: d.dueDate }, ...g }); };
  const canli = id => store.all("SELECT id, serial_no AS no, instrument AS t, bank, amount, due_date AS vade, issue_date AS gun, account_id AS cari, drawer FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY rowid", id).map(r => ({ ...r }));
  const nolar = id => canli(id).map(c => `${c.t === "note" ? "S" : "Ç"}:${c.no}/${c.bank}/${c.amount}`).join(" ");
  const kart = (id, b) => api.put(`${W}/cheques/${id}`, b);

  // (b) onaylı çift AYNI faturada
  const f = await must("f", api.post(`${W}/invoices`, govde([cek(300, "N1"), cek(200, "N2")])));
  yaz("b1 kart sorar", sonuc(await kart(canli(f.id)[1].id, { serialNo: "N1" })).slice(0, 24));
  yaz("b1 yine de", sonuc(await kart(canli(f.id)[1].id, { serialNo: "N1", allowDuplicate: true })));
  yaz("b2 dokunmadan kaydet", sonuc(await duz(f.id, l => l)));
  yaz("b3 yalnız tutar/vade değişir", sonuc(await duz(f.id, ([a, b]) => [a, { ...b, amount: 210, dueDate: "2026-12-20" }])));
  yaz("b4 yalnız biri X'e", sonuc(await duz(f.id, ([a, b]) => [a, { ...b, serialNo: "N9" }])) + " " + nolar(f.id));
  yaz("b5 geri N1'e (artık yeni ikiz)", sonuc(await duz(f.id, ([a, b]) => [a, { ...b, serialNo: "N1" }])) + " " + nolar(f.id));
  await kart(canli(f.id)[1].id, { serialNo: "N1", allowDuplicate: true });
  yaz("b6 ikisi birden banka Y", sonuc(await duz(f.id, l => l.map(x => ({ ...x, bank: "Y" })))) + " " + nolar(f.id));
  yaz("b7 birinin banka harfi x", sonuc(await duz(f.id, ([a, b]) => [a, { ...b, bank: a.bank.toLowerCase() }])) + " " + nolar(f.id));
  yaz("b8 onaylı çift + üçüncü aynı no yeni", sonuc(await duz(f.id, l => [...l, cek(10, "N1", { bank: l[0].bank })])) + " " + nolar(f.id));
  yaz("b9 cari değişir (onaylı çift dokunulmaz)", sonuc(await duz(f.id, l => l, { accountId: M2.id })) + " " + nolar(f.id));
  yaz("b10 tarih değişir", sonuc(await duz(f.id, l => l, { issueDate: "2026-10-03" })) + " " + canli(f.id).map(c => c.gun));
  // iki ayrı fatura
  const g1 = await must("g1", api.post(`${W}/invoices`, govde([cek(100, "G1")]))); const g2 = await must("g2", api.post(`${W}/invoices`, govde([cek(100, "G2")])));
  await kart(canli(g2.id)[0].id, { serialNo: "G1", allowDuplicate: true });
  yaz("b11 ayrı fatura g1/g2 dokunmadan", [sonuc(await duz(g1.id, l => l)), sonuc(await duz(g2.id, l => l))]);
  yaz("b12 g2 tür senet", sonuc(await duz(g2.id, l => l.map(x => ({ ...x, instrument: "note" })))) + " " + nolar(g2.id));
  yaz("b13 g2 yeniden çek", sonuc(await duz(g2.id, l => l.map(x => ({ ...x, instrument: "cheque" })))) + " " + nolar(g2.id));
  // bayat kimlik: iki pencere
  const h = await must("h", api.post(`${W}/invoices`, govde([cek(100, "H1")]))); const bayat = (await oku(h.id)).payment.cheques;
  yaz("b14 ilk pencere", sonuc(await duz(h.id, l => l))); yaz("b14 ikinci pencere (bayat kimlik)", sonuc(await duz(h.id, () => bayat)) + " " + nolar(h.id));
  // başka faturanın çek kimliğiyle satır
  const baskasi = (await oku(g1.id)).payment.cheques[0];
  yaz("b15 başka faturanın kimliği, aynı no", sonuc(await duz(h.id, l => [...l, { ...baskasi, amount: 5 }])) + " " + nolar(h.id));
  // (3) aynı kimlik iki satır: ilki X'e değişir, ikincisi eski no
  const i = await must("i", api.post(`${W}/invoices`, govde([cek(100, "I1")])));
  yaz("c1 aynı kimlik: [I9, I1]", sonuc(await duz(i.id, ([a]) => [{ ...a, serialNo: "I9" }, { ...a, amount: 20 }])) + " " + nolar(i.id));
  // aynı kimlik + kart vadesi geçmiş
  const v = await must("v", api.post(`${W}/invoices`, govde([cek(100, "V1")]))); await must("vade", kart(canli(v.id)[0].id, { dueDate: "2026-10-01" }));
  yaz("c2 eski vadeli kimlik iki satır", sonuc(await duz(v.id, ([a]) => [a, { ...a, serialNo: "V2" }])).slice(0, 90) + " " + nolar(v.id));
  yaz("c3 dokunmadan", sonuc(await duz(v.id, l => l)).slice(0, 80));

  // (c) ret: her tablo önce = sonra (audit dahil), olay yayını, numara
  const tables = store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").map(r => r.name);
  const foto = () => Object.fromEntries(tables.map(n => { try { return [n, JSON.stringify(store.all(`SELECT * FROM "${n}"`))]; } catch { return [n, "?"]; } }));
  const farkli = (a, b) => tables.filter(n => a[n] !== b[n]);
  let olay = 0; const bus = app.context.events; const eskiPub = bus?.publish; if (eskiPub) bus.publish = (...x) => { olay++; return eskiPub.apply(bus, x); };
  const p = await must("p", api.post(`${W}/invoices`, govde([cek(100, "P1"), cek(100, "P2")], { cash: [{ amount: 60, method: "cash", lineKey: "i0" }] })));
  const dene = async (ad, is) => { const a = foto(); olay = 0; const r = await is(); yaz(ad, `${sonuc(r).slice(0, 60)} | değişen tablo: ${farkli(a, foto()).join(",") || "yok"} | olay ${olay}`); };
  await dene("r1 Düzenle ret (son satır, + peşin, miktar)", async () => { const d = await oku(p.id); return api.post(`${W}/invoices/${p.id}/edit`, { scenario: d.scenario, accountId: d.accountId, issueDate: d.issueDate, lines: [{ itemId: mal.id, qty: 12, unitPrice: 100, vatRate: 0 }], payment: { cash: [{ amount: 90, method: "cash", lineKey: "i0" }], cheques: d.payment.cheques.map((c, q) => (q ? { ...c, serialNo: "P1" } : c)), rest: "open" } }); });
  // (4) yeni fatura, taslağı kaydet, seçilenleri kaydet, tekrarlayan, kopya
  await dene("r2 yeni fatura iki aynı no", () => api.post(`${W}/invoices`, govde([cek(10, "Q1"), cek(10, "Q1")], { cash: [{ amount: 60, method: "cash" }] })));
  await dene("r3 yeni fatura başka evrakın no'su", () => api.post(`${W}/invoices`, govde([cek(10, "P1")])));
  await dene("r3b yeni fatura + allowDuplicate", () => api.post(`${W}/invoices`, { ...govde([cek(10, "P1")]), allowDuplicate: true }));
  await dene("r3c yeni fatura başka faturanın çek kimliğiyle", async () => api.post(`${W}/invoices`, govde((await oku(p.id)).payment.cheques)));
  const t1 = await must("t1", api.post(`${W}/invoices`, { ...govde([cek(10, "P1"), cek(11, "T1")]), status: "draft" }));
  await dene("r4 taslağı kaydet (ikiz)", () => api.post(`${W}/invoices/${t1.id}/issue`, {}));
  const t2 = await must("t2", api.post(`${W}/invoices`, { ...govde([cek(10, "T2"), cek(11, "T2")]), status: "draft" }));
  await dene("r5 taslağı kaydet (kendi içinde ikiz)", () => api.post(`${W}/invoices/${t2.id}/issue`, {}));
  const t3 = await must("t3", api.post(`${W}/invoices`, { ...govde([cek(10, "T3"), cek(11, "T4")]), status: "draft" }));
  for (const yol of [`${W}/invoices/issue-many`, `${W}/invoices/bulk-issue`, `${W}/invoices/batch-issue`]) { const r = await api.post(yol, { ids: [t1.id, t2.id, t3.id] }); if (r.status !== 404) { yaz(`s1 seçilenleri kaydet ${yol.split("/").pop()}`, JSON.stringify(r.data).slice(0, 500)); } }
  yaz("s2 taslak durumları", [t1, t2, t3].map(t => store.get("SELECT status FROM invoices WHERE id = ?", t.id).status));
  // alış: pasif hesap, hesabı değişen, tek hesap
  const alisG = (number, cheques, endorse = []) => ({ scenario: "goods_purchase", accountId: T.id, number, issueDate: "2026-10-02", lines: kalem, payment: { rest: "open", cheques, endorse } });
  const flag = { kind: "commercial", useCheque: true, useNote: true, opening: { date: "2026-10-01", amount: "100.000", confirmed: true } };
  const e = await must("hesapsız", api.post(`${W}/invoices`, alisG("A0", [cek(10, "E1", { bank: "Ziraat · Bir" })])));
  const H1 = await openAccount(api, { bankName: "Ziraat", name: "Bir", ...flag });
  yaz("a1 hesapsız eski çek + tek hesaptan aynı adla aynı no (yeni satır)", sonuc(await duz(e.id, l => [...l, { ...cek(5, "E1"), bank: "" }])) + " " + nolar(e.id));
  const a = await must("a", api.post(`${W}/invoices`, alisG("A1", [cek(10, "K1", { bankAccountId: H1.id }), cek(20, "K2", { bankAccountId: H1.id })])));
  const H2 = await openAccount(api, { bankName: "Garanti", name: "İki", ...flag });
  const a2 = await must("a2", api.post(`${W}/invoices`, alisG("A2", [cek(10, "K1", { bankAccountId: H2.id })])));
  yaz("a2 hesabı H1'e geçer, no çakışır", sonuc(await duz(a2.id, l => l.map(x => ({ ...x, bankAccountId: H1.id })))) + " " + nolar(a2.id));
  await must("onaylı", kart(canli(a.id)[1].id, { serialNo: "K1", allowDuplicate: true }));
  yaz("a3 onaylı çift dokunmadan", sonuc(await duz(a.id, l => l)) + " " + nolar(a.id));
  await must("pasif", api.post(`${BANK}/accounts/${H1.id}/status`, { status: "passive" }));
  yaz("a4 onaylı çift, hesap pasif", sonuc(await duz(a.id, l => l)) + " " + nolar(a.id));
  yaz("a5 pasifken yalnız biri H2'ye (A2'de K1 var)", sonuc(await duz(a.id, ([x, y]) => [x, { ...y, bankAccountId: H2.id }])) + " " + nolar(a.id));
  yaz("a6 pasifken no değişir", sonuc(await duz(a.id, ([x, y]) => [x, { ...y, serialNo: "K5" }])) + " " + nolar(a.id));
  yaz("a7 pasifken no geri K1", sonuc(await duz(a.id, ([x, y]) => [x, { ...y, serialNo: "K1" }])) + " " + nolar(a.id));
  await must("etkin", api.post(`${BANK}/accounts/${H1.id}/status`, { status: "active" }));
  // hesabın adı değişince: onaylı çift
  await kart(canli(a.id)[1].id, { serialNo: "K1", allowDuplicate: true });
  const hk = await must("hesap", api.get(`${BANK}/accounts/${H1.id}`)); const kok = hk.account || hk;
  yaz("a8 hesap adı değişir", sonuc(await api.put(`${BANK}/accounts/${H1.id}`, { ...kok, name: "Yeni Ad" })).slice(0, 120));
  yaz("a9 ad değişince dokunmadan", sonuc(await duz(a.id, l => l)) + " " + nolar(a.id));
  yaz("a10 ad değişince yeni satır aynı no", sonuc(await duz(a.id, l => [...l, { ...cek(5, "K1"), bank: "", bankAccountId: H1.id }])) + " " + nolar(a.id));
  // ciro: ciro edilen müşteri çeki ile verilen çek aynı no
  const mc = await must("mc", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: 15, issueDate: "2026-10-01", dueDate: "2026-12-01", accountId: M.id, serialNo: "CR1", bank: "Garanti · İki" }));
  const cr = await must("cr", api.post(`${W}/invoices`, alisG("A3", [cek(10, "CR2", { bankAccountId: H2.id })], [mc.id])));
  yaz("e1 verilen no = cirolu no", sonuc(await duz(cr.id, l => l.map(x => ({ ...x, serialNo: "CR1" })))) + " " + nolar(cr.id) + " ciro=" + store.get("SELECT status FROM cheques WHERE id = ?", mc.id).status);
  await dene("e2 cirolu faturada ret", () => duz(cr.id, l => [...l, { ...l[0], amount: 3 }]));
  const m = await must("mutabakat", api.get(`${W}/ledger/integrity`)); yaz("mutabakat", [m.ok, m.failures?.length || 0]);
  yaz("sayaçlar", store.all("SELECT kind, COUNT(*) AS n FROM invoices WHERE status = 'issued' GROUP BY kind").map(r => ({ ...r })));
  yaz("no sırası", store.all("SELECT number FROM invoices WHERE kind = 'sale' AND status = 'issued' ORDER BY number").map(r => r.number.slice(-3)).join(","));

  // (5b) sürüm belgesindeki yol: belge eski alıcıyla kalmış hâle GETİRİLİR (2.5.3'ün yazdığı ile aynı: yeni cari + eskinin alıcı bilgisi)
  const A = await cari("Ayşe Eski", { phone: "0500 111 22 33", address: "Eski Sokak 1", city: "Konya" }); const B = await cari("Bora Yeni"); const C = await cari("Can Ara", { address: "Ara Sokak", taxNo: "1234567890" });
  const N = await cari("Nihai Ara", { address: "N Sokak" });
  const bilgi = async id => { const d = await oku(id); const l = (await must("liste", api.get(`${W}/invoices?tab=all&limit=200`))).invoices.find(r => r.id === id); return [d.accountName, d.party.name, d.party.address, d.party.phone, d.party.taxNo, d.party.city, "liste:" + l.accountName, "keşideci:" + canli(id).map(c => c.drawer)]; };
  for (const ara of [C, N]) for (const cekli of [0, 1]) {
    const x = await must("x", api.post(`${W}/invoices`, govde(cekli ? [cek(10, `Z${ara.name[0]}`, { drawer: "" })] : [], { g: { accountId: A.id, issueDate: "2026-10-08" } })));
    await must("B'ye", duz(x.id, l => l, { accountId: B.id }));
    yaz(`d1 ${ara.name}/${cekli} B'ye geçince`, await bilgi(x.id));
    if (TAG !== "v253") { const eski = JSON.parse(store.get("SELECT party_json AS p FROM invoices WHERE id = ?", x.id).p); store.run("UPDATE invoices SET party_json = ? WHERE id = ?", JSON.stringify({ ...eski, name: "Ayşe Eski", address: "Eski Sokak 1", phone: "0500 111 22 33", city: "Konya" }), x.id); if (cekli) store.run("UPDATE cheques SET drawer = 'Ayşe Eski' WHERE invoice_id = ? AND deleted_at IS NULL", x.id); }
    yaz(`d2 ${ara.name}/${cekli} bozuk`, await bilgi(x.id));
    yaz(`d3 dokunmadan`, [sonuc(await duz(x.id, l => l)), ...(await bilgi(x.id))]);
    yaz(`d4 ara cari`, [sonuc(await duz(x.id, l => l, { accountId: ara.id })), ...(await bilgi(x.id))]);
    yaz(`d5 doğru cari`, [sonuc(await duz(x.id, l => l, { accountId: B.id })), ...(await bilgi(x.id))]);
  }
  // bozuk belge + Kapatılacak Fatura tahsilatı: yol çalışır mı
  const y = await must("y", api.post(`${W}/invoices`, govde([], { g: { accountId: B.id, issueDate: "2026-10-08" } })));
  await must("tahsilat", api.post(`${W}/accounts/${B.id}/entries`, { kind: "in", amount: "100", date: "2026-10-08", method: "cash", invoiceId: y.id }));
  yaz("d6 bağlı tahsilat varken ara cari", sonuc(await duz(y.id, l => l, { accountId: C.id })));
  // taslak yolu
  const tt = await must("tt", api.post(`${W}/invoices`, { ...govde([], { g: { accountId: B.id, issueDate: "2026-10-08" } }), status: "draft" }));
  const bz = JSON.parse(store.get("SELECT party_json AS p FROM invoices WHERE id = ?", tt.id).p); store.run("UPDATE invoices SET party_json = ? WHERE id = ?", JSON.stringify({ ...bz, name: "Ayşe Eski", address: "Eski Sokak 1" }), tt.id);
  for (const c of [C, B]) { const r = await api.put(`${W}/invoices/${tt.id}`, govde([], { g: { accountId: c.id, issueDate: "2026-10-08" } })); yaz(`d7 taslak ${c.name}`, [sonuc(r), ...(await bilgi(tt.id))]); }
  // (5a) Toplam Alacak = cari borcu + portföy çeki; yeni açık satış faturası yalnız cari üzerinden artırır
  const od = async () => { const d = await must("özet", api.get(`${W}/overview`)); return [d.receivable.total, d.receivable.accounts, d.receivable.cheques]; };
  const o1 = await od(); const yeniCari = await cari("Anlık Cari"); await must("f1000", api.post(`${W}/invoices`, govde([], { g: { accountId: yeniCari.id, issueDate: "2026-10-08" } }))); const o2 = await od();
  await must("f1000 çekli", api.post(`${W}/invoices`, govde([cek(400, "OV1")], { g: { accountId: yeniCari.id, issueDate: "2026-10-08" } }))); const o3 = await od();
  yaz("o Toplam Alacak [toplam,cari,çek] önce / +1000 açık fatura / +1000 (400 çekli)", [o1, o2, o3]);
} catch (error) { yaz("HATA", String(error?.stack || error).slice(0, 900)); process.exitCode = 1; } finally { await server.close(); }
