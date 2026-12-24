import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def satir(s,bas,yeni):
    assert s.count(bas)==1,(bas,s.count(bas)); i=s.index(bas); j=s.index('\n',i); return s[:i]+yeni+s[j:]
p='2.5.5-IS-LISTESI.md'; s=oku(p)
i=s.index('## A. KAPSAM VE DURUM ('); j=s.index(')',i); s=s[:i]+f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026'+s[j:]
s=satir(s,'Birleşik kod: 53343c969',"Birleşik kod: 22b75f375 (dal claude/ajan-255-birlesim-ana) = `t255-birlesim-4` + zorunlu yedeğin nedeni + 'Karşılığı Girilmemiş Ödeme' satırı (düğmesi Raporlar › Vade Takip'i açar). Program kodu çalışma dalına ve GitHub'ın testlerine son aday kapısından önce girmez. Satırların önceki uzun hâli `-KAYIT`ta (\"A TABLOSUNUN ÖNCEKİ HÂLİ\").")
s=satir(s,'| para | devredilmiş dosyada',"| para | devredilmiş dosyada borç sırası; kartın Kalan'ı; yeni kart sınırı; ikinci yıl devri | iki düzeltme hakkı da kullanıldı · bağımsız göz `dk-son-1` taslağında 1 YÜKSEK (Y1) ve 1 ORTA (O1); Y1'i ana oturum kendi betiğiyle üretti (D BM-255-GOZ-1) | **FREN SORUSU** `dk-son-1` bitince sorulur ve BEKLENİR; yanıttan sonra `t255-birlesim-5` → `para-2` (H1–H36) ve `para-3` (L1–L23) birlikte |")
s=satir(s,'| gunluk | günlük iş incelemesinin',"| gunluk | günlük iş incelemesinin sekiz bulgusu | `dk-son-2` alış fiyatında 3 ORTA buldu, biri ana oturumda üretildi → S-255-30 = A gereği **fiyatın geri dönmesi sürümden ÇIKIYOR** (kod yazıldı, testi koşuyor) · görüşme notu ve stok bölümü bağımsız gözde sürüyor | çıkarmanın birleşmesi · kalan bölümlerin hükmü |")
s=satir(s,'| go | Gider Ödemesi,',"| go | Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı | SON düzeltme turu BİRLEŞTİ (`t255-birlesim-3`) · Ön Denetim'in 'Karşılığı Girilmemiş Ödeme' satırı BİRLEŞTİ (22b75f375; eski kodda kırmızı, ekrandan 6 / 6) · bağımsız göz `dk-son-1` ÇALIŞIYOR, taslakta go bulgusu yok | `dk-son-1`in son raporu |")
s=satir(s,'| fatura | iptalde ters',"| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | `fatura-1` BİRLEŞTİ (`t255-birlesim-4`) · `dk-fatura-ekran` taslağı: 1 YÜKSEK, 2 ORTA, 3 DÜŞÜK; üçü de ana oturumda düzeltildi, testleri koşuyor (D BM-255-GOZ-1) · `dk-fatura-hesap` ÇALIŞIYOR (şimdiye kadar YÜKSEK / ORTA yok) · `fatura-2` ÇALIŞIYOR | düzeltmenin birleşmesi, dar kontrolü · tam test · hız |")
s=satir(s,'| ZEMİN | tek göç',"| ZEMİN | tek göç adımı (68 → 69), Devri Yenile kapısı, hesap adları, test işlerinin bölünmesi (ana oturum) | Z1–Z6b BİTTİ · Z7 (7) BİTTİ: muhasebe sürücüsü 'otomatik' listeyi programın kendi seçiminden okur, 29 senaryoda sınıflanmamış fark 19 → 0 (1e19dc5dd, dal claude/ajan-255-zemin-2-ana) · zorunlu yedeğin nedeni BİRLEŞTİ (eski kodda Yıl Sonu Devri ve Devri Yenile 'beklenmeyen' yazıyor) | Z7 (7)'nin birleşmesi · Z4'ün hızı ve BILANCO.md |")
s=s.rstrip('\n')+f"""
- BM-255-GOZ-1 (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026; bağımsız gözlerin taslakları, hepsi ana oturumda yeniden üretildi): (1) ALIŞ FİYATI: 2.5.1'de iptal edilmiş 1.000'lik alış varken 110'luk alış iptal edilince kart 1.000 oluyor (2.5.4'te 110 kalır) → S-255-30 = A gereği silinen / iptal edilen alışta fiyatın geri dönmesi 2.5.5'ten ÇIKTI; kart 2.5.4'teki gibi son yazılan fiyatta kalır. KALIR: Düzenle'de fiyatlı son kalem ölçülür (10 × 150 + 1 bedelsiz, 160 olunca kart 160); S-255-28 = A. S-255-18 = A sonraki sürüme (C). (2) KİLİTLİ AY: iptal edilmiş faturası olan carinin türü kilide rağmen değişiyor, 120 / 320 kayıyordu (banka planı A3'e aykırı) → iptal edilmiş fatura da 'o ayda hareket' sayılır. (3) İptal Et penceresi açılırken belge yeniden okunur (kart gece yarısını geçerse gün yanlıştı). (4) Yevmiye PDF'inde hücre altı satıra kadar sarılır ('KDV İndirim Dönemi' yılı kesiliyordu). (5) Y1: 2.5.4 ile yazılmış, tarihi geriye alınmış bağlı tahsilat yeni kodda şüpheli tutarı 500'den 300'e indiriyor; Değersiz yazılmışsa Mutabakat Testi kırmızı. Neden: normal borç yazımda BUGÜNE, hesapta tahsilatın GÜNÜNE göre ölçülüyor. 2.5.4'ün gerçek davranışı ölçüldü: sade örnekte (600 + 500, 800 gelir) ve kilitli iadelide kaydı ALMIYOR, ne yapılacağını yazıyor; yalnız kilitsiz iadelide alıyor. Kararın yazıldığı anda satırda saklanması ayrı ağaçta denendi (claude/ajan-255-para-deneme, birleşmez): eski kayıtlarda fark kalmadı, ama 'önce tahsilat sonra kilit' ve 'sil, geri yükle' yolları da yazılmalı. Karar kullanıcıda (fren sorusu).
  ÇELİŞKİ DENETİMİ: S-255-18, S-255-28, S-255-30, S-D4B1-1, D BM-254-SON-LISTE A17 (Düzenle'de fiyat), banka planı A3, S-MMI-4, S-255-1, S-255-7, S-255-19, S-255-29, S155 = A, S181 = B okundu; (1) kullanıcının S-255-30 yanıtının uygulanmasıdır, öbürlerinde aykırı karar yok.
"""
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — SIKIŞTIRMADAN DÖNÜŞ (13:33) VE BAĞIMSIZ GÖZLERİN TASLAKLARI: iki küçük kod birleşti (0d0aa15f1), eski kodda kırmızıları okundu (bilgi satırı 3, zorunlu yedek 3; Devri Yenile hücresi ayrı zorlandı: 'yenile:beklenmeyen'); birleşik ağaçta 364 / 364; bilgi satırının ekranı 6 / 6 (Ön Denetim → Vade Takip → Karşılığını Yaz → Yeniden Denetle). MUTABAKAT tohum 256 (ders 6): ilk 200 işlem her adımda doğrulamayla 2.5.4'te temiz; 192. işlemin reddi seyrek doğrulamanın ürünüydü, program hatası değil. SÜRÜCÜ: s42, s74, s75, s50, s204a kapandı. KULLANICI (≈ 13:41, AYNEN: "defter kahini, cari kahini, muhasebe kahini koşuları yapıyorduk önceleri, hala devam ediyormu bu testler?") → yanıtlandı: sürüyor; 2.5.5 için kâhin ↔ program karşılaştırması kalan para ve fatura paketleri birleşince. Makine: yük 4–5 / 4 çekirdek (bir kez 16'ya sıçradı, tam testin e-Belge uygunluk dosyası), boş bellek 13 GB, disk 8,8 GB. Tam test 53343c969 sürüyor.
"""
yaz(p,k)
yaz('2.5.5-DEVAM/DURUM.md',f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kaydı (BM-255-GOZ-1).

## Kullanıcıya sorulacak (beklenir)
- FREN SORUSU: `dk-son-1` bitince, bütün para bulgularıyla TEK soru: 'faturadan fazla gelen para' işi (S-255-7, S-255-19) bu sürümden çıksın mı (öneri), yoksa üçüncü ve son kez düzeltilsin mi. Dayanak: ana-yk/ek-tmp/y1c.txt, y1d.txt, y1e.txt, y1f.txt; deneme dalı claude/ajan-255-para-deneme. O1 (Devri Yenile'nin yanlış nedeni) küçük, aynı soruda söylenir.

## Süren
- Beş ajan: `dk-son-1` (a8d4c4cc05c11c899), `dk-son-2` (a2f58e04dd73ca7e4; yalnız not ve stok), `dk-fatura-hesap` (ae9c29b0a710f2400), `dk-fatura-ekran` (a04ea1f6e1233622d), `fatura-2` (a971564e99c374cc0; kod yazar). Bitince iletileri `ana-yanit/`.
- Tam test 53343c969 (özet: ana-yk/para254-tmp/kapi/255-birlesim-4/).
- Ağaçlar (/root/destek-ortam/ana-yk): `gunluk-255` = 22b75f375 (birleşim ucu) · `go2-255` = 1e19dc5dd (sürücü; dal claude/ajan-255-zemin-2-ana) · `zemin-255` = 22b75f375 + fatura gözünün üç düzeltmesi (commit'siz) · `kucuk-e-255` = 22b75f375 + fiyatın çıkarılması (commit'siz) · `nr-255` = deneme · `tablo-255` = 22b75f375 (eski kod kırmızısı için) · `aday-255` = 53343c969 (mutabakat koşusu).

## Sırayla
1. İki commit'siz işin testleri → commit → birleşim (go2-255 dahil) → etiket `t255-birlesim-5` yanıttan sonra.
2. Kullanıcının yanıtı → para ailesinin kapanışı → tam test → `para-2` ve `para-3` ajanları birlikte.
3. Fatura düzeltmelerine dar kontrol (yalnız o fark). Fatura hız ölçümü (100 bin satır, boş makine).
4. ZEMİN: Z4 hızı, BILANCO.md · kb-1 / mb-1 koşuları · TEK kâhin bakımı · `kapi` işi · `kucuk-o` (canlıya yalnız onayla).
5. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması.
6. `gecmis`: kalan adım yalnız özel notta (kararlar.md).
""")
print('yazıldı',T)
