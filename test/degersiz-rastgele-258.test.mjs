// 2.5.8 iş 8, ET-65 ve iş 6 — Değersiz Alacak ağırlıklı rastgele diziler (test/fixtures/degersiz-rastgele-258.mjs). Üç ölçü:
//   model: her faturanın ve taksitin kalanı, programın kodundan bağımsız kısa kuyrukla aynı (S-258-50 = A) · ikiz: geri alınan işlem hiç yapılmamış gibi ·
//   kural: iade / iptal yalnız değersiz yazılmış tutarın altına inerken durur, öbür hiçbir durumda durmaz (S-258-27 = A).
// Dökümün sonucu değiştirdiği dizi ya da kuralın durdurduğu işlem yoksa ölçü dişsizdir: onlar da sayılır. Çoğaltma: DEGERSIZ_TOHUM, DEGERSIZ_CARI, DEGERSIZ_BOY.
import assert from "node:assert/strict";
import { it } from "node:test";
import { degersizRastgele } from "./fixtures/degersiz-rastgele-258.mjs";

const adet = Number(process.env.DEGERSIZ_CARI || 16);
const boy = Number(process.env.DEGERSIZ_BOY || 16);
for (const tohum of (process.env.DEGERSIZ_TOHUM || "1,202").split(",").map(Number)) {
  it(`tohum ${tohum} (${adet} müşteri × en az ${boy} adım, ikiziyle)`, { timeout: 600_000 }, async () => {
    const r = await degersizRastgele({ tohum, adet, boy });
    assert.deepEqual([r.modelFark, r.ikizFark, r.kuralFark], [[], [], []]);
    assert.ok(r.dokumEtkili > 0 && r.kuralRet > 0 && r.ikiz > 0 && r.model > adet, JSON.stringify({ ...r, dokumler: undefined }));
  });
}
