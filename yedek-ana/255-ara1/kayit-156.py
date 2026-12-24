import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
i=t.index('## A. KAPSAM VE DURUM ('); j=t.index('\n',i)
t=t[:i]+f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026)'+t[j:]
bir('Birleşik kod: 25a09cc5f (dal claude/ajan-255-birlesim-ana; son etiket `t255-birlesim-6` = 59d5c7281; etiketten sonra yalnız rapor tablosunun toplam satırı ve bir ekran testi).',
    'Birleşik kod: 746ef549d = `t255-birlesim-7` (dal claude/ajan-255-birlesim-ana): `t255-birlesim-6` + mali tabloların toplam satırı + S-255-32 = A.')
bir('(dal claude/ajan-255-kilavuz-ana, 66ec3df56)','(dal claude/ajan-255-kilavuz-ana, 44fc47cdc; PDF denetimi 39 / 39; metin denetimi on beş başlık eklenince yeniden koşuyor)')
bir('S-255-32 = A (kullanıcı), birleştiriliyor','S-255-32 = A (kullanıcı) BİRLEŞTİ (746ef549d; davalık ve kilit komşuları 638 / 638)')
bir("S-255-32'nin bağımsız gözü (`dk-o5`)","S-255-32'nin iki bağımsız gözü (`dk-o5-a`, `dk-o5-b`) ÇALIŞIYOR")
t+=f"""
- BM-255-DAVALIK-BIRLESIM ({T} UTC 24.12.2026): S-255-32 = A birleşik koda girdi (746ef549d = `t255-birlesim-7`). KANIT (ana oturum): on iki sıra, iki sürüm yan yana (`o5.mjs`); üreteç, dosyayı 2.5.4 yazar, tohum 1–11, 101–111 ve 1000–1147 (yaklaşık 3.000 müşteri): birleşimden önceki kod birkaç cariyi yeşilden kırmızıya çeviriyordu, yeni kod 0; kalıcı test 14 / 14, önceki kodda beklenen nedenle kırmızı; komşular 638 / 638. İki göz farklı yönlere bakar (`dk-o5-istem.txt`): (a) 2.5.4 dosyası, yıl sonu devri; (b) baştan yazılan sıralar, geçmiş ayların sessiz değişimi, hız. İkisinin de bulgusu yoksa bu konu 2.5.5'te KAPANIR; YÜKSEK / ORTA çıkarsa yeni tur AÇILMAZ, düzeltme geri alınıp BİLİNEN SINIR yazılması kullanıcıya sorulur.
  ÇELİŞKİ DENETİMİ: DÖNGÜ FRENİ (2) (kullanıcı 21.12.2026), S-255-7 = A, S-255-31 = A okundu; aykırı yok.
- BM-255-UZAKTA-2 KAPANDI: kullanıcı 16:06 UTC'de döndü; 5 dk yetkisiyle uygulanan karar yok, kendisine 16:09'daki ara raporda yazıldı.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
