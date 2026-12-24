import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def satir(bas, yeni):
    global t
    i=t.index('\n'+bas)+1; j=t.index('\n',i); t=t[:i]+yeni+t[j:]
satir('| fatura | ',"| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | HEPSİ BİRLEŞTİ (birleşik ağaç): `fatura-1`, `fatura-2`, KDV payının son turu, S-255-36 = A (kutunun işareti yavaş yazmada durur, 6d5918538; ekran senaryosu 43 / 43), uyarı yazısı b759a64b8 · gözü `dk-son-5` BİTTİ (YÜKSEK yok) | son iki küçük farkın kontrolü `para` gözleriyle birlikte |")
satir('| kapi | ',"| kapi | uzaktan bağlanma ve lisans uçlarının zayıf noktaları (AYRI iş; S-254-KAPI-IS = A) | tasarımı ve KODU BİTTİ (yalnız yerelde, depoya girmez) · bağımsız gözü BİTTİ (24.12.2026 18:48 UTC): YÜKSEK yok, müşteriyi kilitleyen bulgu yok; ayrıntı yalnız özel klasörde | ana oturum iki orta ve üç düşük notu değerlendirir; canlıya yalnız o gün kullanıcı onayıyla |")
t+=f"""

- BM-255-KUTU-BIRLESTI ({T} UTC 24.12.2026): S-255-36 = A'nın düzeltmesi birleşik ağaçta (6d5918538 → fd4c21a56). Tam senaryo ilk koşuda dört kırmızı verdi: üçü senaryonun tarih alanından ÇIKMADAN okumasıydı (karar artık alandan çıkınca; adımlar gerçek kullanıcı gibi düzeltildi), biri gerçek bir eksikti (tarih değişmeden çıkınca pay gereksiz yere yeniden soruluyordu) → giderildi; son koşu 43 / 43. Kullanıcıya 'hazır ve denendi' dediğimde yalnız hız ölçümü bitmişti; tam senaryo sonradan koştu (ders: sonuç satırı görülmeden 'denendi' yazılmaz).
- BM-255-KABUL-A9-2 ({T} UTC): birleşik ağaçta 33 gizli kabul setinin hepsi koştu. Tutmayan 26 hücrenin HİÇBİRİ program hatası değil: 21'i S-255-30 = A ile çıkan davranış (2.5.4'ün gerçek koduyla yan yana 21 / 21 AYNI sayı), 3'ü kilitsiz dosyanın yanlış yazılmış beklentisi, 1'i S-MMI-4 = A ile eklenen gider türü (15 → 16), 1'i işleyiş süzgeci İS-1. Beklentiler kaynağıyla güncellendi; dört set yeniden koşuyor.
- KULLANICI ({T} UTC, AYNEN: "Sıkıştırma hazırlığı da yap") → her şey kaydedildi ve gönderildi; KALDIĞIM YER `2.5.5-DEVAM/DURUM.md`.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
