# RAPOR — para-3 (kartın Kalan'ı, yeni kart sınırı, kartı küçülten kural, geçen yılın çeki, Mahsup Et)

ANA YANIT HAZIR: 6357278f9 (son kod 6fe3c0897) — 3.1–3.9'un tamamı. Taban `t255-birlesim-6` (59d5c7281). Kapama sırası, bakiye, Gecikmiş ve defter değişmedi.

## 1. Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 3.1 kuyruk satırı | taksit satırına `nettedNote` / `nettedBuy` (yalnız sıfırdan büyükse); devreden kalemde tür kalemden; K'den önceki pay geçmişin türünden | L1–L6, L19, L20 | tamam |
| 3.2 Kalan | `shownTotals` son iki tutar, sırayla kesilir; kart penceresi, Taksitler, cari kartı, Cari Listesi aynı sayı | L1 (dört yer), L2, L6, L14, L20 | tamam |
| 3.3 ekran | "Alacak Yaz ile Kapanan", "Alış ile Kapanan" kutuları (yalnız varsa; 5 / 6 / 7 sütun, 1.100 altında 4, 720 altında 2), taksit satırında küçük yazı, cari kartı ve kayıt penceresinde "Alacak Yaz …", "Alış …" | senaryo-kart-kalan-255 | tamam |
| 3.4 sınır + yol cümlesi | bakiye − bütün kartların gösterilen Kalan'ı; ret cümlesinin sonuna Yeniden Aç yolu | L7, L11–L13, L16–L18, L20, L24, L25 | tamam; bkz. §7 (1) |
| 3.5 küçültme | iki ve daha çok Mevcut Borç kartında ölçü tahsil edilmemiş kısım; tek kartta aynen | L8–L10, L15 | tamam |
| 3.6 ocak iadesi | asıl faturası arşivde olan iade kapsamı devrin geçmişinden ölçer, iz iade belgesine devredilmemiş dosyadaki gibi yazılır; geçen yılın taksitli faturasının kendi kartı kırpılmaz | L21; rastgele ikiz tohum 1, 2, 3: fark 0 (istisna kaldırıldı) | tamam |
| 3.7 geçen yılın çeki | dönüş satırı borç sırasında kartın tahsilatının geri alınmasıdır; kartın kendi sınırı ve fazla tahsilatı da ona göre | L22 + 7 ek hücre (ikinci taksit, kısmi, taksit seçilmemiş, Mevcut Borç kartı, taksitli fatura, geri alma, yeniden tahsil) | tamam |
| 3.8 Mahsup Et | özet satırı aday değil; istekle 409 `offset-devir-summary` | L23 | tamam; öbür devir seçeneğinin tek özet satırı ('Devir Bakiyesi') de aynı kurala alındı |
| 3.9 | yalnız yorum | — | tamam |

## 2. Değişen davranışlar (önce = 2.5.4 tabanında KOŞULDU → sonra)
| Ekran | Önce → sonra | Hangi günlük işi bozar? |
|---|---|---|
| Taksit kartı, Taksitler, cari kartı, Cari Listesi | kart 900, Alacak Yaz 100: Kalan 900 → 800, kutu 100. Alış 100: 900 → 800, kutu "Alış ile Kapanan". Eksik (Alacak Yaz 100 + tahsilat 200 + alış 50): 700 → 550; tam: 0; fazla (tahsilat 500 + Alacak Yaz 700): Kalan 400 → 0, bakiye −300. İadeli: İade ile Kapanan aynen. Davalık (şüpheli 300, Alacak Yaz 100, alış 50): Kalan 900 → 750, bakiye 750, şüpheli aynı | Bozmaz: tahsilat formu eskisi gibi kartın kendi kalanını önerir (300) ve nedenini yazar; karttan 850 kabul (S118 = B) |
| + Taksit Planı → Carinin Mevcut Borcu, toplu kart | fatura 900, kart 600, tahsilat 600, fatura 600: sınır 300,00 → 600,00; toplu kart 300 → 600. "Yeni Borç" kartı 900 olan cariye ikinci kart 900: KABUL → RET | Kapatılmış karta yeniden anlaşma: ret cümlesi yolu yazar, yol sonuç verir (5 × 180, Gecikmiş 0). Devredilmiş yılda kapatılmış kart: §7 (1) |
| Stoktan faturasız iade, iki Mevcut Borç kartı | sıradaki örnekte ikinci kart 2.5.4'te hiç açılamıyordu; eski ölçü 100'lük iadede 400 keserdi → 100 | Bozmaz |
| Devirli dosya, ocak iadesi | taksit kalanları 0, 50, 100 → 50, 50, 50; Gecikmiş (20.01 / 20.02) 0 / 50 → 50 / 100 | Devredilmemiş dosyanın sayıları; bakiye aynı |
| Devirli dosya, geçen yılın çeki dönünce | Kalan 400, Gecikmiş 0 → 600 ve 200, taksit yeniden açık | Taksit karttan yeniden tahsil edilir (denendi: 200 + 400 kabul) |
| Mahsup Et (devirli) | 'Devir — Borç Toplamı' 200 aday → yalnız devreden 300; istekle 409. Eski kodda bu mahsup yazılınca sonraki kayıtlar 500 ile durdu (Mutabakat `invoice:offset`) | Bozmaz: açık kalemle 150 kabul |

