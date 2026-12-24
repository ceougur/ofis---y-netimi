GERİLEME / KARARA AYKIRI bulgu VAR (1 bulgu, B-1, ORTA). YÜKSEK yok.

# dk-son — dar kontrol raporu (t254-aday..t254-son1; betikler ve ham çıktı /root/destek-ortam/dk-son, çıktılar `cikti/`)

## B-1 (ORTA) — İKİNCİ yıl devrinden sonra şüpheli payı olan devreden fatura, aynı vadeli kart ya da Borç Yaz'ın arkasına düşüyor
- Aykırı olduğu kararlar (AYNEN): S-KD3-3 = a "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR"; S-BRLD-2 = A "şüphelinin tuttuğu kalem, tutmadığından önce gelir"; S-P345D-1 = A "ikinci devir yılın
  ekranlarını izler" (docs/devir/2.5.3-IS-LISTESI.md:168; kullanıcı 17.12: "Önerini uygula"; o sorunun verisi de kart + aynı vadeli şüpheli fatura). Farkın (4). iddiası ("ikinci yıl devri aynen") yanlış.
- En küçük örnek (yonlu.mjs, iki-yil.json A): (1) 01.12.2026 satış faturası 200, vade 10.02.2028; (2) 05.12.2026 taksit kartı 300, tek taksit 10.02.2028; (3) 10.12.2026 şüpheliye 200; (4) 05.01.2027 devir (K 31.12.2026);
  (5) 05.01.2028 ikinci devir (K 31.12.2027); (6) 10.01.2028 bağsız tahsilat 100.

  | 15.01.2028 | ikiz | 2.5.3 | eski | YENİ |
  |---|---|---|---|---|
  | Kartın Kalan'ı | 300 | 300 | 300 | **200** |
  | Açık Faturalar, faturanın kalanı | 100 | satır yok | 100 | **200** |
  | Geciken Taksitler (20.02.2028) | 300 | 300 | 300 | **200** |
  | Takvimde faturanın gecikmişi (20.02.2028) | yok | yok | yok | **200** |

  Bakiye, gecikmiş toplamı, şüpheli ve Mutabakat dördünde de aynı.
- Aynı sonuç: payı faturanın yarısı (B), vadesi 10.02.2027 (E), sonra Şüpheliden Çıkar (bir2.json F). KART ŞART DEĞİL: fatura 200 + aynı vadeli Borç Yaz 300, ikisinde de pay (K, L) → faturanın kalanı 100 yerine 200.
- Görülmeyen: iki fatura (J), kart faturadan önce (N), kart yeni yılda açılmış (M), tahsilat karttan (H). 2.5.3 ile İKİ KEZ devredilmiş dosya yeni kodla açılınca ve Devri Yenile'den sonra da doğru (ii-*.json) → bozulan,
  ikinci devri bu sürümle yapılan dosya.
- Rastgele iki devirli seri (tohum 5, 6; 90 müşteri): 3 müşteride (iy6/005, 009, 019) 2.5.3 ve eski doğru, yeni yanlış (takvimdeki fatura tutarı; ör. 150 yerine 200). iy5/024 de ayrıldı, betiğimin iki eş faturadan rastgele birini
  seçmesine bağlıyorum (tekrar edilmedi, sayılmadı).
- Kök: ikinci devir kalemin açıklamasına kendi belge gününü değil önceki devrin gününü yazar (server/lib/devir/plan.mjs:330 itemText, `item.date` → "(01.01.2027)"). Yeni okuma bunu kalemin belge günü sayar
  (server/lib/obligation-queue.mjs markOwnDays) ve s2'de gün, şüpheli önceliğinden (`lead`) önce gelir. Kök koddan okundu; düzeltmeyle sınanmadı.
- En küçük düzeltme önerisi: ikinci devir metne kalemin KENDİ gününü yazsın (önceki devrin satırında açıklamadaki gün; şüpheli paydaki withMovementDays deseni, plan-reader.mjs). Kimliği iç içe devir kalemi olup günü devrin
  günü olan satırda gün "bilinmiyor" sayılsın. Kalıcı teste ikinci yıl hücresi: A ve L.
- Neden şimdi: 2025'i ve ardından 2026'yı bu sürümle devreden müşteri Ocak 2027'de görür.

## İddialar
1. Eşit vadede kendi belge günü: tek devirde DOĞRU; ikinci devirde YANLIŞ (B-1).
2. Kart payı / tek havuz: gerileme yok, düzelen var; "devredilmemiş dosyadaki gibi" mutlak DEĞİL (tablo; SONRAKİ SÜRÜME).
3. Devirsiz dosya: 135 müşteride eski ile yeni aynı (tek fark betiğimin rastgele alış numarası). Şüphelisiz / tek kartlı devirli müşteri ayrı sayılmadı; bütün seride gerileme 0.
4. Devri Yenile: 2.5.3 dosyasında (35 müşteri, Ocak kilitliyken) iki kez bitti, Mutabakat temiz, eskiye göre gerileme 0. İkinci yıl devri: B-1. Devri Geri Al ve yedekten dönüş: DENENMEDİ.
5. Vade kutusu: denenen 10 kayıtta DOĞRU. İadede kutu yok, vade fatura tarihidir (routes/invoices.mjs:2188-2219, okundu).
6. Açıklama penceresi: koddan DOĞRU okundu; ekranda denenmedi.
7. YANLIŞ — B-1 (yalnız ikinci devir).

