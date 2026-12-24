import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
p='2.5.5-IS-LISTESI.md'; s=oku(p)
i=s.index('## A. KAPSAM VE DURUM'); j=s.index('\n## B. '); eskiA=s[i:j].rstrip('\n')
yeniA=f'''## A. KAPSAM VE DURUM ({T} UTC 24.12.2026)

Birleşik kod: 89abbb2ad = `t255-birlesim-2` (dal claude/ajan-255-birlesim-ana). Program kodu çalışma dalına ve GitHub'ın testlerine son aday kapısından önce girmez. Satırların önceki uzun hâli `-KAYIT`ta ("A TABLOSUNUN ÖNCEKİ HÂLİ").

| Paket | Ne | Şimdi | Kalan |
|---|---|---|---|
| para | devredilmiş dosyada borç sırası; kartın Kalan'ı; yeni kart sınırı; ikinci yıl devri | `para-1` ve düzeltme turu BİTTİ, BİRLEŞTİ (898c9edbb; D BM-255-PARA1-DUZELTME) · tam test ve bağımsız göz `dk-para-3` SÜRÜYOR | şüpheli müşteride fazla tahsilatın kabulü (S-255-19 = A) · `para-2` (ikinci yıl devri, geçen yılın kârı, bankadaki çek; H1–H36) · `para-3` (kartın Kalan'ı, yeni kart sınırı, iadenin küçülttüğü kart; L1–L21) |
| gunluk | günlük iş incelemesinin sekiz bulgusu | iki düzeltme turu BİTTİ, BİRLEŞTİ (883c0d422; D BM-255-GUNLUK-GOZ-2) · bağımsız göz `dk-gunluk-3` SÜRÜYOR | yeni düzeltme turu açılmaz (döngü freni); bulgu çıkarsa kullanıcıya sorulur |
| go | Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı | kod BİTTİ, BİRLEŞTİ (3b2a12b9a) · iki bağımsız göz BİTTİ: ekranda 4 ORTA, 5 DÜŞÜK (D BM-255-GO-GOZ-EKRAN), hesapta bulgu yok | **SIRADAKİ İŞ:** TEK düzeltme turu (ana oturumda), sonra bir bağımsız göz · `go-sunucu`nun 7. adımı (devrin geçmişi ile gider karşılığı, §3.13) |
| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | `fatura-1` ajanı ÇALIŞIYOR (10:11'den beri; taban `t255-fatura`) | ana oturumun koşuları, gizli kabul, iki bağımsız göz · `fatura-2` |
| tablo | Gelir Tablosu, Bilanço, Büyük Defter, Yevmiye'de hesap süzgeci | BİTTİ, BİRLEŞTİ (50c21c86e; gizli kabul 164 / 164; üç bağımsız gözün bulguları kapandı, tek kalan O1 → `para-2` §3.8) | birleşik kodda gizli kabul, iki saat dilimi, hız (Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn) |
| kucuk | ekran 8, WhatsApp 3, Operatör Merkezi 2 madde | `kucuk-e` ve `kucuk-e2` BİTTİ, BİRLEŞTİ (ad1dbef87), son bağımsız göz temiz (tek bulgusu gunluk'un ikinci turunda kapandı) · `kucuk-o` kodu BİTTİ (site deposu, gönderilmedi) | gizli kabulün uyarlaması · `kucuk-o`nun canlıya alınması (yalnız kullanıcı onayıyla) · sürüm notuna 'POS Geçişini Onaylama' yetkisi |
| onizle | e-Belge görünümü önizlemesi güncel Chrome'da | BİTTİ, BİRLEŞTİ (3b3d29103; bağımsız göz temiz) | yok |
| ZEMİN | tek göç adımı (68 → 69), Devri Yenile kapısı, hesap adları, test işlerinin bölünmesi (ana oturum) | Z1–Z6 ve Z7 (1)–(4), (6) BİTTİ (`t255-zemin`; tam test, bağımsız göz) | yayın iş akışının test işini bölmek (Z6b; 234 dk, sınırımız 240) · dolu diskin cümlesi · sürücü (Z7 (7)) · Z4'ün hızı ve BILANCO.md · ci.yml'ye yeni adımlar |
| kb-1, mb-1 | cari ve muhasebe kâhini bakımı (kodu görmez) | iki ajan da BİTTİ (2b390193d, ff0b53021) | ana oturumun koşuları; kâhin ↔ program karşılaştırması `fatura-2`, `para-2`, `para-3` birleşince |
| gecmis | eski kayıtlardaki müşteri bilgisinin silinmesi | PROVA BİTTİ (temiz; GitHub'a hiçbir şey yazılmadı) | beş soru (S-255-23…27); yazma günü ayrıca onay |
| kapi | uzaktan bağlanma ve lisans uçlarının zayıf noktaları (AYRI iş; S-254-KAPI-IS = A) | sırada | özel metniyle, kendi incelemesiyle |
| son aday | bütün paketler birleşince | başlamadı | tam kapı · DOKUNMADAN KAYDET · günlük iş listesinin tamamı · mali müşavir ve ekran incelemesi · kılavuz, sürüm notu · CI, Uzun Doğrulama, Windows iki kez · paket |'''
s=s[:i]+yeniA+'\n'+s[j:]
a='## C. SORULAR\n'; assert s.count(a)==1
s=s.replace(a,a+f'AÇIK OLANLAR ({T} UTC 24.12.2026): S-255-20 (küçültülüp geri düzeltilen taksitli fatura), S-255-22 (karttan geri ödemede hangi taksit açılır), S-255-23…27 (geçmiş temizliği). Öbür soruların hepsi yanıtlandı (D).\n\n')
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
satirlar='\n'.join(x for x in eskiA.split('\n')[1:] if x.strip())
k+=f'''

- {T} UTC 24.12 — KULLANICI (AYNEN: "iş listesini de güncelle sıkıştırma hazırlığı yaparken"): iş listesinin A tablosu bugünkü durumla yeniden yazıldı (Şimdi / Kalan). A TABLOSUNUN ÖNCEKİ HÂLİ, AYNEN:

{satirlar}
'''
yaz(p,k)
p='2.5.5-DEVAM/DURUM.md'; d=oku(p)
a='YAPILDI ('; assert d.count(a)==1
d=d.replace(a,'"iş listesini de güncelle sıkıştırma hazırlığı yaparken" → YAPILDI (')
yaz(p,d); print('tamam')
