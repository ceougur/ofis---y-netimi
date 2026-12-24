import os, re
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
oku=lambda p: open(K+p,encoding='utf-8').read()
def yaz(p,t): open(K+p,'w',encoding='utf-8').write(t)
p='2.5.5-IS-LISTESI.md'; t=oku(p)
i=t.index('## A. KAPSAM VE DURUM'); j=t.index('## B. ')
A=t[i:j]
sat=A.split('\n')
def satir(bas,yeni):
    n=[k for k,s in enumerate(sat) if s.startswith(bas)]
    assert len(n)==1,(bas,len(n))
    sat[n[0]]=yeni
sat[0]=f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026)'
k=[n for n,s in enumerate(sat) if s.startswith('Birleşik kod:')]; assert len(k)==1
sat[k[0]]='Birleşik kod: 25a09cc5f (dal claude/ajan-255-birlesim-ana; son etiket `t255-birlesim-6` = 59d5c7281; etiketten sonra yalnız rapor tablosunun toplam satırı ve bir ekran testi). Tam `npm test` (`t255-birlesim-5`): dörtte üçü bitti, 6.595 / 6.598; üç kırmızı bilerek değişen davranışın eski beklentisiydi, düzeltildi; son parça sürüyor. Kılavuz, sürüm numarası, sürüm notu ve sürüm belgesi 2.5.5 (dal claude/ajan-255-kilavuz-ana, 66ec3df56). Program kodu çalışma dalına ve GitHub\'ın testlerine son aday kapısından önce girmez. Satırların önceki uzun hâli `-KAYIT`ta.'
satir('| para |',"| para | devredilmiş dosyada borç sırası; kartın Kalan'ı; yeni kart sınırı; ikinci yıl devri | S-255-31 = A UYGULANDI, BİRLEŞTİ · `dk-son-3` bir yan etki buldu: davalık müşteride boş yere Mutabakat uyarısı → aday hazır (claude/ajan-255-o5-ana), **S-255-32 SORULACAK** (fren sorusu) | tam testin son parçası → `para-2` (H1–H36) ve `para-3` (L1–L26) birlikte · S-255-32'nin yanıtı |")
satir('| gunluk |',"| gunluk | günlük iş incelemesinin sekiz bulgusu | BİTTİ, BİRLEŞTİ; `dk-son-3` temiz (tek düzeltmesi İptal Et'in çift tıklaması, 9c3e2d021; eski kodda kırmızı, yenide yeşil) | yok |")
satir('| fatura |',"| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | `fatura-1` ve `fatura-2` BİRLEŞTİ (3da8fdece; gizli kabul 37 / 37); iptal ekranı 27 / 27 | `dk-son-4` (KDV payının dar kontrolü) ÇALIŞIYOR · hız |")
satir('| kucuk |',"| kucuk | ekran 8, WhatsApp 3, Operatör Merkezi 2 madde | `kucuk-e` ve `kucuk-e2` BİTTİ, BİRLEŞTİ; gizli kabul API 38 / 38, devir 8 / 8 · `kucuk-o` kodu BİTTİ (site deposu, gönderilmedi) | iki ekran kabulü sırada · `kucuk-o`nun canlıya alınması (yalnız kullanıcı onayıyla) |")
satir('| süzgeç |',"| süzgeç | 2.5.5'in kullanıcının göreceği her yeni davranışı, bugünkü programla yan yana (kullanıcıya SÖZ, 14:41) | İLK TUR BİTTİ (`isleyis-suzgeci.md`); `fatura-2` de geçti; iki düzeltme birleşti | `para-2`, `para-3` birleşince aynı süzgeç; ekran ayağı son adayın yürüyüşünde |")
satir('| son aday |',"| son aday | bütün paketler birleşince | sıra ve komutlar `SON-ADAY.md`; altı inceleme metni, birleştirme isteği ve yayın metni taslağı HAZIR; kılavuz iki yeni görüntüyle 36 sayfa | tam kapı (iki saat dilimi) · DOKUNMADAN KAYDET · günlük iş listesinin tamamı · mali müşavir ve ekran incelemesi · CI, Uzun Doğrulama, Windows iki kez · paket |")
t=t[:i]+'\n'.join(sat)+t[j:]
yaz(p,t); print('yazıldı',T)
