ANA YANIT HAZIR: f31b1bd51 (04:44 UTC)

# P3a raporu (taslak — bölümler eklendikçe gönderilir)

SÜREN KOŞU: dar test (değişen alanın testleri + kaynak tarayıcılar), sonra B 222 dar ekran düzeltmesi ve ekran görüntüleri.

## Ana yanıt özeti
- Çekirdek test: test/devir-p3a-rapor-253.test.mjs — yeni kodda UTC 7/7 ve Europe/Istanbul 7/7 yeşil; t253-taban ayrı kopyasında (/root/destek-ortam/p3a/eski-taban) UTC 7/7 KIRMIZI, nedenler beklenen: 'report.tableName yok', 'durmaRaporu yok', 'muhasebe /api/admin/devir/rapor 403 !== 200', bekleyen undefined !== 'devri-geri-al', 'D5.yedekAdi yok', devirli etiket 'Devir: …' ≠ 'Satış faturası …'.
