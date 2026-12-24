<!-- dk-go-hesap ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T10:21:07 UTC) -->

**YÜKSEK / ORTA bulgu YOK** (DÜŞÜK de yok). İncelenen: t255-zemin..3b2a12b9a, hesap yarısı.

**İddialar**
- **G1 çürütülemedi:** vadesi gelmemiş, çekli, avanslı, iadeli, 0,01 ve çok büyük tutarlı sınıflarda bölünme elle hesapla aynı (`hedef1`: 58 denetim, UTC + İstanbul).
- **G2 çürütülemedi:** tutar, tarih, cari, yöntem ve kutu birleşimleri doğru. Dokunmadan kaydet hareket ve cari satırını değiştirmiyor. Kasa, kilit, benzer işlem ve eski sürüm reddinde veri aynı kalıyor.
- **G3 çürütülemedi:** sil + geri al aynı kimlik, tutar ve sırayı veriyor. v2.5.4'te silinmiş 5 kayıt da döndü.
- **G4 çürütülemedi:** 500 kalem yazıldı; biri bayatsa hiçbiri yazılmıyor. Dört eşzamanlı istekte tek yazım oldu.
- **G5 çürütülemedi:** rastgele üreteç 16 tohumda 'fark yok', Mutabakat yeşil. İndirim 611, Diğer 770.90. Kilitli v2.5.4 verisi yeni kodda uyarısız.
- **G6 çürütülemedi:** ekstre (ekran / PDF / Excel), hareketler, mizan, Gider Raporu, Kasa, Vade Takip ve zil tutarlı.
- **G7 çürütülemedi:** 500 avans + 1.400 borçta kart 1.900, ekstre iletisi 1.400. Ödeme Hatırlatma'nın gönderim kuyruğunu koşmadım; yalnız kart alanını okudum.
- **G8 çürütülemedi:** bakiyeyi sıfırlayan 600 sorusuz geçiyor, 600,01 soruluyor.
- **G9 çürütülemedi:** personel 403, oturumsuz 401, şirketler arası sızma yok.
- **G10 çürütülemedi:** v2.5.4 verisi iki kodla açıldı, 340 yanıt karşılaştırıldı. Fark yalnız yeni alanlar, 'Verilen Avans' adı, Gider Raporu'nun yeni sütunu ve S-255-14 satırı.
- **G11 kısmen:** 12 mutanttan 8'i yakalandı, 4'ü yaşadı. Değişen iki beklenti karara uygun, fark gizlemiyor.
- **Devir:** bu kodla devredilen dosyanın bakiye, gecikmiş ve hatırlatması devredilmemiş ikiziyle aynı. v2.5.4 ile devredilmiş dosyada yeni kayıt ve Devri Yenile de Mutabakat'ta yeşil.

**Karar çelişkisi:** bulunmadı; S96'nın adını S-PG-6 değiştiriyor, sayılar aynı. Aramayı anahtar sözcükle yaptım; sürüm iş listelerinin C / D'si taranmadı.

**KULLANICIYA SORULMALI:** yok. **DOĞRULANMADI:** yok.

**SONRAKİ SÜRÜME**
1. Test boşluğu (yaşayan mutantlar):
   - Kilit gününün kendisindeki ödeme: program doğru.
   - POS İadesi'nin avans sayılmaması: program doğru.
   - `openPayableAt`'in mahsup tarih süzgeci: farkını gösteren örnek bulamadım.
   - Dördüncü mutant bence eşdeğer.
2. Eskiden var: Mahsup Et'li caride Dönem Kilidi konunca bakiye −6.369,05 iken Vade Takip −6.134,51 gösteriyor. t255-zemin'de gider ödemesi olmadan da aynı (`k21b.mjs`); nedenini araştırmadım.

**DENENMEYEN**
- Ekran, eşleşmiş gerçek telefon (mobil uç yönetici / personel oturumuyla denendi), hız.
- Yedek geri yükleme, Şirket Verisini Sıfırla, Devri Geri Al, Gider Raporu PDF / Excel.
- Üreteçte alış iadesi, çek ve banka yok; bunlar tek tek denendi.
- Mutantlar yalnız dört paket test dosyasıyla koştu.

**Koşu notu:** `hedef2`, `hedef4` ve `bosluk` ÇIKIŞ 1 verir; nedeni benim yanlış beklentilerim, raporda açıklı. Bir ortam değişkenim (`YER`) yük betiğininkiyle çakıştı; o koşular yer sınırının dışında kalmış olabilir, sonuçlarını attım. Eski kod ağacı `/root/destek-ortam/dk-go-hesap/eski` duruyor.

Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a65b6154ea98d31b4/docs/devir/2.5.5-DEVAM/dk-go-hesap-rapor.md` (betikler yanındaki `dk-go-hesap-betik/` klasöründe). Yedek dalı `claude/ajan-255-dk-go-hesap`, ucu **519ace300**.
