import os
T = os.environ['T']
ANA = '/home/user/ofis---y-netimi'
p = ANA + '/docs/2.5.2-IS-LISTESI.md'
L = open(p, encoding='utf-8').read().split('\n')
D = ("- BAŞ MİMAR KARARI 04.12.2026 " + T + " UTC — BM-DKBKT3-1 (BKT-3 + 818d875db TEK DAR KONTROLÜ BİTTİ ~10:05 UTC — fark t252-bkt3-birlesim "
 "(f1a325716; eski = birinci ebeveyn 1be55d8c7) + 818d875db; görev metni dk-bkt3-istem.txt; ajanın betikleri / ham çıktısı / ekran görüntüleri not "
 "defteri dk-bkt3/ → yedek dalı claude/ajan-252-ana c4b6686b7; kullanıcıya gösterilir, değiştirebilir): AJANIN BİLDİRDİĞİ (ana oturum yeniden "
 "üretmeden KANIT SAYILMAZ — ders 16): (1) ORTA-A GERİLEME (BKT-3'ün Rapor Merkezi değişikliği): ön izleme isteği bir kez ağ hatasıyla düşünce "
 "sonraki her para olayı ana alanı BAŞTAN kuruyor — T1: kullanıcı Başlangıç'a 15.01.2026 yazmış, Ön İzle'ye basmamış; başka kullanıcının nakit "
 "tahsilatından sonra YENİ: kutu bugüne döndü, odak kayboldu, ana alan 2 kez kuruldu, 1 ön izleme isteği; ESKİ: kutu 15.01.2026'da kaldı, odak "
 "yerinde, 0 / 0. T2: ön izleme düştükten sonra Cari Ekstre seçilip cari aramaya 'Al' yazılmış; 3 para olayından sonra YENİ: arama boşaldı, öneri "
 "listesi kapandı, ana alan 4 kez kuruldu; ESKİ: yerinde. Cari isteyen raporda cari seçilene kadar HER para olayında; bağlantı gelince yapılan "
 "eşitlemede de (BKT-3'ün amaçladığı yol) — kullanıcının 'tarih yazarken ekran yenileniyor' şikâyetiyle (madde 26) AYNI sınıf. Ajanın kök neden "
 "okuması: ön izleme düştü işareti boş ön izlemeli ekranı canlı yenilemeye açıyor, sessiz yenileme tam çizim yapıyor, cari isteyen raporda istek "
 "atmadan yeniden çiziliyor, işaret rapor değişince silinmiyor. (2) DÜŞÜK-1 (yalnız hata durumunda): kalıcı 5xx veren bir okuma merkezi işaret "
 "yüzünden her planlı yenilemede tam eşitleme (4 yenilemede 127 istek; eski 0) ve Rapor Merkezi'nde her para olayında tekrarlanan 'Sunucu işlemi "
 "tamamlayamadı.' bildirimi (5 olayda 7; eski 0); sıkı döngü yok; normal kullanımda iz yok (11 ekran + 3 planlı yenileme: eşitleme 0, eski = yeni). "
 "(3) DÜŞÜK-2: BKT-3 birim testinde kuruşlu veri yok (ders 59) — ürün kuruşlu veride doğru (0,10 + 0,20 = 0,30; eski 0,20). (4) S-BKT2-1 = A "
 "(sunucu) DOĞRULANDI: iki TZ × iki tarih (ayın 1'i / pazar 2026-11-01, yıl dönümü 2027-01-01) Bugün / Dün / Bu Hafta / Bu Ay / Bu Yıl ve "
 "Silinenler'den geri getirmede Liste kartı = 'Bu Dönemde Ödeme Yapanlar' = Grup Özeti (işaretli ve işaretsiz) = grup raporu = Cari Bazında "
 "Tahsilat; eski kodda dört koşu kırmızı (ayırt edici); Taksit Tahsilatları değişmedi; WhatsApp 'kime kaç kez' kuralına dokunan yok. (5) 818d875db "
 "temiz (geri alınınca lisans taraması kırmızı — dişi var); CI / yayın / npm listeleri tamam. KULLANICIYA SORULMALI: ajan 'yok' dedi (ekran ve yük "
 "davranışı, para kuralı değil). BAŞ MİMAR OKUMASI: BKT ailesinde İKİ DAR KONTROL ÜST ÜSTE GERİLEME (BM-DKBKT2-1 ORTA-1 → düzeltmesi BKT-3 → bu "
 "dar kontrolün ORTA-A) → ders 46 / 53 (c) FREN SORUSU: ORTA-A ana oturumca yeniden üretilince 'nasıl ilerleyelim' sorusu (S-DKBKT3-1) kullanıcıya "
 "sorulur ve BEKLENİR; 5 dk yetkisi ve 'önerini uygula' kuralı UYGULANMAZ; yanıta kadar BKT ailesinde yeni tur başlatılmaz. YENİDEN ÜRETİM: "
 "k252-dkbkt3/yeniden.sh (YENİ f1a325716, ESKİ 1be55d8c7, iki TZ, ajanın betiği ana oturumun kopyalarında) — yük 4'ün altına inince. BKT-2 (madde 26) "
 "ve BKT-3 bu soruya kadar AÇIK; çalışma dalındaki kod yayında değil.")
j = len(L)
while j > 0 and L[j-1].strip() == '':
    j -= 1
assert L[j-1].startswith('- BAŞ MİMAR KARARI 04.12.2026 ') and 'BM-CI-2' in L[j-1][:80], L[j-1][:80]
L.insert(j, D)
open(p, 'w', encoding='utf-8').write('\n'.join(L))
k = ANA + '/docs/2.5.2-IS-LISTESI-KAYIT.md'
K = open(k, encoding='utf-8').read().rstrip('\n')
K += ("\n- 04.12.2026 " + T + " UTC — BKT-3 + 818d875db TEK DAR KONTROLÜ BİTTİ (D BM-DKBKT3-1): ORTA-A GERİLEME (Rapor Merkezi'nde düşen ön izlemeden "
 "sonra her para olayı yazılan tarihi / cari aramasını siliyor) + DÜŞÜK-1 / DÜŞÜK-2; S-BKT2-1 = A sunucu tarafı doğrulandı. Ajanın not defteri yedek "
 "dalında (c4b6686b7); ajan ağacı kaldırıldı. BKT ailesinde iki dar kontrol üst üste gerileme → yeniden üretimden sonra FREN SORUSU (S-DKBKT3-1). "
 "Yeniden üretim yük düşünce (yük 5,2 / 4). KC-35 + SE2: kaynak tarayıcılar 71 / 71 GEÇTİ (09:55); MU-3 YAKALANDI (26 kırmızı; POS tahsilatı yok → "
 "i1 / i2 / i3 ve bakiye farkları — beklenen neden); MU-4 / MU-5 yük nedeniyle ertelendi.\n")
open(k, 'w', encoding='utf-8').write(K)
print('tamam')