## 3. Kanıt
Çıktılar `/root/destek-ortam/para-3/` (kısa ömürlü). Bu bölümü ve §5'in mutant satırlarını, ajan durdurulunca (24.12.2026 18:06 UTC, kullanıcı: "3 saat yeni ajan başlatma"; iş akışı gözleri kendiliğinden açacaktı) çıktılardan ANA OTURUM doldurdu.
| Koşu | Sonuç |
|---|---|
| Kart + çek testleri, Europe/Istanbul ve UTC | 43 / 43, 43 / 43 |
| Çek ve Mahsup Et (son hâli), iki saat dilimi | 18 / 18, 18 / 18 |
| Devir ailesi (dar) | 165 / 165 |
| Komşular | 147 / 147 |
| Kaynak tarayıcılar | 94 / 94 |
| Rastgele ikiz, 3 tohum; mutabakat motoru 700 × 3; güvenilirlik | çıkış 0 |
| Ekran senaryosu `senaryo-kart-kalan-255` | çıkış 0 |
| `test:kahin-cari` | süre sınırında kesildi → BELİRSİZ, ana oturum koşar |

## 4. Eski kodda kırmızı ve nedeni (`t255-birlesim-6` kopyası, yalnız yeni testler)
L1, L3, L3b, L4, L6, L14: Kalan'dan düşmüyor (900, 900, 900, 700, 400, 400) · L2: Kalan 50 · L7: sınır 300,00 · L8–L10, L16, L17 ve L7'nin devir ikizi: L7'nin ikinci kartı açılamadığı için · L12: 200 (kabul) · L18: 300 · L24: kabul · L25: yol cümlesi yok ·
L26: taksitlerin toplamı 800, Kalan 900 · L21 devirli: 0 / 50 / 100. L20 ilk "Yeni Borç" + Alacak Yaz carisinde. L5, L11, L15 ve L21'in ikizi eskide de yeşil (gerileme bekçisi).
Çek testi eski kodda 18'de 7 kırmızı: L22, IKINCI, KISMI, MEVCUT, FATURA, YENIDEN ve "her hücrede" devirli tarafta (taksit yeniden açılmıyor: Kalan 400, beklenen 600), ayrıca L23 (özet satırı mahsup ediliyor). İkiz taraf eskide de yeşil.

