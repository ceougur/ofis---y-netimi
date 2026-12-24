// 2.5.5 — Gider Ödemesi'nin karşılık satırı ile ödemesi borç sırasında birbirini kapatır (S-PG-1 = A, tasarım BM-PG-1): çift, kuyruğun girdisi kurulurken satırlardan çıkarılır; cari
// defteri ve ekstre çifti gösterir. Gider Ödemesi yazılana kadar karşılık satırı yoktur → satırlar olduğu gibi döner.
/** Carinin defter satırları, gider karşılıkları olmadan. Karşılık yoksa AYNI dizi döner. */
export const withoutExpensePairs = lines => lines;
