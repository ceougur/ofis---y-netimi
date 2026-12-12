ANA YANIT HAZIR: e370fbe29 (çekirdek + hücreler) · 5cf9b5941 (v2.5.1 karşılaştırma + P0 uyarlaması) · kanıt a1098f39a, 6ae4e0b53 (08:06 UTC)

# 2.5.3 P1 — İadenin Kestiği Taksit Kaydı — rapor taslağı

SÜREN KOŞU: yok (bu satır her uzun koşudan önce güncellenir)

## Ana yanıt özeti
- Kilit sonrası satış iadesi (yazım anı işaretli) yazıldığı işlemde kestiği taksitleri kalıcı kayda yazar (heldCutItems); kuyruk kaydı olan iadeyi kayıttaki taksitlere kapatır (kart tahsilatından ÖNCE); iptal / tahsilat silme / kilit kaldır–koy kaydı DEĞİŞTİRMEZ (S-FARK251-1 = B).
- Kilit kalkınca kart kayıttaki taksitlerden küçülür (shrinkListed); fazlası eski yolla (splitCuts).
- hayalet7 15.02 gecikmiş 1.300 (2.5.2: 1.000) — test H1/V1.
- Eski kod kırmızısı (t253-d3d): 0/8; v2.5.1 gerçek kodunda V1–V4 yeşil (4/4) — kâhin olarak eski sürüm.
- Mutantlar: a (kayıt anlık durumdan) 8/8 düştü; b (iptal yeniden dağıtır) H1,H2,V1,V2 düştü; c (tahsilat silme kaydı değiştirir) H3,H4,V3,V4 düştü.

(Ayrıntılı bölümler sonraki commit'lerde.)
