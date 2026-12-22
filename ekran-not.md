# ekran paketi — hazırlık notu (22.12.2026)
## Çelişen kaynaklar, seçilen
1. Salt okunur lisans: plan B.5 kesin kural (6) ve ek-curutme §1/10 "düğme görünür, sunucu nedenini yazar" diyor. YANLIŞ: `tasks.create` WRITE_PERMISSIONS'ta (server/lib/license.mjs:51), sunucu yetkiyi süzüyor (729), düğme bugün görünmüyor (hücre A6, L10 koşuldu). Kararın özü "BUGÜNKÜ gibi" → görünmez.
2. B.5'in "18 px, net ~110" hesabı koşuldu: bugün 128 px (K2, K20). Karar 18 px.
3. Rozet: `reasoning.warn` uyarı ADEDİDİR (grup değil), `quality` tarafı grup sayısı. Kural (9) böyle yazıldı.
4. S-EK-SEKME "gizlenmez — kodda denetlenir": serbest sayfa açıkken tablo başlığı gizli (hof-ui.css:4240) → tek sekmesi serbest sayfa olan sayfada kutu kalır. Kutu CSS ile gizlenir, DOM'dan kalkmaz (HOF.activeTab ondan okur).
## BAŞ MİMAR KARARI GEREKİYOR (iş emrine öneri yazıldı)
- BM-1 Firma bilgisi penceresinin metni: "DENEMENİN 3. GÜNÜ / …kullanmaya devam ettiğiniz için teşekkürler" ilk gün yanlış kalır. Öneri (yazıldı): "ÜCRETSİZ DENEME / Firma Bilgilerinizi Bırakın", giriş cümlesi aynı.
- BM-2 Soru anında pencere açıksa ya da deneme sayfa açıkken başlarsa bugün o açılışta HİÇ sorulmuyor. Öneri (yazıldı): pencere kapanınca / deneme başlayınca sorulur. Seçenek B: yalnız sonraki sayfa açılışında.
- BM-3 '+ Görev Ata' süzgeç düğmeleriyle aynı satırda ve aynı biçimde (ders 57). Seçenek B: dolu yeşil düğme.
- BM-4 Rozet 99'dan büyükse "99+"; tam sayı ipucunda. Telefonda ince satırın küçük açıklaması gizlenebilir.
## KULLANICIYA SORULMALI
Yok (para / kapama kuralı yok; şıklar seçilmiş).
## Kabul betikleri (son3'te --bugun, hepsi çıkış 0)
| Betik | hücre | bugün tutan / tutmayan | süre |
|---|---|---|---|
| kabul-api.mjs | 12 | 11 / 1 | 3 sn |
| kabul-ekran-kart.mjs (EK-5) | 26 | 7 / 19 | 26 sn |
| kabul-ekran-sekme.mjs (S-EK-SEKME) | 11 | 4 / 7 | 18 sn |
| kabul-ekran-gorev.mjs (EK-6) | 15 | 6 / 9 | 16 sn (ilk koşuda 38) |
| kabul-ekran-lisans.mjs, -lisans2.mjs (S-OM-BILGI) | 6 + 4 | 2 / 4 + 1 / 3 | 34 + 37 sn |
Ortak dosyalar: ortak-ekran.mjs, veri.mjs. İş emrindeki hücre no'ları betiğinkinden ayrıdır.
## Diş (kopya/, dört bozma birlikte; çıktılar dis-*.out)
- Menü satırı silindi, Hızlı Arama'ya kayıt eklenmedi → G9 kırmızı. · `side.newTask` yuvası silindi → A9 kırmızı (400). · Yalnız tutar / tarih kartı bırakıldı → K17 kırmızı. · Tek sekmede kutu serbest sayfada da gizlendi → S9 kırmızı.
## Betik yeşile dönebiliyor mu
Kendi klasörümde atılacak bir deneme yaması yazdım; altı betik de çıkış 0 (deneme-*.out). Ölçü: tablo üstü kartsız sayfada 714 → 487, kartlı tek sekmede 771 → 601, iki sekmede 714 → 662 px (goruntu-*.out, deneme-*.png). Yama SİLİNDİ, iş emrinde anılmaz.
BAĞIMSIZLIK SINIRI: iş emrindeki CSS satırları (18 px, kutu gizleme) bu denemede sınandı; aynı elden çıktı.
## DENENMEYEN
- Boş tablo (0 kayıt), "Sekme › Alt Tablo" tek etiketli tablo, 'Sorumlu / Tür / olay tarihi' kartının şeritte ilk ikide çıkması, üçten çok basamaklı rozet.
- npm test, e2e yığını (görev gereği); beklentisi değişecek e2e satırları okundu, koşulmadı. Windows. Büyük veri süresi.
- Kılavuz PDF'i açılmadı; k11–k13, k15, k16'nın sol menüyü gösterdiği çekim kodundan çıkarıldı, görüntülere bakılmadı.
## SONRAKİ SÜRÜME
- Kalemle verilmiş eski 'Görev Ata' adının Hızlı Arama'da eş ad olması; susmanın tarayıcı yerine sunucuda tutulması.
