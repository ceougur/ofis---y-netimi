import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def satir(s,bas,yeni):
    i=s.index(bas); j=s.index('\n',i); return s[:i]+yeni+s[j:]
p='2.5.5-IS-LISTESI.md'; s=oku(p)
i=s.index('## A. KAPSAM VE DURUM ('); j=s.index(')',i); s=s[:i]+f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026'+s[j:]
s=satir(s,'| ZEMİN | tek göç',"| ZEMİN | tek göç adımı (68 → 69), Devri Yenile kapısı, hesap adları, test işlerinin bölünmesi (ana oturum) | Z1–Z6 ve Z7 (1)–(4), (6) BİTTİ (`t255-zemin`; tam test, bağımsız göz) · Z6b BİTTİ (`t255-birlesim-4`) · zorunlu yedek alınamayınca nedenin yazılması YAZILDI (960721139, dal claude/ajan-255-gunluk-4-ana; 4 / 4, komşuları yeşil), birleşim bekler | eski kodda kırmızısı · sürücü (Z7 (7)) · Z4'ün hızı ve BILANCO.md |")
s=satir(s,'| para | devredilmiş dosyada',"| para | devredilmiş dosyada borç sırası; kartın Kalan'ı; yeni kart sınırı; ikinci yıl devri | SON düzeltme turu BİRLEŞTİ (`t255-birlesim-3`) · S-255-29 = A (kod zaten böyle) · bağımsız göz `dk-son-1` ÇALIŞIYOR | `dk-son-1` temiz çıkınca `para-2` (H1–H36) ve `para-3` (L1–L23) birlikte başlar; görev metinleri hazır, tabanları `t255-birlesim-5` (etiket henüz YOK) |")
s=satir(s,'| go | Gider Ödemesi,',"| go | Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı | SON düzeltme turu BİRLEŞTİ (`t255-birlesim-3`) · son adım, Ön Denetim'in 'Karşılığı Girilmemiş Ödeme' satırı YAZILDI (2205e47a0, dal claude/ajan-255-go-3-ana; 25 / 25), birleşim bekler · bağımsız göz `dk-son-1` ÇALIŞIYOR | satırın eski kodda kırmızısı ve ekranı |")
s=satir(s,'| fatura | iptalde ters',"| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | `fatura-1` BİRLEŞTİ (`t255-birlesim-4`; gizli kabul 134 / 134, birleşik ağaçta 170 / 170) · iki bağımsız göz ÇALIŞIYOR (`dk-fatura-hesap`, `dk-fatura-ekran`) · `fatura-2` 13:27'de BAŞLADI (taban `t255-birlesim-4`) | tam test (sürüyor), hız |")
s=s.rstrip('\n')+f"""
- BM-255-ARA-1 (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026): (1) S-PG-9 = B'nin bilgi satırı: 'karşılığı girilmemiş ödeme' Vade Takip'in 'Verilen Avans (Karşılığı Girilmedi)' etiketiyle AYNI tanımdır; devir gününde açık kısmı sayılır, silinmiş cari sayılmaz; tek ödemede cari, gün ve tutar, çoğunda adet, toplam ve en büyük beş cari yazılır; çek / senetle ödenmişte adım 'Alacak Yaz', kilitli dönemde önce kilidi kaldırma. Devir DURMAZ. (2) Zorunlu yedek alınamazsa (D BM-255-ZEMIN-3 (2)'nin uygulanışı) devir, Devri Yenile ve Devri Geri Al aynı düzende yazar: ne oldu (yedeği yazanın nedeni), neden başlamadı, nedene göre ne yapmalı; veri değişmez, engel kalkınca aynı iş yapılır. (3) `para-3`e iki eski devir hususu girdi (3.7 geçen yıl taksite sayılmış çek yeni yılda dönünce taksit açılır; 3.8 Mahsup Et devrin özet satırını aday göstermez; L22, L23): ikisi de S-KD3-3 = a'nın sonucu, yeni para kuralı değil.
  ÇELİŞKİ DENETİMİ: S-PG-1…9, S-255-6 = A, DEVİR NEDEN DURDU, S-KD3-3 = a, S118 = B okundu; aykırı karar yok.
"""
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — ARA KAYIT (kullanıcı, 13:30, AYNEN: "sıkıştırma hazırlığı yap ve sıkıştırma için bir an oluştur"; 13:31: "zorunlu yedek kırmızısını da unutma"): `devir-karsiliksiz-255` 4 / 4 (`devir-d3-plan` ile 25 / 25). ZORUNLU YEDEK KIRMIZISI KAPANDI: program nedeni doğru yazıyordu, test onu işin kaydında arıyordu; Devri Yenile'nin başlangıcı yanıtın içinde biter, neden yanıttadır → test düzeldi, `zorunlu-yedek-255` 4 / 4; ileti komşuları (`devir-d3-ileti-tum`, `devir-d4b1-sinif`, `devir-d4c3-g`, `devir-d5t2-saf`, `son-mm1-ileti`) yeşil. KOŞULMADI: iki yeni testin eski kodda kırmızısı. İki yeni kod henüz birleşmedi. TAM TEST 53343c969 13:21'den beri sürüyor, sonucu yok. MUTABAKAT tohum 256 (her işlemde doğrulama) sırada bekliyor.
"""
yaz(p,k)
yaz('2.5.5-DEVAM/DURUM.md',f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-7, BM-255-BIRLESIM-4, BM-255-ARA-1). AÇIK SORU YOK.

## Süren
- Beş ajan: `dk-son-1` (a8d4c4cc05c11c899) ve `dk-son-2` (a2f58e04dd73ca7e4), taban `t255-birlesim-3`; `dk-fatura-hesap` (ae9c29b0a710f2400) ve `dk-fatura-ekran` (a04ea1f6e1233622d), taban `t255-birlesim-4`; `fatura-2` (a971564e99c374cc0; kod yazar, dal claude/ajan-255-fatura-2), taban `t255-birlesim-4`. Bitince iletileri `ana-yanit/` (ana-yanit.py; `fatura-2` AD sözlüğüne eklendi).
- `dk-son-2` alış fiyatında YÜKSEK / ORTA bulursa fiyatın geri dönmesi sürümden ÇIKAR (S-255-30 = A), kullanıcıya söylenir; `dk-son-1` go / para'da yine YÜKSEK / ORTA bulursa FREN SORUSU (beklenir).
- Tam test 53343c969 (özet: ana-yk/para254-tmp/kapi/255-birlesim-4/ozet-255-birlesim-4.txt) · mutabakat tohum 256, ilk 200 işlem, her işlemde doğrulama (ana-yk/ek-tmp/mt256c.sh).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = 53343c969 · `gunluk-255` = 960721139 (zorunlu yedek; dal claude/ajan-255-gunluk-4-ana) · `go2-255` = 2205e47a0 (bilgi satırı; dal claude/ajan-255-go-3-ana).

## Sırayla
1. İki yeni kod → aday-255'e birleşim (ortak dosya: `test/devir-d3-ileti-tum.test.mjs`, iki ayrı satır); ikisinin eski kodda kırmızısı (nr-255 ağacında) ve bilgi satırının ekranı.
2. Gözler bitince bulguları kendin üret; temizse ya da düzeltmeler birleşince etiket `t255-birlesim-5` (deftere yaz) → tam test → `para-2` ve `para-3` ajanları birlikte (kod-para-2-istem.txt, kod-para-3-istem.txt).
3. Fatura hız ölçümü (100 bin satır, boş makine): Mizan, KDV Özeti, Gelir Tablosu ≤ 5 sn, İptal Et, Cari Listesi.
4. ZEMİN: sürücü Z7 (7), Z4 hızı, BILANCO.md · kb-1 / mb-1 koşuları · TEK kâhin bakımı (S-255-29 = A cümlesi, S-255-22 = A, S-255-28 = A, gider türü listesine 16. tür) · `kapi` işi (özel metin) · `kucuk-o` (site; canlıya yalnız onayla).
5. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması.
6. `gecmis`: kalan adım ve kullanıcıya söylenecekler yalnız özel notta (kararlar.md).
""")
print('yazıldı',T)
