import { dosyaAc, sirketAc, devir, acilislar, canli, yaz, kisa, H, kilitDene, removeTestDir } from "./ort.mjs";
const D = await dosyaAc("2026-06-01", { maxCompanies: 20 });
const F = {};
const adlar = { F0: "Aralık'ta düzelt, Ocak'ta kilit", F1: "kilit sonra düzelt (yanlış sıra)", F2: "Ocak düzelt → kilit → yeni yıl fiyatı", F3: "kilit var; düzelt; kaldır, yeniden koy", F4: "Ocak düzelt, kilit HİÇ yok", F5: "kilit var; düzelt; aynı günü yeniden kaydet (kaldırmadan)", F6: "kilit var, V'nin 2027 fiyatı 80 yapılmış; düzelt; kaldır-koy", F7: "30.11 kilidi; düzelt; 31.12'ye al", F8: "V'nin 2027 fiyatı değişmiş, kilit yok; düzelt; kilit", F9: "alış SİLİNMİŞ; Ocak düzelt → kilit" };
for (const k of Object.keys(adlar)) F[k] = await sirketAc(D, k);
const giris = (p, id, qty, f, date) => p.yaz("giriş", `stock/${id}/moves`, { kind: "in", qty: String(qty), unitPrice: String(f), date, pay: "none", note: "giriş" });
const fiyat = (p, id, f) => p.yaz("fiyat", `stock/${id}`, { unitPrice: String(f) }, "put");
const K = "2026-12-31";
const O = {};
for (const [k, p] of Object.entries(F)) {
  D.gun("2026-06-01");
  const o = O[k] = {};
  o.U = await p.urun("Ürün U", { unitPrice: "100" }); await giris(p, o.U, 10, 100, "2026-06-01");
  o.V = await p.urun("Ürün V", { unitPrice: "50" }); await giris(p, o.V, 10, 50, "2026-06-01");
  o.S = await p.cari("Satıcı", "supplier");
  D.gun("2026-12-20");
  o.f = await p.fatura(o.S, "2026-12-20", { kind: "purchase", lines: [{ name: "Ürün U", itemId: o.U, stockItemId: o.U, qty: 5, unitPrice: 1000, discountRate: 0, vatRate: 0 }] });
  D.gun("2026-12-22");
  if (k === "F9") { const s = await p.sil(o.f); if (s.status !== 200) yaz("sil", s); } else await p.iptal(o.f);
  o.kart = (await p.oku(`stock/${o.U}`)).item?.unitPrice;
}
yaz("iptalden sonra kart fiyatı", Object.fromEntries(Object.entries(O).map(([k, o]) => [k, o.kart])));
D.gun("2026-12-28"); await fiyat(F.F0, O.F0.U, 100);
await F.F7.kilit("2026-11-30");
D.gun("2027-01-02");
for (const k of ["F0", "F1", "F3", "F5", "F6"]) await F[k].kilit(K);
D.gun("2027-01-03");
for (const k of ["F6", "F8"]) await fiyat(F[k], O[k].V, 80);
D.gun("2027-01-04");
for (const k of ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9"]) await fiyat(F[k], O[k].U, 100);
for (const k of ["F2", "F7", "F8", "F9"]) await F[k].kilit(K);
for (const k of ["F3", "F6"]) { await F[k].kilit(""); await F[k].kilit(K); }
yaz("F5 aynı gün yeniden kaydet:", kisa(await kilitDene(F.F5, K), 300));
D.gun("2027-01-05"); await fiyat(F.F2, O.F2.V, 80); await fiyat(F.F2, O.F2.U, 150);
D.gun("2027-01-06");
for (const [k, p] of Object.entries(F)) await H(`${k} ${adlar[k]}`, async () => {
  const m = await p.rapor("stok-degeri").catch(e => ({ hata: e.message.slice(0, 100) }));
  const d = await devir(D, p);
  if (!d.ok) return yaz("DURDU", kisa(d, 900));
  yaz(acilislar(canli(D, p.company)).stok, "Mizan 153:", (await p.mizan())["153"], "uyarı:", kisa((d.uyari || []).map(u => u.baslik || u.title || u), 300));
  await p.mutabakat(k);
});
await D.close(); removeTestDir(D.yer.root);
