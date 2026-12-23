import { kur, bolum, bitir, ozet, must, W, BANK, openAccount, dbOku, fark, farkSatirlari } from "./ortak.mjs";
const k = await kur(); const { api, store } = k;
const mal = await k.urun("Mal", "10", 1000);
const L = (q = 10, p = 100, v = 0) => [{ itemId: mal.id, qty: q, unitPrice: p, vatRate: v }];
const ac = (name, ek = {}) => openAccount(api, { bankName: "Ziraat Bankası", name, kind: "commercial", opening: { date: "2026-09-01", amount: "100.000", confirmed: true }, ...ek });
const durum = (id, status) => api.post(`${BANK}/accounts/${id}/status`, { status });
const H = id => store.all("SELECT serial_no n, instrument t, bank b, bank_account_id h, note x FROM cheques WHERE invoice_id=? AND deleted_at IS NULL ORDER BY rowid", id).map(r => `${r.t}|${r.n}|${r.b}|${ad[r.h] || r.h || "-"}|${r.x}`);
const ad = {};
const ev = f => b => ({ ...b, payment: { ...b.payment, cheques: b.payment.cheques.map(f) } });
const eskiCek = await k.alis("2026-10-02", L(), { cheques: [{ instrument: "cheque", amount: 100, dueDate: "2026-12-15", serialNo: "HESAPSIZ", bank: "Elle Şube" }] });
const bir = await ac("Bir", { useCheque: true, useNote: true }); ad[bir.id] = "BIR";
await bolum("C1 hesapsız eski çek + tek hesap", async () => {
  console.log("  dokunmadan", ozet(await k.duzenle(eskiCek.id)), H(eskiCek.id));
  console.log("  senede çevir", ozet(await k.duzenle(eskiCek.id, ev(c => ({ ...c, instrument: "note", bankAccountId: "" })))), H(eskiCek.id));
  console.log("  çeke geri", ozet(await k.duzenle(eskiCek.id, ev(c => ({ ...c, instrument: "cheque", bankAccountId: "" })))), H(eskiCek.id));
});
const iki = await ac("Iki", { useCheque: true, useNote: true }); ad[iki.id] = "IKI";
const d = await k.alis("2026-10-03", L(), { cheques: [{ instrument: "cheque", amount: 200, dueDate: "2026-12-15", serialNo: "C", bankAccountId: bir.id }, { instrument: "note", amount: 200, dueDate: "2026-12-15", serialNo: "S", bank: "", bankAccountId: bir.id }] });
await bolum("C2 işareti kaldırılmış / pasif hesap", async () => {
  const h = await must("h", api.get(`${BANK}/accounts/${bir.id}`));
  console.log("  işaret kaldır", ozet(await api.put(`${BANK}/accounts/${bir.id}`, { ...h, useCheque: false, useNote: false })));
  console.log("  dokunmadan", ozet(await k.duzenle(d.id)), H(d.id));
  console.log("  çek → senet (hesap taşınır)", ozet(await k.duzenle(d.id, ev(c => ({ ...c, instrument: c.instrument === "cheque" ? "note" : "cheque" })))));
  console.log("  çek → senet (ekran gibi boş)", ozet(await k.duzenle(d.id, ev(c => ({ ...c, instrument: c.instrument === "cheque" ? "note" : "cheque", bankAccountId: "" })))), H(d.id));
  console.log("  pasif", ozet(await durum(bir.id, "passive")), "| dokunmadan", ozet(await k.duzenle(d.id)), H(d.id));
  console.log("  tarih değiş", ozet(await k.duzenle(d.id, b => ({ ...b, issueDate: "2026-10-04" }))), "| tutar değiş", ozet(await k.duzenle(d.id, ev(c => ({ ...c, amount: 150 })))), H(d.id));
  await durum(bir.id, "active"); await k.mutabik("C2");
});
await bolum("C3 havale / kredi kartı pasif", async () => {
  const kk = await openAccount(api, { bankName: "Yapı Kredi", name: "World", kind: "card", cardLast4: "1234", creditLimit: "50000", opening: { date: "2026-09-01", amount: "0", confirmed: true } }).catch(e => (console.log("  kart açılamadı", String(e.message).slice(0, 300)), null));
  const p = await k.alis("2026-10-05", L(), { cash: [{ amount: 100, method: "bank", bankAccountId: iki.id }, { amount: 50, method: "cash" }, ...(kk ? [{ amount: 150, method: "card", bankAccountId: kk.id }] : [])] });
  console.log("  pasif:", ozet(await durum(iki.id, "passive")), kk ? ozet(await durum(kk.id, "passive")) : "");
  const once = dbOku(store); console.log("  dokunmadan", ozet(await k.duzenle(p.id)), farkSatirlari(fark(once, dbOku(store))));
  const c = f => b => ({ ...b, payment: { ...b.payment, cash: b.payment.cash.map(f) } });
  console.log("  tutar:", ozet(await k.duzenle(p.id, c((x, i) => (i ? x : { ...x, amount: 90 }))))); console.log("  tarih:", ozet(await k.duzenle(p.id, b => ({ ...b, issueDate: "2026-10-06" })))); console.log("  yeni satır pasif:", ozet(await k.duzenle(p.id, b => ({ ...b, payment: { ...b.payment, cash: [b.payment.cash[0], b.payment.cash[1], { amount: 10, method: "bank", bankAccountId: iki.id, lineKey: "yeni" }] } }))));
  console.log("  satır sil (nakit):", ozet(await k.duzenle(p.id, b => ({ ...b, payment: { ...b.payment, cash: b.payment.cash.filter(x => x.method !== "cash") } })))); console.log("  yalnız not:", ozet(await k.duzenle(p.id, b => ({ ...b, note: "yeni not" }))));
  await durum(iki.id, "active"); if (kk) await durum(kk.id, "active"); await k.mutabik("C3");
});
await bolum("C4 POS pasif", async () => {
  const ph = await ac("PosHesap", { usePos: true }); const pos = (await must("pos", api.post(`${BANK}/pos`, { name: "P1", bankAccountId: ph.id, rates: [{ installments: 1, rate: "2" }, { installments: 3, rate: "5" }] }))).pos;
  const s = await k.satis("2026-10-08", L(), { cash: [{ amount: 400, method: "card", posId: pos.id, posInstallments: 3, authCode: "123456", cardLast4: "9876" }, { amount: 100, method: "cash" }] });
  console.log("  pasif:", ozet(await api.post(`${BANK}/pos/${pos.id}/status`, { status: "passive" })));
  const once = dbOku(store); console.log("  dokunmadan", ozet(await k.duzenle(s.id)), farkSatirlari(fark(once, dbOku(store))));
  const c = f => b => ({ ...b, payment: { ...b.payment, cash: b.payment.cash.map(f) } });
  console.log("  tutar:", ozet(await k.duzenle(s.id, c(x => (x.method === "card" ? { ...x, amount: 300 } : x))))); console.log("  tarih:", ozet(await k.duzenle(s.id, b => ({ ...b, issueDate: "2026-10-07", payment: { ...b.payment, dueDate: "2026-10-09" } })))); console.log("  taksit:", ozet(await k.duzenle(s.id, c(x => (x.method === "card" ? { ...x, posInstallments: 1 } : x))))); console.log("  provizyon:", ozet(await k.duzenle(s.id, c(x => (x.method === "card" ? { ...x, authCode: "999999" } : x)))));
  await k.mutabik("C4");
});
await bitir(k.server);
