p='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/kahin-2-girdi.md'
t=open(p,encoding='utf-8').read()
a='> TASLAK (ana oturum, 24.12.2026 15:35 UTC). `para-2` ve `para-3` birleşip soruları yanıtlanınca §C eklenir, sonra iki kâhin ajanına verilir. Bu dosyaya program dosya / alan adı, kod davranışı ve sınama sayısı YAZILMAZ (ders 5).'
assert t.count(a)==1
t=t.replace(a,"> Ana oturum, 24.12.2026 16:02 UTC. §C kararların kendisinden yazıldı (kod beklenmedi); iki kâhin ajanı bu hâliyle başlayabilir. Bu dosyaya program dosya / alan adı, kod davranışı ve sınama sayısı YAZILMAZ (ders 5).")
s='SUS: Dönem Kilidi + müşterinin normal borcu da varken'
assert t.count(s)==1
t=t.replace(s,"SUS (S-255-32, kullanıcıya soruluyor): Şüpheliden Çıkar ya da Değersiz Yaz'dan SONRA girilip onlardan önceki bir günün tarihini taşıyan, faturanın açığını aşan bağlı tahsilat.\n"+s)
i=t.index('## C. `para-2` ve `para-3`ten gelenler')
t=t[:i]+"""## C. TAKSİT KARTI VE İKİNCİ YIL

### C1. CARİ — taksit kartının Kalan'ı (önceki bakımın §1.1'i DEĞİŞMEZ; yeni eşler)
Kural aynı: S-254-KART-KALAN = B, S-255-9 = A; Kalan = taksit taksit kalanların toplamı (en az 0). "Alacak Yaz ile kapanan" ile "alışla kapanan" ayrı ayrı okunur, ikisi de tahsilat ve iade DEĞİLDİR (baş mimar kararı: göstergeler karışmaz).
Kurgular (her biri ayrı cari; kart = borcu kendisi getiren "yeni borç" kartı, 900 = 3 × 300, vadeler ileride): (a) Alacak Yaz 100 + bağsız tahsilat 200 + aynı kişiden 50 alış. (b) 500 bağsız tahsilat + Alacak Yaz 700 (borcu aşar). (c) Alacak Yaz 100 + karttan 850 tahsilat (S118 = B: karttan tahsilatın sınırı kartın kendi tahsilatına göredir, kabul edilir).
(d) fatura 900, onun borcuna açılmış tek kart 900; bağsız 500; Alacak Yaz 100.

### C2. CARİ — carinin mevcut borcuna açılan yeni kartın sınırı
KARARLAR (kullanıcı, AYNEN): S-C5C-4 = A, yeni kartın sınırı tek borç sırasından. SK-57 = A: "yeni kartın sınırı 600 — öbür kartın açık taksitleri ikinci kez taksitlendirilmez". SK-58 = A: yeni kart, karta girmemiş açık borcu tek borç sırasıyla taşır; göstergeler buna göre. SK-59 = A: taksitli faturanın taksitleri de "karta girmiş" sayılır.
BAŞ MİMAR KARARI (SK-57'nin gerekçesiyle; çelişki görürsen DEĞERLENDİR): borcu kendisi getiren "yeni borç" kartının taksitleri de karta girmiş borçtur, ikinci kez taksitlendirilmez.
KÂHİNE DÜŞEN: sınır = carinin bakiyesi − bütün kartların gösterilen Kalan'ı (en az 0). Sınırı aşan kart ALINMAZ. Modelde bu kural zaten varsa yalnız eşleri ekle; yoksa önce belgendeki yerini yaz.
Kurgular: (a) fatura 900; mevcut borca kart 600; bağsız 600; fatura 600 → yeni kart 900, 600,01 ve 600 denenir. (b) (a)'nın sonuna Alacak Yaz 100. (c) fatura 600 + fatura 300 + tek taksitli fatura 300, hepsi aynı gün → yeni kart 1.200, 900,01, 900. (d) "yeni borç" kartı 900 → mevcut borca kart 900; sonra Borç Yaz 200 → 200,01 ve 200.
(e) (a)'nın ikinci kartı Borçta Kalsın ile kapatılır → yeni kart denenir. (f) (a)'nın ikinci kartı silinir, arada bağsız 400 alınır, kart geri yüklenir; ayrıca arada para yokken. (g) taksitlendirilmiş kart 900, karttan 200 alınmış, Borçta Kalsın ile kapatılmış → 700'lük yeni kart; sonra kapalı kart yeniden açılıp 5 taksite bölünür.

### C3. CARİ — iki kartlı müşteride faturasız iade
KARARLAR DEĞİŞMEZ: S140 = A, S151 = B. Yeni eş: C2 (a) + stoktan faturasız iade 100. Oku: iki kartın tutarı, Kalan'ı, bakiye. Kart, gereken kadar (iadenin tutarı kadar) küçülür; fazla kesinti kâhinde yoktur.

### C4. CARİ — devir eşleri (dilinde devir YOK, eklenmez; önceki bakımın §0.1'i)
"devir eşi: 31.12.2026" cümlesi: C1 (a), C2 (a) ve şu iki yeni kurgu. (a) 11.11 fatura 250 (vade 10.02); 20.11 fatura 250 (vade 20.12); 03.12 mevcut borca kart 300 = 3 × 100 (ilk 20.12); 13.12 ilk faturaya bağlı tahsilat 100; 19.12 karttan 50; 11.01.2027 ilk faturadan iade 200. (b) 10.11 "yeni borç" kartı 3 × 200 (ilk 10.01); 12.12 birinci taksite sayılan 200'lük çek (vade 15.01); 12.01 çek karşılıksız; eşi: çek 15.01'de tahsil edilir.

### C5. MUHASEBE — ikinci yıl devrinde geçen yılın kârı (S-255-21 = A)
KARAR (kullanıcı 24.12.2026, AYNEN: "bu sürümde yapılan işlerin konusuysa önerini uygula."; öneri A): ikinci devirde geçen yılın kârını "Geçmiş Yıllar Kârları"na program aktarır. Kullanıcıya gösterilen örnek AYNEN: 2026 kârı 100.000, 2027 kârı 80.000 → 2028'de 2026 için 100.000, 2027 için 80.000 ayrı ayrı görünür. Dayanak: kullanıcı 27.11.2026, "sonraki devirde önce 570 / 580'e aktarılır". Kâr dağıtımı mali müşavirin işidir.
KÂHİNE DÜŞEN: yıl sonu kapanışı ve açılışı dilinde varsa: her geçmiş yılın kârı 570'te, zararı 580'de KENDİ yılıyla durur, netleştirilmez; son yılın sonucu 590 / 591'dedir; sonucu 0 olan yıl için kayıt yoktur. Eşler: iki kârlı yıl; 2026 zarar 30.000 + 2027 kâr 80.000; üçüncü yıl (2028 kârı 50.000). Yoksa yalnız belgeye yazılır (DENENMEYEN).
"""
open(p,'w',encoding='utf-8').write(t)
print('yazıldı')
