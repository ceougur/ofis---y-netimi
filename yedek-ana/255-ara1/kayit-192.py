import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- S-255-38 SORULDU ({T} UTC kaydı; 24.12.2026 ≈22:25 UTC turunun son iletisinde, güvenlik işinin günüyle birlikte). Yanıt gelene kadar A (bilinen sınır) duruyor; 2.5.5'in belgesinde yazılı.
- BM-255-MUH-25 ({T} UTC 24.12.2026; 94db78c22): muhasebe modeli bakım 25 ile yeni program (fa3c50780), değişen kuralların 32 senaryosu: 1.828 satır aynı, sınıfsız fark 0. Kalanların hepsi okundu: aracın eşleme eksiği (Kural Farkı Düzeltildi satırı, Excel kartının ikinci devir seçeneği) kapandı · ayın son gününde O GÜN alınan Bilanço'da "Biten Ay Mahsupsuz" yazmaz (ay ertesi gün biter; doğru) · s48: eksi stokla devreden üründe 1 Ocak Bilançosu fazladan "Satışların Maliyeti Tahminidir" der (sayı aynı; 2.5.6) · s160y: kilit 31.03 → 31.12 → 30.06 → yeniden 31.12 olunca bağın sınırı (program 280,00, model 408,00; dört şart, bakiye aynı; modelin okuması benim yorumumdu, kararın sözü değil; 2.5.6'da sorulur) · s190a / s194a: geçen yıl bankaya geçmiş POS satışının iadesi Kaynaksız girilir, üst sınırı program göremez (BİLİNEN SINIR yazıldı) · s214a / s239d: S-255-38 ailesi (Alacak Yaz / Borç Yaz için de geçerli; belgede düzeltildi).
  ÖLÇÜLMEYEN (ders 62): devirden sonraki `acik_kalemler` raporu bu araçta programla eşli değil (cari modeli o kalemleri ayrıca karşılaştırır).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
