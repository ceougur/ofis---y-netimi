# 2.5.8 / KURTARMA — rapor, 1. ADIM (15/4)

Kapsam: YALNIZ 1. adım. 2–5. adımlara (15/1, 15/6, 15/2, 15/3) dokunulmadı. Göç yok. Dal `ajan-258-kurtarma`, taban `1af48b506`.

## 1. Sonuç
Yönetim › Silinenler artık bütün silinenleri gösterir (1.000 sınırı kalktı); arama kutusu, Tür, Kişi, Başlangıç / Bitiş ve 50'şer satırlık sayfalama geldi. Süzgeç sunucuda, bütün kayda uygulanır; kendi listesini modülünden veren türler (cari, kart, stok, çek, teklif, sipariş) ile içeriği Silinenler'e yazılanlar aynı kuraldan geçer.
Sorgusuz `GET /api/admin/trash` eski düz diziyi döner. Sorgu (`q, type, from, to, user, page`; `tz`) verilirse yanıt `{ rows, total, page, pages, size, people }`.

## 2. Kabul tablosu
| Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|
| Kasa hareketi silindi, sonra 1.004 not silindi: listedeki satır | 1.000, kasa hareketi yok | 1.005, son sayfada | 1.005 |
| "1.250,50" araması (ekran, 1.010 silinen) | arama yok | 1 satır | 1 |
| "250,50" araması aynı veride | – | 0 | 0 |
| Tür = Tahsilat ve Kasa, cari kartından alınan tahsilat | listeden düşüyor | görünür | görünür |
| 27.11 00.30'da silinen, Başlangıç 27.11 (tarayıcı İstanbul, sunucu UTC) | – | bulunur, satırda 27.11 | aynı gün |
| 21. sayfadaki tek satır geri yüklenince | – | 20. sayfa, "951–1.000 / 1.000" | dolu sayfa |

## 3. Değişen dosyalar
- `server/lib/trash-list.mjs` (yeni): tür grupları, sıra, arama, süzgeç, sayfa. `server/lib/trash.mjs`: sınır kalktı; içeriğin bütünü yerine satırda yazan dört alan okunur. `server/routes/trash.mjs`: sorgulu yanıt; belgenin dosyası yalnız gösterilen satırda denetlenir.
- `server/routes/{accounts,stock,cheques,offers}.mjs`: silinen listesine silenin kimliği eklendi (yanıta yazılmaz). `server/lib/audit-log.mjs`: iki yardımcı dışa açıldı, davranış aynı.
- `client/admin.html`, `client/assets/admin.js`; `admin.css`'ten kullanılmayan `.adm-filter` kalktı. Süzgeç satırı Değişiklik Geçmişi'yle aynı stil kuralını, sayfa düğmeleri aynı işlevi kullanır.
- Testler: `test/silinenler-arama-258.test.mjs`, `test/e2e/senaryo-silinenler-258.mjs`; package.json, ci.yml adımı, `--beklenen`, release.yml.

Seçimler (plan susuyordu, "değerlendir"):
- Arama yalnız satırda GÖRÜNEN ada ve ayrıntıya bakar; satırda yazmayan bilgi (ör. faturanın kalemi) aramayla öğrenilmez.
- Kuruş yazılırsa tutar tam tutar; yazılmazsa lirası ("1250" → 1.250,00 ve 1.250,50). "300", 1.300,00'ü getirmez.
- Cari hareketi hem Cariler'de hem Tahsilat ve Kasa'da çıkar.
- Gün, tarayıcının saat dilimindedir (`tz`), satırda yazan günle aynı. Değişiklik Geçmişi sunucunun gününü kullanır; aynı bilgisayarda ikisi aynıdır.
- Aynı anda silinenlerin sırası artık kurala bağlı; eski sırayla aynı (20.000 rastgele dizide fark 0).

## 4. Beklentisi değişen test
Yok.

## 5. Kırmızı / yeşil
- Yeni test: yeni kodda 16 / 16 (TZ=UTC ve TZ=Europe/Istanbul). Eski kodda düz liste testi "1000 !== 1005", sayfa / süzgeç testleri "yanıt sayfadır (rows, total, page)", bozuk içerikli satırda 500. Saf parça testleri eski kodda işlev olmadığı için düşer (davranış kanıtı değil). "Sorgusuz yanıt aynı alanlarla" testi eski kodda da yeşildir: koruma testidir.
- Elle mutasyon 11 / 11 yakalandı: sınır geri, süzgeç yalnız ilk sayfada, toplam süzgeçten önce, sıra, saat dilimi, kişi listesi, tutarın metin gibi aranması, cari hareketi grubu, stokta silen, sayfa kırpma, yetkinin sayfalı yanıtta atlanması.
- Eşdeğerlik: eski kodla üretilen veride düz yanıt eski ve yeni kodda BAYTI BAYTINA aynı (1.000 satır, 340.111 bayt; 5.000 satır, 1.703.711 bayt — ikincisinde eski kopyanın yalnız sınırı kaldırıldı).
- Süre (5.000 silinmiş, makine yükü 9): sayfa 0,24–0,38 sn, arama 0,36–0,56 sn; ölçüt ≤ 1 sn. Yük altında alındı, kabul ölçümü değildir.

