import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def degis(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]); return s.replace(a,b)
# --- para-2: O1 (dk-tablo-2)
p='2.5.5-DEVAM/para-2-girdi.md'; s=oku(p)
s=degis(s,"   - Yeni yılın açılışında 570.Y / 580.Y kendi yıl alt hesabıyla,","""   - 2.5.4 ile devredilmiş dosyada açılış fişinin 590 / 591'i birden çok yılın payını tek tutarda taşıyabilir (Açılış Eşleştirme'yle yazılmış önceki yıl payı; `dk-tablo-2` O1): `priorResultsOf` bugün hepsini K yılı sayıp "(2026) 15.000" yazar. Yıllara dağılım devredilen yılın arşivinden aynı işlevle okunur, kalanı K yılınındır; arşiv okunamazsa satır adı "2026 ve Öncesi" olur. Toplam değişmez.
   - Yeni yılın açılışında 570.Y / 580.Y kendi yıl alt hesabıyla,""")
s=degis(s,"\"Hangi yanlış kod geçerdi?\" H1'i,","""| H27 | v2.5.4'ün gerçek koduyla: 01.03.2025 Kasa açılışı 50.000, Açılış Eşleştirme 500: 40.000 / 590: 10.000; 2025 girişi 700; 2026 girişi 5.000; 31.12.2026 devri | bu kodda 01.01.2027 Bilanço'su: "(2025)" 10.000 ve "(2026)" 5.000 | tek satır "(2026)" 15.000 |
| H28 | H27'nin dosyası, 2026 arşivi testte ulaşılmaz | tek satır "2026 ve Öncesi" 15.000 | "(2026)" 15.000 ya da hata |
"Hangi yanlış kod geçerdi?" H1'i,""")
s=s.replace("(H1–H26;","(H1–H28;").replace("H18, H19–H25. Gerileme","H18, H19–H25, H27, H28. Gerileme").replace("(geçen yılın kârı) + H19–H26","(geçen yılın kârı) + H19–H28")
yaz(p,s)
# --- iş listesi
p='2.5.5-IS-LISTESI.md'; s=oku(p)
s=degis(s,"yeni bağımsız göz `dk-tablo-2` 09:22'den beri |","yeni bağımsız göz `dk-tablo-2` BİTTİ (09:52): YÜKSEK yok, 1 ORTA (O1, satırın yılı) → `para-2` §3.8; birleşimde `report-center.mjs` çakışması çözülecek |")
s=degis(s,"yeni bağımsız göz `dk-kucuk-e2` 09:22'den beri |","yeni bağımsız göz `dk-kucuk-e2` BİTTİ (09:48): YÜKSEK yok, 2 ORTA → ANA OTURUMDA düzeltildi = d62538ed3 (dal claude/ajan-255-kucuk-ana), koşuları sürüyor, dar kontrolü sırada |")
s=degis(s,"iki bağımsız göz (`dk-go-hesap`, `dk-go-ekran`) 09:22'den beri (24.12) |","iki bağımsız gözden `dk-go-ekran` BİTTİ (09:46): YÜKSEK yok, 4 ORTA, 5 DÜŞÜK (D BM-255-GO-GOZ-EKRAN); `dk-go-hesap` sürüyor; TEK düzeltme turu ikisi bitince ana oturumda |")
s=degis(s,"iki bağımsız göz (`dk-para-sira`, `dk-para-devir`) 09:22'den beri |","iki bağımsız gözden `dk-para-devir` BİTTİ (09:54): 1 YÜKSEK, 4 ORTA (D BM-255-PARA-GOZ-DEVIR); `dk-para-sira` sürüyor; TEK düzeltme turu ikisi bitince ana oturumda |")
s=degis(s,"alış fiyatının geçmişi c6aa46c92, testleri sırada) (09:35 UTC 24.12) |","KOD ve TESTLER BİTTİ = eded8bbdf; ekran senaryosu ve iki saat dilimi koşuyor; sonra komşular, dar kontrol, birleşim) |")
s=s.rstrip('\n')+f'''

- BM-255-GO-GOZ-EKRAN ({T} UTC 24.12.2026; son iletisi AYNEN `ana-yanit/dk-go-ekran.md`): B1–B9 ana oturumdaki TEK `go` turunda düzeltilir (F8, A1, altı karar ve iki beklentiyle birlikte). KARARLAR (BAŞ MİMAR, kullanıcıya gösterilecek): (1) Gider Ödemesi kutusu, eski karara (kullanıcı 28.11.2026 "önerin uygun", 2.5.1 listesi satır 83 madde 2, AYNEN: "yalnız carinin bizim borcumuz olan açık kalemi yoksa ya da tutar onu aşıyorsa … görünür") DÖNER: YENİ ödemede borcu aşmayan tutarda görünmez; borç okunamazsa görünür; Düzelt'te ve telefonda bugünkü gibi. (2) 'hep işaretli gelsin' onaylı metindeki gibi kalır (işaretsiz kaydedilince kapanır). (3) `senaryo-gider-odemesi-255` 86. ve 87. satır `.body` yerine `buffer` okur. ÇELİŞKİ DENETİMİ: S-PG-3 = A (otomatik bölme) borcu AŞAN ödemeyi anlatır, (1) ile çelişmez.

- BM-255-PARA-GOZ-DEVIR ({T} UTC 24.12.2026; son iletisi AYNEN `ana-yanit/dk-para-devir.md`; satır yerleri ve örnekler orada): 1 YÜKSEK — boş Devri Yenile karşılıksız çekli müşterinin borç sırasını değiştiriyor (kilit anı Yenile'nin gününe kayıyor; öneri: ilk devrin anı korunur); 4 ORTA — Yenile Ocak iadesinin iptalinde 500; 'iki yerde değişti' cümlesi gerçek değil; vadesi değişmiş taksitte iadenin kapattığı taksit yanlış; iadeli devirli kartta tahsilat düğmesi yanlış taksitte. Düzeltme `dk-para-sira`nınkilerle TEK turda ana oturumda; önce hepsi kendi kopyamda yeniden üretilir (ders 16).

- BM-255-KUCUK-E3 ({T} UTC 24.12.2026; `dk-kucuk-e2`nin iki ORTA'sı): (1) merkeze gidemeyen not aynı kutuda yeniden basınca gönderilir; (2) aynı Dosya No açık sayfada iki sekmedeyse Kayda Git çizilmez. İkisi de ana oturumda = d62538ed3 (S-255-10'da yeni ajan denmişti; 20 satır ve derlenmiş paketin satırı ana oturumun olduğu için ajan açılmadı — kullanıcıya söylenecek). BİLİNEN SINIR: silinmiş sayfadaki numaraya verilmiş görev, açık sayfada aynı numara varsa onu açar (görev sayfasını saklamaz; sonraki sürüm). SÜRÜM NOTU'na: 2.5.4'te yetki penceresinden kaydedilen avukat / muhasebe kullanıcısında 'POS Geçişini Onaylama' kapanmış olabilir, yönetici kutudan açar.

- BM-255-BIRLESIM (BAŞ MİMAR KARARI, {T} UTC 24.12.2026): kritik yolu kısaltmak için birleşim ağacı şimdiden kuruldu — `claude/ajan-255-birlesim-ana` = c5f9d1c69 (gunluk eded8bbdf + go 3b2a12b9a); sıradaki: tablo-2 50c21c86e (çakışma `server/routes/report-center.mjs`), kucuk d62538ed3, onizle 3b3d29103. `fatura-1` ajanı bu ağacın tepesinden, `go`nun düzeltme turu bitmeden başlatılabilir; sonraki düzeltmeler birleşimle taşınır. Program kodu son adaya kadar GitHub'ın çalışma dalına girmez (değişmedi).
'''
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; s=oku(p).rstrip('\n')
s+=f'''

- {T} UTC 24.12 — ALIŞ FİYATI KURALI (eded8bbdf): dosyasız rastgele ikiz 40.000 dizide 0 fark (silme, geri yükleme, Düzenle, elle, fiyatsız, yetkisiz); 2.5.4 ve 2.5.3'ün sahipsiz geçmişinde fiyatlar ayrıkken 40.000'er dizide kart farkı 0, çakışan fiyatlarla 20.000'de 7 ve 11 (BİLİNEN SINIR: eski sürüm iki Düzenle'nin ara fiyatını yazmıyordu); Devri Yenile birleşimi 20.000 dizide 0. `dk-gunluk-para`nın kendi üreteci (160 dizi) 160 / 160 aynı, 13 elle örneği 13 / 13. `alis-fiyati-255` 10 / 10, `gunluk-255` 36 / 36. ESKİ KOD: v2.5.4'te 10 / 10 kırmızı (programdakilerin nedeni: silinen alışın fiyatı kartta kalıyor; Yenile 'iki yerde değişti' ile duruyor), 348032878'de 8 / 10 kırmızı (doğru alışın 110'u kayboluyor; Yenile duruyor).

- {T} UTC 24.12 — KÜÇÜK DÜZELTMELER (eded8bbdf): EDM beklenirken çeki değişen fatura 409; Kredi Kartına İade cümlesi 'tarihi düzeltin'; tamamı ödenen taslağın vadesi belge günü; stok listesi PDF'i ve fatura Excel'inde birim fiyat dört hane; `dk-gunluk-ekran`ın üç yaşayan mutantına ekran denetimi. KÜÇÜK İŞLER (d62538ed3): F4 ve F5 bölümleri yeni kodda 26 + 16 denetim yeşil.
'''
yaz(p,s+'\n')
# --- kaldığım yer
yaz('2.5.5-DEVAM/DURUM.md',f'''# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-5 … BM-255-BIRLESIM). Kararlar orada; burada yalnız sıradaki iş.

## Süren
- Ajanlar: `dk-para-sira` ve `dk-go-hesap` (yedek dalları claude/ajan-255-dk-…). Biten dört gözün son iletileri `ana-yanit/`.
- Koşular: `gunluk` paketi (ekran senaryosu + iki saat dilimi) → `ek-tmp/g4/e2e.txt`, `gunluk-UTC.txt`, `gunluk-Istanbul.txt`; `kucuk` paketi (eski kodda F4, F5; yeni kodda iki saat dilimi) → `ek-tmp/kucuk3/*.txt`, `kucuk3-utc.txt`. (`ek-tmp` = /root/destek-ortam/ana-yk/ek-tmp)

## Sırayla
1. `gunluk` (ağaç ana-yk/gunluk-255, dal claude/ajan-255-gunluk-ana = eded8bbdf): koşuları oku (beklenen tek kırmızı G9-1'in üst açıklaması, §13 yaması go'dan sonra) · 3–5 mutant (stock-price.mjs, renew.mjs mergeCardPrices) · komşular: devir-d3-*, devir-d4a*, devir-d4c*, devir-p345e-matris-253, p4b-devirli-raporlar-253, bank-post-izinli, duzenle-korunur-254, sema-kapisi-bs7 · 200 belge toplu silmenin hızı · `gunluk-girdi.md` madde 10–14 ve §9 yeni kurala göre · dar kontrol metni ve yeni ajan (`dk-gunluk-2`).
2. Birleşim ağacı (ana-yk/birlesim-255, dal claude/ajan-255-birlesim-ana = c5f9d1c69): 50c21c86e (`report-center.mjs` çakışması: iki tarafın değişikliği de kalır), d62538ed3, 3b3d29103 → dar testler → `fatura-1` ajanı bu ağacın tepesinden (görev metni `kod-uret.py` ile; iş emri fatura-1-girdi.md).
3. `kucuk`: koşuları oku, resimlere bak, dar kontrolü `dk-gunluk-2` ile aynı ajana ver (küçük fark).
4. `go` düzeltme turu (ağaç ana-yk/go-255 = 3b2a12b9a): dk-go-ekran B1–B9 + dk-go-hesap bulguları + F8, A1 + altı karar + iki beklenti (supheli-degersiz-m2t5-251, odeme-hatirlatma-254) + kutunun görünürlüğü (D BM-255-GO-GOZ-EKRAN).
5. `para-1` düzeltme turu (ağaç ana-yk/para1-255 = 2bf8999d2): dk-para-devir'in beş bulgusu + dk-para-sira'nınkiler; iki beklenti (D BM-255-PARA1-BEKLENTI); sonra tam test, birleşim; ardından `para-2` (iş emrine K-1 = bankadaki çek YAZILACAK, D BM-255-IKINCI-DEVIR) ve `para-3` ajanları, S-255-19, go-sunucu 7. adım.
6. ZEMİN kalanları (dolu diskin cümlesi ana-yk/z8-yedek, sürücü Z7 (7), Z4 hızı, BILANCO.md), kb-1 / mb-1 koşuları, `kapi` işi (özel metin), onizle ve kucuk-o birleşimleri.

## Kullanıcıya
- Sorulacak: S-255-20 ve S-255-22 (örnekleri önce programda denenir), geçmiş temizliğinin beş sorusu (özel not).
- Söylenecek: Gider Ödemesi kutusu yalnız gerektiğinde çıkar; küçük işlerin iki düzeltmesi ana oturumda yapıldı; bankadaki çek ikinci yıl devrini durduruyordu, 2.5.5'te düzelir; 2.5.4'ün GitHub'daki yayın sonrası testi (#47) bitince sonucu.
''')
print('tamam')
