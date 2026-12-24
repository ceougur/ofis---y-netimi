// 2.5.2 A 20 (H1) — ön izleme sonucunun Devri Başlat'ın okuduğu KÜÇÜK özeti (ana iş parçacığı 100 bin satırda ~28 MB'lık sonucu yeniden ayrıştırmasın — ölçüm
// docs/devir/2.5.2-DEVAM/hiz20-rapor.md). Özet sonucun AYNI alanlarının aynı yapıdaki alt kümesidir: başlatma (routes/devir.mjs startApply) yalnız
// onDenetim.durdurur, plan.newYear.banka ve plan.meta.veriSurumu okur. Eşdeğerlik: test/devir-hiz-onizleme.test.mjs (özet = sonucun bu alanları, bayt bayt).
export const OZET_ALANLARI = Object.freeze(["onDenetim.durdurur", "plan.newYear.banka", "plan.meta.veriSurumu"]);

/** data: runPreview'un dönüşü (ya da JSON'dan ayrıştırılmış hâli) → { onDenetim: { durdurur }, plan: { newYear: { banka }, meta: { veriSurumu } } } (olmayan alan yazılmaz). */
export function previewOzeti(data) {
  const out = {};
  if (data?.onDenetim && "durdurur" in data.onDenetim) out.onDenetim = { durdurur: data.onDenetim.durdurur };
  const plan = data?.plan;
  if (plan) {
    out.plan = {};
    if (plan.newYear && "banka" in plan.newYear) out.plan.newYear = { banka: plan.newYear.banka };
    if (plan.meta && "veriSurumu" in plan.meta) out.plan.meta = { veriSurumu: plan.meta.veriSurumu };
  }
  return out;
}