## 5. DERS 59
| Test | Beklenen | Ayırt ettiği yanlış yol |
|---|---|---|
| L1 + L8 + L11 | 800; 200 / 600; 600 / 300 | Kalan'ı cari bakiyesine eşitleyen (L1'i geçer) |
| L7 + L11 + L12 | 600; 900; RET | sınırı "bakiye − ilk kart" ya da kendi hesabıyla ölçen |
| L9 + L10 | kesinti 0; tam 100 | hiç kesmeyen (L9'u geçer), eski ölçü (400) |
| L3 + L4 | alış 100; 100 ve 50 | tek kutuda toplayan (150) |
| L2 + L6 | 50; 400 | kartı aşan gösterge |
| L22 + TAHSIL + IKINCI + KISMI | 600 / 200; 400 / 0; ikinci taksit; 550 / 150 | çeki hep yok sayan; hep birinci taksiti açan; bağsız payı da geri alan |

Mutantlar (iki yeni test, ağacın kopyasında):
M2 (alış da Alacak Yaz sayılır), M3 (sınırda yalnız Mevcut Borç kartı), M4 (yeni ölçü tek kartta da), M5 (iki kartta eski ölçü), M6 (dönen çek kartın iadesi sayılmaz), M7 (özet satırı istekle mahsup edilir), M8 (arşivdeki faturanın iadesi iz bırakmaz), M9 (dönen çek kartın kendi tahsilatından düşmez), M10 (kapatılmış kart sınırda sayılmaz): YAKALANDI.
M1 (Alacak Yaz kartı aşınca kesilmez): yaşadı, EŞDEĞER — sınırı kuyruk zaten koyar (bağlı tahsilat önce ayrılır, Alacak Yaz yalnız açık kalanı kapatır); `shownTotals`taki kesme ikinci emniyettir.

## 6. Beklentisi değişen testler
- `test/mutabakat/motor.mjs`: "taksitlendirilebilecek borç" modelin bakiyesi − programın gösterdiği Kalan'lar (S-C5C-4 = A, SK-57); iki kartta kesinti ölçüsü (3.5). Tek kart kuralı aynen.
- `test/devir-gecmis-rastgele-255.test.mjs`: `kartYazimi` istisnası kalktı (iş emri 3.6).
- `test/yazim-duzeni.test.mjs`: iki yeni göstergenin küçük harfli açıklaması ("· tahsilat sayılmaz") cümle listesine; adlar kurala uygun.
- Kâhin dosyasına dokunulmadı.

## 7. BAŞ MİMAR KARARI GEREKİYOR
1. **Devredilmiş yılda kapatılmış kart + yeniden anlaşma (devirli dosya).** Kart 900, tahsilat 200, 09.12'de Kartı Kapat, devir; 08.01'de Mevcut Borç kartı 700. 2.5.4: KABUL (iki kart 700 + 700, bakiye 700). Yeni sınır: RET; Yeniden Aç da devredilmiş yılda
   kapatılmış kartta reddedildiği için yol cümlesi YAZILMAZ (çıkmaz yol göstermemek için). Seçenekler: (a) böyle kalsın, cümleye Devri Yenile yolu eklensin; (b) yalnız bu kartta 2.5.4'teki gibi kabul edilsin (aynı borç iki kartta görünür). Öneri (a).
2. **Mahsup Et'in kapattığı taksit.** Fatura 900, Mevcut Borç kartı 900, alış 300, Mahsup Et 300: taksitler 300 + 300 + 0, bakiye 600, kartın üstünde Kalan 900 (2.5.4'te de aynı). Mahsupsuz alış 300'de Kalan 600. Neden: mahsup faturayı kapatır, kart kırpılır; kırpılan
   payın kapatanı taksitte yazılı değil, iş emri yalnız taksitin kendi kapanışlarını sayıyor. Sonucu: o cariye ayrıca 200 borç yazılsa yeni kart sınırı 0 çıkar (2.5.4'te de). Öneri: kırpılan pay kapatanının türüyle aynı kutulara girsin, ayrı küçük tur.

## 8. ALAN DIŞI
`test/mutabakat/motor.mjs`, `test/yazim-duzeni.test.mjs`, `test/devir-gecmis-rastgele-255.test.mjs` (yukarıda). `server/routes/invoices.mjs`'te Mahsup Et dışında 3.6'nın yeri (iadenin kart izi; iş emri DOSYA ALANI yalnız Mahsup Et diyordu, kural orada çağrılıyor).
`server/routes/accounts.mjs`'te toplu kartın kuyruğu (§11) ve dönen çekli kartta seçicinin sınırı.
Geçmişin kısa bölümünde kapanış türleri dörtten beşe çıktı (kapatanı olmayan eksik ayrı): Alacak Yaz adıyla görünmesin diye. Yalnız 2.5.5'in henüz yayımlanmamış geçmiş biçimi; `para-2` aynı dosyada çalışıyor, birleşimde bakılmalı.

## 9. KOMŞU LİSTESİ (ana oturum koşacak)
`git grep -lE "shownTotals|totals\.remaining|queueRemaining" -- test` 86 dosya; `trimCovers|trimReturn`: c7b-tur3-hiz-250, dkfix-s234-kapali-kart-250, iade-kapama-k1, kilit4b3-iade-kart-252, mutabakat/motor; `cover-exceeds|taksitlendirilebilecek`: devir-d3-gercek-veri, ks413-iade-taksit-253,
mutabakat/motor, cari kâhini. Devir ailesi: devir-*, p1-devirli-253, p1c-b259-devirli-253, ud4586c-devirli-iade-252, d2-yenile-durak-254. CI listesine eklenecek: `test/e2e/senaryo-kart-kalan-255.mjs`.
Kartın Kalan'ını okuyan öbür yerler (kod okundu, aynı `totals`): Rapor Merkezi Taksit Kartları, kart PDF'i ve Excel'i, mobil özet, WhatsApp önizlemesi. Ekranda açılmadı.

## 10. SONRAKİ SÜRÜME
- Kart PDF'i ve Excel'inde "İade / değersiz ile kapanan" satırı var, Alacak Yaz / alış satırı yok: Kalan doğru, satırların toplamı Toplam'ı vermez (iş emri yeni sütun istemedi).
- Yeni kart formu toplamı carinin bakiyesiyle doldurur (2.5.4'teki gibi); sınır daha küçükse ret cümlesi doğru tutarı söyler.
- Devirli dosyada geçen yılın kartında "Tahsil Edilen · iade" küçük yazısı dönen çeki göstermez (devredilmemişte gösterir).

## 11. DENENMEYEN / DOĞRULANMADI
Tam `npm test`, e2e yığını, 100 binlik veride hız (toplu kart ön izlemesi, Taksitler, Cari Listesi önce / sonra), Windows, gerçek veri; rastgele ikizin 4–8. tohumları (CI koşar). Rapor Merkezi, PDF, mobil ve WhatsApp ekranda açılmadı.
`test:kahin-cari` tamamlanmadı (yukarıda).

## 12. Commit'ler
- `717ed1101` para-3: kabul hücrelerinin testleri (kartın Kalan'ı, yeni kart sınırı, geçen yılın çeki, Mahsup Et'te özet satır)
- `863cf05bf` Alacak Yaz ve alışla kapanan tutar kartın Kalan'ından düşer; yeni kartın sınırı tek borç sırasından
- `730336dde` Mahsup Et devrin özet satırını aday göstermez, istekle gelirse açık cümleyle reddeder
- `77ae64398` Devirli dosyada asıl faturası arşivde olan iade Mevcut Borç kartında devredilmemiş dosyadaki izi bırakır
- `6a6a2c885` Geçen yıl taksite sayılmış çek yeni yılda dönünce kartın tahsilatı geri alınır, taksit yeniden açılır
- `deda94b9d` Taksit kartında Alacak Yaz ile Kapanan ve Alış ile Kapanan kutuları; ekran senaryosu
- `bbf9c0413` Testler yeni kurala göre: mutabakat motorunda taksitlendirilebilecek borç ve kart küçülmesi, rastgele ikizde kart istisnası kalktı
- `72cdec70d` Geçen yıl taksite sayılmış çekin dönüşü borç sırasında geçmişten okunur (çek yolu değişmez); devirli dosyada geçen yılın taksitli fatura kartı kırpılmaz; testler ayrı günlerde
- `4bf055d37` Rapor taslağı: para-3 ana yanıt hazır
- `6fe3c0897` Mahsup Et hücresi ayrı dosyada; iki yeni göstergenin açıklaması yazım düzeni listesinde
- `6357278f9` Yeniden tahsil hücresi yanıt koduyla karşılaştırılır (eski kodda öbür hücreler de okunur)
