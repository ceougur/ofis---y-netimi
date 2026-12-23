import { kur, bolum, bitir, ozet, must, W } from "./ortak.mjs";
const k = await kur(); const { api, store } = k;
const L = (id, q, p, v = 20, ek = {}) => ({ itemId: id, qty: q, unitPrice: p, vatRate: v, ...ek });
const fiyat = (p, i = 0) => b => ({ ...b, lines: b.lines.map((l, j) => (j === i ? { ...l, unitPrice: p } : l)) });
const H = id => store.get("SELECT COUNT(*) n FROM stock_price_history WHERE item_id=?", id)?.n;
await bolum("B1 tek alış fiyat düzelt / geri al / miktar / iskonto / KDV dahil", async () => {
  const m = await k.urun("B1"); const d = await k.alis("2026-10-02", [L(m.id, 7, 100)]);
  const y = async (ad, f) => console.log(`  ${ad}:`, ozet(await k.duzenle(d.id, f)), "kart", k.kart(m.id), "geçmiş", H(m.id));
  await y("dokunmadan", b => b); await y("100→120", fiyat(120)); await y("120→90,5", fiyat(90.5)); await y("miktar 9", b => ({ ...b, lines: b.lines.map(l => ({ ...l, qty: 9 })) }));
  await y("satır iskontosu %10", b => ({ ...b, lines: b.lines.map(l => ({ ...l, discountRate: 10 })) })); await y("belge iskontosu %5", b => ({ ...b, discountRate: 5 })); await y("KDV dahil", b => ({ ...b, pricesIncludeVat: true })); await y("miktar 13", b => ({ ...b, lines: b.lines.map(l => ({ ...l, qty: 13 })) }));
  await k.mutabik("B1");
});
await bolum("B2 aynı ürün iki kalem", async () => {
  const m = await k.urun("B2"); const d = await k.alis("2026-10-02", [L(m.id, 5, 50), L(m.id, 5, 60)]);
  const y = async (ad, f) => console.log(`  ${ad}:`, ozet(await k.duzenle(d.id, f)), "kart", k.kart(m.id));
  await y("dokunmadan", b => b); await y("ilk kalem 50→55", fiyat(55)); await y("sıra değiştir", b => ({ ...b, lines: [...b.lines].reverse() })); await y("son kalemi sil", b => ({ ...b, lines: b.lines.slice(0, 1) })); await y("kalem ekle 70", b => ({ ...b, lines: [...b.lines, L(m.id, 1, 70)] }));
});
await bolum("B3 iki alış arası; ürün değişimi; döviz", async () => {
  const m = await k.urun("B3"), n = await k.urun("B3n", "33"); const a = await k.alis("2026-10-01", [L(m.id, 5, 50)]); const b1 = await k.alis("2026-10-05", [L(m.id, 5, 60)]);
  const y = async (ad, id, f) => console.log(`  ${ad}:`, ozet(await k.duzenle(id, f)), "kart", k.kart(m.id), k.kart(n.id));
  await y("eski alış fiyat", a.id, fiyat(52)); await y("son alış fiyat", b1.id, fiyat(65)); await y("eski alışta ürün değiş", a.id, b => ({ ...b, lines: b.lines.map(l => ({ ...l, itemId: n.id, name: "B3n", unitPrice: 44 })) })); await y("ürünü geri değiş", a.id, b => ({ ...b, lines: b.lines.map(l => ({ ...l, itemId: m.id, name: "B3", unitPrice: 44 })) }));
  const u = await k.urun("USD"); const d = await k.alis("2026-10-02", [L(u.id, 3, 10)], {}, { currency: "USD", rate: "40,1234" }); console.log("  USD ilk", k.kart(u.id), (await k.oku(d.id)).rate);
  console.log("  USD dokunmadan", ozet(await k.duzenle(d.id)), k.kart(u.id)); console.log("  USD kur 41", ozet(await k.duzenle(d.id, b => ({ ...b, rate: "41" }))), k.kart(u.id));
});
await bolum("B4 ucuz ürün (yarım kuruştan küçük fark)", async () => {
  const m = await k.urun("Vida"); const a = await k.alis("2026-10-01", [L(m.id, 100000, 0.012)]); await k.alis("2026-10-05", [L(m.id, 100000, 0.015)]);
  console.log("  kart", k.kart(m.id)); console.log("  eski alış 0,012→0,011:", ozet(await k.duzenle(a.id, fiyat(0.011))), k.kart(m.id));
});
await bolum("B5 satış maliyeti", async () => {
  const m = await k.urun("B5", "20", 100), n = await k.urun("B5n", "7", 100), h = await must("hizmet", api.post(`${W}/stock`, { name: "Hizmet", unit: "Adet", kind: "service", unitPrice: "3", salePrice: "10" }));
  const d = await k.satis("2026-10-03", [L(m.id, 4, 50), L(m.id, 2, 40), { itemId: h.id, qty: 1, unitPrice: 10, vatRate: 20 }]);
  console.log("  ilk", k.maliyet(d.id)); await k.fiyatYaz(m.id, "30"); await k.fiyatYaz(n.id, "9"); await must("hizmet fiyat", api.put(`${W}/stock/${h.id}`, { ...(await must("o", api.get(`${W}/stock/${h.id}`))), unitPrice: "5" }));
  const y = async (ad, f, ek) => console.log(`  ${ad}:`, ozet(await k.duzenle(d.id, f, ek)), k.maliyet(d.id));
  await y("dokunmadan", b => b); await y("kalem ekle", b => ({ ...b, lines: [...b.lines, L(m.id, 1, 45)] })); await y("ilk kalemi n yap", b => ({ ...b, lines: b.lines.map((l, i) => (i ? l : { ...l, itemId: n.id, name: "B5n" })) })); await y("n'i m yap", b => ({ ...b, lines: b.lines.map((l, i) => (i ? l : { ...l, itemId: m.id, name: "B5" })) })); await y("bütün m'leri sil, sonra", b => ({ ...b, lines: [L(n.id, 1, 40)] })); await y("m yeniden", b => ({ ...b, lines: [L(m.id, 1, 40)] }));
  const kr = await api.get(`${W}/reports/profitability?from=2026-10-01&to=2026-10-31`); console.log("  kârlılık", kr.status, JSON.stringify(kr.data).slice(0, 200));
  await k.mutabik("B5");
});
await bolum("B6 iade belgesi düzenle, ürün silinmiş, alıştan iade", async () => {
  const m = await k.urun("B6"); const d = await k.alis("2026-10-02", [L(m.id, 10, 100)]);
  const al = (await k.oku(d.id)).lines[0]; const iade = await must("iade", api.post(`${W}/invoices`, { scenario: "purchase_return", kind: "purchase_return", originalId: d.id, accountId: k.tedarikci.id, issueDate: "2026-10-04", lines: [{ originLineId: al.id, qty: 2 }], payment: {} }));
  await k.fiyatYaz(m.id, "123"); console.log("  iade düzenle:", ozet(await k.duzenle(iade.id)), "kart", k.kart(m.id));
  const s = await k.satis("2026-10-05", [L(m.id, 5, 200)]); const sl = (await k.oku(s.id)).lines[0]; const si = await must("satış iade", api.post(`${W}/invoices`, { scenario: "sale_return", kind: "sale_return", originalId: s.id, accountId: k.musteri.id, issueDate: "2026-10-06", lines: [{ originLineId: sl.id, qty: 1 }], payment: {} }));
  console.log("  satış iade düzenle:", ozet(await k.duzenle(si.id)), "kart", k.kart(m.id), k.maliyet(s.id), k.maliyet(si.id));
  const x = await k.urun("B6x"); const dx = await k.alis("2026-10-02", [L(x.id, 1, 100)]); console.log("  ürün sil:", ozet(await api.del?.(`${W}/stock/${x.id}`) ?? { status: 0 })); console.log("  düzenle:", ozet(await k.duzenle(dx.id)));
  await k.mutabik("B6");
});
await bitir(k.server);
