// Aralık'ta yanlış fiyatla yazılıp Ocak'ta iptal edilen alış: yıl sonu devrinde faturasız ürünün değeri. (S-D4B1-1 = A ile G4'ün kesiştiği yer.)
import { ac, kalem } from "./kabul-ortak.mjs";
for (const [ad, yanlis, iptalGun] of [["yanlış alış yok", 0, ""], ["yanlış alış, Ocak'ta iptal", 1000, "2027-01-05"], ["yanlış alış, Aralık'ta iptal", 1000, "2026-12-29"]]) {
  let x = await ac("2026-06-03");
  try {
    const u = await x.urun("HALI", 100);
    await x.ok("faturasız giriş", x.api.post(`/api/workspace/stock/${u}/moves`, { kind: "in", qty: "20", unitPrice: "100", pay: "none", date: "2026-06-03", note: "faturasız giriş" }));
    if (yanlis) {
      x.git("2026-12-28");
      const T = await x.cari("Tedarikçi", "supplier");
      const a = await x.fatura("purchase", T, "2026-12-28", [{ itemId: u, name: "HALI", unit: "Adet", qty: 1, unitPrice: yanlis, discountRate: 0, vatRate: 20 }]);
      console.log(ad, "| alıştan sonra kart fiyatı", x.store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", u).p);
      x.git(iptalGun);
      const r = await x.iptal(a.id);
      console.log(ad, "| iptal", r.status, r.status === 200 ? "" : r.error, "| kart fiyatı", x.store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", u).p, "| geçmiş", JSON.stringify(x.store.all("SELECT old_price AS o, new_price AS n, changed_at AS t FROM stock_price_history WHERE item_id = ? ORDER BY id", u)));
    }
    x.git("2027-01-06");
    const y = await x.devret("2027-01-06");
    x = y;
    console.log(ad, "| yeni yıl açılışı", JSON.stringify(y.store.all("SELECT qty, unit_price AS f, amount FROM stock_moves WHERE is_opening = 1")), "| 153", JSON.stringify(await y.mizan("", ["153"])));
  } catch (e) { console.log(ad, "HATA", String(e.message).slice(0, 400)); }
  finally { await x.kapat(); }
}
