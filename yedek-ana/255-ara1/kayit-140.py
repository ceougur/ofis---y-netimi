import os,re
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
p='2.5.5-IS-LISTESI.md'; s=oku(p)
def d(e,y,n=1):
    global s
    assert s.count(e)==n,(s.count(e),e[:90]); s=s.replace(e,y)
d('## A. KAPSAM VE DURUM (13:57 UTC 24.12.2026)',f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026)')
i=s.index('Birleşik kod: 22b75f375'); j=s.index('\n',i)
s=s[:i]+"Birleşik kod: a5830b5e9 (dal claude/ajan-255-birlesim-ana) = `t255-birlesim-4` + zorunlu yedeğin nedeni + 'Karşılığı Girilmemiş Ödeme' satırı + Alış Fiyatı'nın geri dönmesinin ÇIKMASI (8d56f2bc5) + muhasebe sürücüsü. Program kodu çalışma dalına ve GitHub'ın testlerine son aday kapısından önce girmez. Satırların önceki uzun hâli `-KAYIT`ta (\"A TABLOSUNUN ÖNCEKİ HÂLİ\")."+s[j:]
def satir(ad,yeni):
    global s
    m=[x for x in s.split('\n') if x.startswith(f'| {ad} |')]; assert len(m)>=1,ad
    s=s.replace(m[0],yeni,1)
satir('para',"| para | devredilmiş dosyada borç sırası; kartın Kalan'ı; yeni kart sınırı; ikinci yıl devri | iki düzeltme hakkı da kullanıldı · bağımsız göz `dk-son-1` BİTTİ: 1 YÜKSEK (Y1), 1 ORTA (O1) · **FREN SORUSU S-255-31 SORULDU** (14:12 UTC) · dar yol (öneri A) ayrı ağaçta hazır, testleri koşuyor · O1'in düzeltmesi yazıldı, testi sırada | YANIT BEKLENİR → `t255-birlesim-5` → dar kontrol `dk-son-3` (görev metni hazır) → `para-2` (H1–H36) ve `para-3` (L1–L23) birlikte |")
satir('gunluk',"| gunluk | günlük iş incelemesinin sekiz bulgusu | S-255-30 = A gereği **Alış Fiyatı'nın geri dönmesi sürümden ÇIKTI, BİRLEŞTİ** (8d56f2bc5: 286 / 286, ekran 112, örnek 2.5.4 ile aynı) · görüşme notu ve stok bölümü `dk-son-2`de sürüyor | kalan bölümlerin hükmü · çıkarmanın dar kontrolü (`dk-son-3`) |")
satir('go',"| go | Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı | BİTTİ, BİRLEŞTİ; bağımsız göz `dk-son-1` temiz (gider ödemesinde bulgu yok) | yok |")
satir('fatura',"| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | `fatura-1` BİRLEŞTİ · `dk-fatura-ekran` BİTTİ (1 YÜKSEK, 2 ORTA, 3 DÜŞÜK): üçü de düzeltildi, ekran testi koşuyor · `dk-fatura-hesap` ÇALIŞIYOR (YÜKSEK / ORTA yok) · `fatura-2` ÇALIŞIYOR | düzeltmenin birleşmesi, dar kontrolü · hız |")
satir('kapi',"| kapi | uzaktan bağlanma ve lisans uçlarının zayıf noktaları (AYRI iş; S-254-KAPI-IS = A) | tasarımı yazılıyor (14:17 UTC; ayrıntı yalnız ana oturumun özel klasöründe) | kod, kendi incelemesi; canlıya yalnız o gün kullanıcı onayıyla |")
satir('son aday',"| son aday | bütün paketler birleşince | sürüm belgesi, sürüm notu ve kılavuz TASLAĞI hazır (docs/devir/2.5.5-DEVAM/taslak/) | tam kapı · DOKUNMADAN KAYDET · günlük iş listesinin tamamı · mali müşavir ve ekran incelemesi · taslakların son kodla denetimi, resimler, PDF · CI, Uzun Doğrulama, Windows iki kez · paket |")
s=s.rstrip('\n')+f"""
- BM-255-GOZ-2 (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026): (1) `dk-fatura-ekran`, `dk-son-1` ve belge taslağı BİTTİ (iletileri `ana-yanit/`). (2) Alış Fiyatı'nın geri dönmesi çıktı ve birleşti; göç 69'da yalnız öbür paketlerin kolonları kaldı; `devir-d4b1-uygula`nın 840'ı 2.5.4'teki hâline döndü (kart ile fiyatı donuk saatte aynı anda yazılır; işleyen saatle S-255-28 = A `devir-d4a6-stok-degeri`de). (3) Yevmiye PDF'i testi DİŞSİZDİ (eski kodda da yeşil): sütun ancak uzun açıklamalı çok satır varken daralır; test öyle yazıldı, eski kodda 'Nisan…' ile kırmızı. (4) `mali-tablo-rapor-255`in 'azalan KDV' hücresi artık Düzenle ile üretilir (S-255-3 = A: mahsuplu ayın faturası silinmez). (5) O1: Sıra No kartın yazısıdır; kapatılmış kart kendi nedeniyle söylenir; ayrı ağaçta, S-255-31'in yanıtıyla birleşir.
  ÇELİŞKİ DENETİMİ: S-255-30 = A, S-255-28 = A, S-D4B1-1 = A, S-255-3 = A, S-MMI-1 = A, DEVİR NEDEN DURDU okundu; aykırı karar yok.
"""
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p)
k=k.rstrip('\n')+f"""

- {T} UTC 24.12 — SIKIŞTIRMADAN DÖNÜŞ (sayaç 3 → ZORUNLU OKUMA YAPILDI: iş listesi A / C / son D'ler, KAYIT'ın son kayıtları, prensip belgesi; sayaç 0). TAM TEST 53343c969: 00. parça 2.267 / 2.271; üç kırmızı yük sıçramasından (`edm-tek-ucus-giris-244` T7, T9 ve `ebelge-uygunluk` istisna 301: 'fetch failed'; T7 normalde 0,3 sn, o koşuda 9,6 sn sürmüş, sunucu boşta kalan bağlantıyı 5 sn'de kapatıyor; tek başına 11 / 11 ve 55 / 55), dördüncüsü D BM-255-GOZ-2 (4) (düzeldi, 15 / 15). MUTABAKAT tohum 256 her işlemde doğrulamayla iki kodda da temiz (2.5.4 ve 53343c969). S-255-31'in örneği iki kodda sonuna kadar denendi: 800 bağlı 409; 600 + 200 ya da 800 bağsız kabul, davalık 300. `dk-son-1`in ek bulgusu (2.5.4'ün kabul ettiği geriye tarihli bağlı 600'ün 409 'yöneticinize bildirin' alması) dar yolda yok (200 = 2.5.4). Alış Fiyatı örneği 110 = 2.5.4. DAR YOL: şüpheli ailesinin 31 dosyası koşuyor, 225 yeşil, kırmızı 0 (sürüyor). SONRAKİ SÜRÜME: iki e-Belge testinin 5 sn'yi aşan yük duraklamasına duyarlılığı.
"""
yaz(p,k); print('yazıldı',T)
