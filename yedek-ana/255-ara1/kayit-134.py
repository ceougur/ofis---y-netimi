import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def satir(s,bas,yeni):
    i=s.index(bas); j=s.index('\n',i); return s[:i]+yeni+s[j:]
p='2.5.5-IS-LISTESI.md'; s=oku(p)
i=s.index('## A. KAPSAM VE DURUM ('); j=s.index(')',i); s=s[:i]+f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026'+s[j:]
i=s.index('Birleşik kod: '); j=s.index('\n',i)
s=s[:i]+"Birleşik kod: 53343c969 = `t255-birlesim-4` (dal claude/ajan-255-birlesim-ana): t255-birlesim-3 + `fatura-1` + S-255-20 (taksitler geri gelir) + iş akışları. Program kodu çalışma dalına ve GitHub'ın testlerine son aday kapısından önce girmez. Satırların önceki uzun hâli `-KAYIT`ta (\"A TABLOSUNUN ÖNCEKİ HÂLİ\")."+s[j:]
s=satir(s,'| ZEMİN | tek göç',"| ZEMİN | tek göç adımı (68 → 69), Devri Yenile kapısı, hesap adları, test işlerinin bölünmesi (ana oturum) | Z1–Z6 ve Z7 (1)–(4), (6) BİTTİ (`t255-zemin`; tam test, bağımsız göz) · Z6b BİTTİ (`t255-birlesim-4`): yayının testleri iki işte (birim 81 dk, ekran 153 dk), bağımsız kâhinler uçtan uca işten ayrıldı (192 → ~160 dk), yedi yeni ekran senaryosu GitHub'da | dolu diskin cümlesi · sürücü (Z7 (7)) · Z4'ün hızı ve BILANCO.md |")
s=satir(s,'| gunluk | günlük iş',"| gunluk | günlük iş incelemesinin sekiz bulgusu | S-255-30 = A'nın SON düzeltme turu BİRLEŞTİ (`t255-birlesim-3`; D BM-255-GUNLUK-SON) · S-255-20 = A'nın kodu YAZILDI ve BİRLEŞTİ (`t255-birlesim-4`) · bağımsız göz `dk-son-2` ÇALIŞIYOR | yine YÜKSEK / ORTA çıkarsa fiyatın geri dönmesi bu sürümden çıkar |")
s=satir(s,'| fatura | iptalde ters',"| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | `fatura-1` BİRLEŞTİ (`t255-birlesim-4`; gizli kabul 134 / 134, birleşik ağaçta 170 / 170) · iki bağımsız göz ÇALIŞIYOR (`dk-fatura-hesap`, `dk-fatura-ekran`) | tam test (sürüyor), hız · `fatura-2` |")
s=s.rstrip('\n')+f"""
- BM-255-BIRLESIM-4 (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026; 53343c969 = `t255-birlesim-4`): (1) `fatura-1` birleşti. BANKA MASRAFI yıl sonu reddine girmez: Banka › Ters Kaydet'te 31.12 tarihli masrafın ters kaydı 2.5.4'teki gibi yazılır (v2.5.4'ün gerçek koduyla aynı beş sayı); S-255-1 = A yalnız faturanın iptalini anlatır, iş emri §9 masraf için 'bugün de aynı' der. (2) S-255-20 = A'nın KODU: tutar küçültülünce kesilen taksitler (gün, tutar, not) faturanın kaydında durur; tutar geri büyütülünce kartın sonuna aynen döner, artanı son taksite yazılır (S-255-16 = A). Kart arada elle yeniden bölünmüş, iadeyle küçülmüş ya da plan formda değişmişse kayıt kullanılmaz; elle dokunulmamış kart eşit yeniden bölünür (S246 = B, S249 = A aynen). (3) İŞ SÜRESİ SINIRI: GitHub'da bağımsız kâhinler, yayında ekran testleri kendi işinde yan yana koşar; hiçbir adım, kayıt adı ya da beklenen liste düşmedi; kapı yeni işin sonucunu da okur, `ci-kapi-listesi` testi bunu tutar.
  ÇELİŞKİ DENETİMİ: S-MMI-1 = A, S-255-1 = A, S-255-2 = A, S246 = B, S249 = A, S-255-16 = A, CLAUDE.md 'İŞ SÜRESİ SINIRI' ve ders 49 okundu; aykırı karar yok.
"""
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — BİRLEŞİM 4: fatura testleri birleşik ağaçta 69 / 69 ve 101 / 101. S-255-20: `gunluk-255` G3-6 (dokuz yol) yeni kodda yeşil, eski kodda kırmızı ('2026-12-12 900' — tek taksit; nedeni okundu). İş akışı testleri 88 / 88, iki dosya ayrıştırıldı (ders 49). ESKİ TAM TEST (89abbb2ad): 9.053 / 9.060; yedi kırmızının yedisi de okunmuş ve `t255-birlesim-3`te kapanmıştı. YENİ TAM TEST 53343c969 üzerinde 13:21'de başladı. İki fatura gözü 13:20'de başladı. MUTABAKAT MOTORU tohum 256, 25 işlemde bir doğrulamayla 192. işlemde 'plan-closed': yayındaki 2.5.4'te de AYNEN çıkıyor; motor, iptalde programın kapattığı kartı ancak doğrulama adımında öğrenir — her işlemde doğrulamayla yeniden koşuluyor.
"""
yaz(p,k)
yaz('2.5.5-DEVAM/DURUM.md',f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-7, BM-255-BIRLESIM-3, BM-255-BIRLESIM-4). AÇIK SORU YOK.

## Süren
- Ajanlar: `dk-son-1` (a8d4c4cc05c11c899) ve `dk-son-2` (a2f58e04dd73ca7e4), taban `t255-birlesim-3`; `dk-fatura-hesap` (ae9c29b0a710f2400) ve `dk-fatura-ekran` (a04ea1f6e1233622d), taban `t255-birlesim-4`. Bitince iletileri `ana-yanit/` (ana-yanit.py). `dk-son-2` alış fiyatında YÜKSEK / ORTA bulursa fiyatın geri dönmesi sürümden ÇIKAR (S-255-30 = A), kullanıcıya söylenir; `dk-son-1` go / para'da yine YÜKSEK / ORTA bulursa FREN SORUSU (beklenir).
- Tam test 53343c969 (özet: ana-yk/para254-tmp/kapi/255-birlesim-4/ozet-255-birlesim-4.txt).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` ve `gunluk-255` = 53343c969.

## Sırayla
1. Fatura hız ölçümü (100 bin satır): Mizan, KDV Özeti, Gelir Tablosu ≤ 5 sn, İptal Et, Cari Listesi.
2. go-sunucu 7. adım (SendMessage ac2d3485dae560123) · `para-2`, `para-3`, `fatura-2` ajanları (gözler temiz çıkınca).
3. ZEMİN: dolu diskin cümlesi (ana-yk/z8-yedek), sürücü Z7 (7), Z4 hızı, BILANCO.md · kb-1 / mb-1 koşuları · TEK kâhin bakımı (S-255-29 = A cümlesi, S-255-22 = A, S-255-28 = A, gider türü listesine 16. tür) · `kapi` işi (özel metin) · `kucuk-o` (site; canlıya yalnız onayla).
4. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması. `dk-para-3`ün iki eski hususu (taksite sayılmış çek yeni yılda dönünce; Mahsup Et'te devrin özet satırı) → `para-3`ün metnine.
5. `gecmis`: kalan adım ve kullanıcıya söylenecekler yalnız özel notta (kararlar.md).
""")
print('yazıldı',T)