## Sınıf tablosu — ikizden farklı müşteri sayısı
| Sınıf | Müşteri | ikiz | 2.5.3 | eski | yeni | gerileyen |
|---|---|---|---|---|---|---|
| Kart payı serisi, tek devir (tohum 11–16) | 270 | 0 | 153 | 60 | 54 | 0 |
| Eşit vade serisi, tek devir (21–23) | 135 | 0 | 81 | 38 | 31 | 0 |
| İki devir (5, 6) | 90 | 0 | 66 | 36 | 37 | 3 (+1 sayılmayan) |
| 2.5.3 ile devredilmiş, sonra yükseltilmiş (31) | 35 | 0 | 19 | 18 | 18 | 0 |

Tek devirde kabul / ret farkı (yeni ↔ eski) 0, Mutabakat kırmızısı 0. Farkların bir kısmı devirlide silinemeyen kart (409) ve 0 kalanlı taksit satırlarıdır; ret farkı olan 47 müşteri çıkarılınca kart Kalan'ı ya da Gecikmiş'i ikizden farklı: yeni 30, eski 44, 2.5.3 154 (Gecikmiş 11 / 13 / 82). Bu 30 müşteri tek tek sınıflandırılmadı.

## (e) Testin dişi
- K21–K29'un sıra hücreleri `ilkYil: true`: ikinci yıl karşılaştırılmıyor; "açıklamadaki her günü belge günü say" yanlış kodu (B-1) bütün yeni hücrelerden geçer.
- Hücre 26 (zorla) yalnız pencerenin ÇIKMADIĞINI sınar; açıklamayı hiç göstermeyen kod bu hücreden geçer. senaryo-whatsapp-gonder-248.mjs:890-892 da pencereyi yalnız varsa not eder (`if`), yokluğunda kırılmaz; pencerenin ÇIKTIĞINI zorunlu tutan test aramamda bulunmadı.
- Bölüm E döviz, makbuz, peşin / çek + açık kalan denemiyor; ben denedim, doğru.

## (f) Karar çelişkisi
- Sıra: S-P345D-1 = A ile çelişki var (B-1). P345c'nin "eşit vadede devrin şüpheli satırı önce" kuralı (2.5.3-DEVAM/p345c-rapor.md:53) artık aynı günle sınırlı; o bir uygulama kuralıydı, dayandığı karar S-KD3-3'tür, tek devirde uyuyor.
- Kart payı, vade kutusu, açıklama penceresi: anahtar sözcük taramasında aykırı karar bulunmadı (belgeler baştan sona okunmadı).

## KULLANICIYA SORULMALI
Yok (B-1 için karar var).

## SONRAKİ SÜRÜME (fark öncesinde de var: eski = yeni)
- Karttan ÖNCE alınmış bağsız para + taksitlere bölünmemiş kalanı olan kart: devirli dosya bölünmemiş kalanı önce kapatıyor. Örnek (mini P, şüphelisiz): tahsilat 350, sonra kart 600 (300 + 150 + bölünmemiş 150) → Gecikmiş 150 yerine 0;
  2.5.3'te de 0. Şüpheli 0,8 varken 2.5.3 kart dağılımını doğru gösteriyor, eski ve yeni yanlış (genel-12/39, genel-13/43; Kalan aynı, taksit dağılımı farklı). Bu sürümün önceki düzeltmelerinden gelmiş olabilir; ana oturum değerlendirsin.
- sira-23/31: 12.05.2027 Gecikmiş ikiz ve 2.5.3 525, eski ve yeni 600 (şüpheli + yeniden dağıtılan kart + ileri vadeli devreden fatura); bilinenlere tam eşlenmedi.
- İkinci devirden sonra Açık Faturalar'da faturanın numarası yerine "Borç Yaz" yazıyor (2.5.3'te de).

## DOĞRULANMADI
- Şüpheli payına 2.5.3'te Mahsup Et bağlanmış iki kartlı müşteride ikinci devir (kartlı ve kartsız pay karışık) — yalnız kod okuması kuşkusu.

## DENENMEYEN
- Devri Geri Al (betiğim ikinci onayı geçiremedi, 409), yedekten dönüş, Şirket Verisini Sıfırla, WhatsApp / hatırlatma, Excel / PDF; UTC dışı saat dilimi.
- Kart kimliği: alanı okuyan sunucu yolları kodda tarandı, `source` koşulsuz para okuyan yol görülmedi; devir satırı düzenlenemez, devir kartı silinemez / cari değiştiremez (kod + 409 gözlendi).
- Ekran: tek koşu 298 sn sınırına takıldı (çıkış 124): vadeden ileri tarih, formu ikinci kez açma, vadeyi boşaltma, cari değiştirme, taslak, dönem kilidi ve pencere durumları (deneme bitmiş, durdurulmuş, ikinci sekme) koşulmadı.
  Tarih değiştirme adımında kutu vadeyi korudu ama kayıt numara / tarih sırası kuralıyla reddedildi.