## 6. Denenen / denenmeyen / sınırlar
DENENEN: planın listesi (1.001. satır, aynı adlı iki cari, İ / ı, "1.250,50" = "1250,5", silinmiş kullanıcının sildiği, arama açıkken geri yükleme, eksik / bozuk eski satır, 5.000 satır); türlerin hepsi kendi süzgecinde ve Tümü'nde; toplam = bütün sayfalar; yetkisize 403; aynı saniyede 1.004 satır; iki şirket; devredilmiş yılın arşivi (okunur, geri yükleme 403).
Komşu: 117 test dosyası, 1.962 test, 0 kırmızı, 0 atlanan. Ekran: yeni `senaryo-silinenler-258` ci.yml satırıyla 105 / 105 GEÇTİ (1366 × 768 ve 390 × 844 görüntülerine bakıldı); `gecmis-257` 30, `217` 69, `iz5-230` 44, `supheli-230` 67, `cari-243` 70, `izt3-250` 18, `banka-210` 430, `banka-210b` 90, `yazma-tarama-256` 107, `tarih-form-tarama-252` 14, `211` 61, hepsinde 0 kırmızı.
`gecmis-257` ilk koşuda 2 kırmızıydı, nedeni benim değişikliğimdi (Silinenler'e Değişiklik Geçmişi'nin sınıf adını vermiştim, test iki paneli birden sayıyordu); Silinenler kendi sınıfını aldı, testin beklentisi değişmedi. 117 dosyalık komşu taraması ve öbür ekran senaryoları bu son stil düzeltmesinden ÖNCE koşuldu; sonrasında iki senaryo ile stil / kapı testleri yinelendi.
DENENMEYEN: tam `npm test`, bütün e2e yığını, Windows, 100 binlik ölçüm (ana oturum / CI); tarayıcıda arşiv (Yönetim arşiv kipinde hiç açılmaz, API'den denendi).
BİLİNEN SINIR: listeye bakılırken başkası kayıt siler ya da geri yüklerse sonraki sayfa bir satır kayar (Değişiklik Geçmişi'ndeki gibi). Tür bazında görme yetkisi bugün yoktu, eklenmedi: "Kayıt Silme" yetkisi olan bütün silinenleri görür; toplam ve arama bundan fazlasını söylemez.

## 7. Yeni bulgu (düzeltilmedi, soru)
**Makbuz numarası Silinenler'de yazmıyor.** Ayşe Yılmaz'dan 500 TL alındı, Makbuz 1 verildi, tahsilat silindi. Değişiklik Geçmişi satırı "Makbuz 1 · Ayşe Yılmaz · ₺500,00"; Silinenler satırı "Ayşe Yılmaz · ₺500,00 · 21.12.2026 · Tahsilat", makbuz numarası yok. Müşteri elindeki makbuzla gelirse Silinenler'de numarayla bulunmaz; ad, tutar ya da tarihle bulunur. Neden: satırın ayrıntısına numara yazılmıyor.
- A) Satırda "Makbuz 1" yazsın, numarayla da bulunsun (ÖNERİ; küçük iş, numara silinen içerikte zaten saklı).
- B) Numara yalnız Değişiklik Geçmişi'nde aransın.
- C) Uç nokta, böyle kalsın.

## 8. Kılavuz ve sürüm notu
Ekranda yeni: Ara ("Numara, ad, tutar ya da tarih"), Kişi (Herkes), Başlangıç, Bitiş, Önceki Sayfa / Sonraki Sayfa; Tür'de yeni seçenekler Cariler, Teklif ve Sipariş, Çek / Senet, Stok, Şüpheli Alacak; başlık altına "Görünmeyen bir kaydı numara, ad, tutar ya da tarihle arayın."; boş sonuçta "Bu süzgece uyan silinen yok." ("Bu türde silinen yok." kalktı).
Sürüm notu önerisi: "Silinenler'de arama, kişi ve tarih süzgeci; bütün silinenler sayfa sayfa listelenir."
