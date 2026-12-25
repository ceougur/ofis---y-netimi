<!-- kucuk-e ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T03:37:34 UTC) -->

**2.5.5 `kucuk-e` BİTTİ: iş emrinin bütün maddeleri (E1–E5, E7–E19, W1–W4) yapıldı, hiçbiri çıkarılmadı.**
- Yedek dalı `claude/ajan-255-kucuk-e`, uç **a92a40d50**. Son kod commit'i ccc2fc040; sonrası test, rapor ve kanıt.
- Tam rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-aee2ff51a58fbecef/docs/devir/2.5.5-DEVAM/kucuk-e-rapor.md` (madde tablosu, DERS 59, mutantlar). Kanıt: aynı ağaçta `docs/kanit/2026-12-24/kucuk-e-*`.

**Önce → sonra (öne çıkanlar)**
- E12: 002'si silinen kişi 001'i görüp oraya yazıyordu → 403 `company-none`, 001'in cari sayısı aynı. Masaüstünde 'Şirket Yetkisi Yok' kartı, mobilde aynı cümle.
- E1: 501 acil görev varken Verdiğim Görevler 0 → 2.
- E2: Eklenen / silinen sütun öbür ekranda 6 sn içinde yenilenir.
- E3: Yönetim'deki bakım penceresinde Nereye 0 sekme → 1 yeni sekme, sayfanın şirketiyle.
- E5: '+49 (0) 1512 3456789' 49015123456789 → 4915123456789 (kart, kutu, sunucu).
- E9: Kasa 390 pikselde 318 piksel taşıyordu → 0.
- E11: Kayıtlı değer okunmadan basılan Kaydet '' / warn / auto yazıyordu → düğme kapalı, nedeni yazılı.
- E19: Yeni Muhasebe kullanıcısında '−2' → fark yok; ekranda kutusu olmayan ekli iki yetki korunur.

**Koşular (gerçek çıkış kodu ve sayı)**
| Koşu | Sonuç |
|---|---|
| `test/kucuk-255.test.mjs`, UTC ve İstanbul | 17 / 17, iki TZ |
| Aynı dosya eski kodda | 14 kırmızı; 3 yeşil 'değişmez' hücre |
| Dar liste, UTC ve İstanbul | 563 / 563, iki TZ |
| `senaryo-kucuk-255` | 63 / 63; eski kodda her ekran maddesi kırmızı |
| `senaryo-dokunmadan-genel` (yalnız sistem, sirket, kart-notu, kullanici, kisiye-ozel-yetki, rol) | 67 / 67 ve 34 / 34 |
| `senaryo-devir-254` · `msux-253` · `odeme-hatirlatma-254` · `ekran-254` · `wa-resim-254` | 25 · 24 · 39 · 115 · 130, hepsi yeşil |
| Mutant | 11 / 11 yakalandı |

- Eski kod kırmızılarının nedeni iletiden okundu, rapora yazıldı.
- UTC dar listesi E9 (yalnız CSS) commit'lenmeden, ağaçta değişmiş hâldeyken koştu; İstanbul koşusu commit'li e4199fff6'da.
- HIZ (10.000 görev, ölçüm kilidiyle, yük 1,70 / 4): rozet 8–10 → 21 ms; Derya'nın tamamladıkları 7,5 → 20 ms; yöneticinin listeleri aynı. Bütçe 200 ms.
- Ekran görüntülerine 1366 ve 390 pikselde bakıldı. Görüntüler depoda yok; `EKRAN_DIR=<klasör>` ile senaryo yeniden üretir.

**ANA OTURUMA**
- CI listesine eklenecek: `test/e2e/senaryo-kucuk-255.mjs`.
- `hof-ui.css` değişikliği tek başına ccc2fc040'ta (birleşim sırası: `tablo-m` ve `go-ekran`dan sonra).
- Komşu listesi raporda (17 birim dosyası, 11 e2e); koşulmadı.

**İŞ EMRİ EKSİK / YORUM**
- `senaryo-wa-resim-254` 'beklentisi değişen' listesinde yoktu. İlk koşuda 4 kırmızı verdi; hepsi DEPOZİTO'nun yeni biçimi (E7). '25000' / '18000' beklentileri '25.000,00' / '18.000,00' yapıldı, yeniden koşuldu.
- E4'te '25.12.2026 geçmez' yalnız 'Ne Yapmalı' adımlarında sağlanır. 'Ne Oldu' cümlesi o anki kilit gününü bugünkü gibi yazar; iş emri onu değiştirmeyi istemiyor. Kabul betiğiniz bütün iletiyi tarıyorsa burada düşer.
- E11'e küçük ek: Ofis Adı kutusu değer gelmeden seçilmişse kayıtlı ad ilk okumada yine yazılır; yoksa düğme boş kutuyla açılırdı.

**KULLANICIYA SORULMALI:** yok. **BAŞ MİMAR KARARI GEREKİYOR:** yok. **ALAN DIŞI:** yok.

**SONRAKİ SÜRÜME**
- Taksitler penceresi 390 pikselde süzgeç sekmeleri yüzünden 7 piksel taşar (2.5.4'te 83).
- Paketin kendi bildirimi vade uyarı kartıyla üst üste gelebiliyor.
- Mobilde şirketsiz hesapta üstteki şirket kutusu boş görünür.

**DENENMEYEN / DOĞRULANMADI**
- Tam `npm test`, e2e yığını, komşu taraması ve Windows.
- E4-3 ekrandan denenmedi. Eşdeğeri sunucu testinde yeşil: `msux-oturum-kilidi-253`, kilit geri konmadan Bitir, 900 + 200, arşiv kilidi 31.12.
- W3 gerçek Meta akışıyla değil, sunucunun iki cümlesi ekrana yanıt verilerek sınandı.
- E19b'nin yetkileri 2.1.0 göçüyle değil API'den kuruldu.

Kendi klasörüm ve iki sınama kopyam silindi. Süren arka plan işim yok.
