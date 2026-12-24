import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
p='2.5.5-IS-LISTESI.md'; s=oku(p)
i=s.index('## A. KAPSAM VE DURUM ('); j=s.index('\n',i); s=s[:i]+f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026)'+s[j:]
i=s.index('Birleşik kod: a5830b5e9'); j=s.index('\n',i)
s=s[:i]+"Birleşik kod: 38926025f = `t255-birlesim-5` (dal claude/ajan-255-birlesim-ana): bağımsız gözlerin bütün bulguları, S-255-30 = A (Alış Fiyatı'nın geri dönmesi çıktı) ve S-255-31 = A (şüpheli müşteride faturayı aşan tahsilat 2.5.4'teki gibi) birleşti. Tam `npm test` 14:34'te başladı. Program kodu çalışma dalına ve GitHub'ın testlerine son aday kapısından önce girmez. Satırların önceki uzun hâli `-KAYIT`ta (\"A TABLOSUNUN ÖNCEKİ HÂLİ\")."+s[j:]
def satir(ad,yeni):
    global s
    m=[x for x in s.split('\n') if x.startswith(f'| {ad} |')]; assert m,ad
    s=s.replace(m[0],yeni,1)
satir('para',"| para | devredilmiş dosyada borç sırası; kartın Kalan'ı; yeni kart sınırı; ikinci yıl devri | S-255-31 = A UYGULANDI, BİRLEŞTİ (`t255-birlesim-5`); O1 (Devri Yenile'nin kart cümlesi) BİRLEŞTİ · dar kontrol `dk-son-3` ÇALIŞIYOR | tam test yeşil → `para-2` (H1–H36) ve `para-3` (L1–L23) birlikte (DÖNGÜ FRENİ (1)) |")
satir('gunluk',"| gunluk | günlük iş incelemesinin sekiz bulgusu | S-255-30 = A gereği Alış Fiyatı'nın geri dönmesi ÇIKTI · `dk-son-2` BİTTİ: not (B4, cümle) ve fiyatsız açılış stoğu (B5) düzeldi, BİRLEŞTİ | dar kontrol (`dk-son-3`) |")
satir('fatura',"| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | `fatura-1` ve iki gözün bulguları BİRLEŞTİ (`dk-fatura-hesap`: YÜKSEK / ORTA yok, iki DÜŞÜK sonraki sürüme) · `fatura-2` ÇALIŞIYOR | dar kontrol (`dk-son-3`) · hız |")
satir('kapi',"| kapi | uzaktan bağlanma ve lisans uçlarının zayıf noktaları (AYRI iş; S-254-KAPI-IS = A) | tasarımı BİTTİ, ana oturumca okundu · kodu yazılıyor (yalnız yerelde, depoya girmez; ayrıntı ana oturumun özel klasöründe) | kendi incelemesi; canlıya yalnız o gün kullanıcı onayıyla |")
s=s.rstrip('\n')+f"""
- BM-255-GOZ-3 (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026; 38926025f = `t255-birlesim-5`): (1) DAR YOL: 2.5.4'ün ayırma kuralı aynen; tek ek, KİLİDİN faturaya yazdırmadığı kısım (S-255-7) önce normal borçtan, yetmezse eksiği en eski açık şüpheli kayıttan düşer. Faturayı aşan kısım bu kurala girmez. (2) B4: 'Notunuz kaydedilmedi' uyarısı notu değiştirenin kişinin kendi önceki kaydı olabileceğini de söyler (mantık değişmedi). (3) B5: S-255-28 yalnız değeri KARTTAN gelen üründe geçer (S-D4B1-1'in sınıfı, docs/2.5.2-IS-LISTESI.md:310); fiyatsız açılış stoğu olan ürün 2.5.4'teki gibi 0 TL ile devredilir (devredilmemiş dosyanın Bilanço'su da 0: S-KD3-3 = a) → BİLİNEN SINIR. (4) `dk-fatura-hesap` D1 (stok kartında sıra) ve D2 (geçen yılın faturası, sonraki yıl mahsupluyken iptal) → SONRAKİ SÜRÜME, BİLİNEN SINIR.
  ÇELİŞKİ DENETİMİ: S181 = B, S155 = A, S-255-7 = A, S-255-28 = A, S-D4B1-1, S-KD3-3 = a, S-255-1 = A okundu; aykırı karar yok.
"""
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — `t255-birlesim-5` (38926025f): KANIT: dar yolun yeni testi 28 / 28 (`supheli-degersiz-m2t5-251` ile), düzeltmesiz kodda 6 kırmızı (ret beklenen dört kabul; v2.5.4 dosyası 500 yerine 300); şüpheli ailesi 31 dosya 375 / 376, kalan tek beklenti 2.5.4'teki hâline döndü (yeşil). Fatura gözü: 13b, PDF ('Nisan…'), D2 penceresi yeni kodda yeşil, eski kodda beklenen nedenle kırmızı (ekran 25 / 25 ↔ 23 + 1 kırmızı). O1 34 / 34 + ileti testleri 122 / 122. B5 iki saat diliminde 9 / 9, eski kodda kırmızı (arşiv kartı 30 ↔ 0). Kesilen eski tam testin 01 ve 02. parçalarında o ana dek 1.368 test, kırmızı 0. KULLANICI (14:29 ve 14:30, AYNEN: "500 TL LİK DİĞER BORCUNDAN DÜŞSÜN KALAN 200 Ü"; "600 TL LİK FATURAYI SEÇİP NEDEN 800 YAZALIMKİ, FATURA NEYSE O YAZILSIN") → D BM-255-SORU-YANIT-8.
"""
yaz(p,k); print('yazıldı',T)
