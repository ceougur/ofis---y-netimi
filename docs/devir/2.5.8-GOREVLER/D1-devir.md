# 2.5.8 / DEVİR — yıl sonu devrinden sonra doğru sayılar (4, 13/4-p1.7, 3, 13/4-p1.11 + yanıt bekleyen devir konuları)

Ad: `devir` · Dal: `ajan-258-devir` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `docs/devir/2.5.8-GOREVLER/ORTAK-KOD.md` okunur.
NEDEN İLK DALGADA: ofisler ilk gerçek yıl sonu devrini Ocak 2027'de yapıyor. PARA ÇEKİRDEĞİ (okuma koşulu ve belge bağı). GÖÇ YOK (ET-56: veri düzeni değişirse o açılıştaki devir uygulanmıyor).

## Sıra (SABİT; her adım ayrı commit)
Planlar: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/devir-belge/plan.md` (3 ve 4) ve `…/isler/sinirlar/plan.md` (13/4-p1.7, 13/4-p1.11). `deneme.patch`'ler örnektir, olduğu gibi alınmaz.
1. **4** (S8): `server/lib/devir/history.mjs` writeHistory'nin `documents` kümesine geçmişteki belgeler de girer.
2. **13/4-p1.7**: `historyNeeds`: yeni yılda herhangi bir satış / alış iadesi (belge ya da stoktan iade) olan cari geçmişten okunur.
3. **3** (A24'ün kalanı): 31.12'de karşılıklı kapanmış belge Kapatılacak Fatura'da, çekte ve Mahsup Et'te seçilebilir; seçilince devir kalemi 0,00 TL ile AYNI işlemde yazılır (invoiceLink yalnız doğrular). Mutabakat'ın "devirli dosya" tanıması devrin tabanından da okur
   (planın TUZAK'ı). Beklentisi değişen tek satır: test/devir-gecmis-255.test.mjs:142 (P23; 2.5.5'in teknik sınırıydı, karar değil).
4. **BEKLEYEN DEVİR KONULARI** (ET-01 … ET-05, ET-07, ET-47, ET-55): kullanıcının yanıtı ve planı aşağıdaki "YANITLAR" bölümüne ana oturumca yazılınca yapılır; yazılı değilse dokunulmaz.
5. **13/4-p1.11**: ikinci devirden sonra Yaşlandırma'nın gün sayısı. İlk deneme tutmazsa ikinci tur AÇILMAZ, raporda yazılır (en erken Ocak 2028).

## YANITLAR (ana oturum doldurur)
_(kullanıcı yanıtı bekleniyor)_

## Bitti ölçüsü
- Devirli = devirsiz: aynı günlük iş iki dosyada yürür, fark 0 (her faturanın kalanı, Gecikmiş, kart Kalan'ı, Açık Faturalar satırları, Yaşlandırma, bakiye ayrı ayrı okunur). Rastgele ikiz: `is34-tara.mjs` düzeninden iki tohum kalıcı teste girer; geliştirirken en az dört tohum.
- Yeni testler: `test/devir-netlesmis-belge-258.test.mjs`, `test/devir-yeni-yil-iadesi-258.test.mjs`, `test/devir-ikinci-yil-257.test.mjs`'e T6 hücresi, `test/yaslandirma-ikinci-devir-258.test.mjs`.
- Üç dosya türü: yeni devir · v2.5.5, v2.5.6 ve v2.5.7 koduyla devredilmiş dosya (Devri Yenile gerekir mi, yazılır) · ikinci devir. "Sadece Bakiyeyi Aktar" devri de.
- Komşular planlardaki listeler + mutabakat ve güvenilirlik testleri (ders 60) + devir-yenile-surum-255, ikiz-geri-alma-257; e2e senaryo-d5t2-yenile, senaryo-d5t2-v251.
- HIZ: geçmişten okunan cari sayısı artıyor; 100 binlik ölçümü ana oturum yapar, siz 2.000 carili dosyada Cari Listesi ve Açık Faturalar'ın önce / sonra süresini yazın.
- DEVİR NEDEN DURDU kuralı: devri durduran her yeni neden açık Türkçe cümleyle yazılır (ne oldu, neden, ne yapmalı, nereye gidilecek).
