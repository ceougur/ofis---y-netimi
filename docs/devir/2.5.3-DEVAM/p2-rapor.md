# P2 — KDV devir ön denetimi ve iletileri (rapor taslağı)

ANA YANIT: henüz hazır değil.

SÜREN KOŞU: yok.

## 0. Durum günlüğü (UTC)
- 09:04 başladı; taban t253-d3e (5ec8fb376). Ortam: yük 1,2 / 4 çekirdek, bellek boş ~12 GB, disk boş ~13 GB.
- 09:30 çekirdek kodlandı (ortak taşıma yürüyüşü `server/lib/vat-carry.mjs`; ön izleme / liste / KDV Özeti / devir ön denetimi / devir planı aynı yürüyüşü okur). Testler ölçüm kilidini bekliyor
  (başka oturumun özel ölçüm kilidi — `yuk-kilit.sh`).

## 1. Mimari not — BAŞ MİMAR KARARI GEREKİYOR (ayrı satırın saklanması)
Aralık mahsubunun önceki yılın artığını AYRI satırla düşmesi (KB2-5 = A, S-O1K-1 = A) fişte ayrı tutar ister; `vat_offsets` tablosunda bu tutarın sütunu yok ve göç bu pakette yasak. Uygulanan
(göçsüz): ayrı pay fişin bugünkü artı farkından ESKİDEN BAŞLAYARAK çıkarılır (önce önceki yılın artığı, sonra yılın kendi azalışları). Devrin geçtiği her durumda kesin; aynı Aralık fişi hem
önceki yılın hem kendi yılının azalışını düşmüşken ikisinden biri SONRADAN değişirse hangi ayın artığı olduğu eskiden başlayarak okunur (ret yine çıkar, adımlar aynı; yalnız iletideki ay adı
farklı olabilir). KDV Mahsup Fişi penceresi (ön izleme + liste) ve devrin yeni yıl açılışı (dönem etiketi) ayrı satırı gösterir; Ana Defter'in maddesi (routes/ledger.mjs — P2'nin alanı
dışında) tek 191 satırı kalır (tutar ve denge aynı).
- A (öneri): sonraki pakette göçle `vat_offsets`'e önceki yıl payı sütunu (yazımda saklanır; defter maddesi iki satır).
- B: göçsüz türetme kalır (BİLİNEN SINIR).
