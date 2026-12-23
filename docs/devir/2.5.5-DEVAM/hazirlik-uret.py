# 2.5.5 hazırlığının görev metinleri (tasarım: tz-*, çürütme: cz-*). Koşu: python3 docs/devir/2.5.5-DEVAM/hazirlik-uret.py
# Ortak kurallar hazirlik-ortak.md'de; burada yalnız pakete özgü olan yazılır (CLAUDE.md token kuralı (4)).
import io, os

KOK = os.path.dirname(os.path.abspath(__file__))
ORTAK = "/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/hazirlik-ortak.md"
H = "/root/destek-ortam/255-hazirlik"

TASARIM = """Sen DestekOfis'in 2.5.5 sürümü için TASARIM NOTU yazan mühendissin. Kod yazmıyorsun; notun, 2.5.4 yayımlanınca kodu yazacak ajana gidecek.
ÖNCE baştan sona oku ve AYNEN uygula: `{ortak}` (paketler, sınırlar, kurallar, notun biçimi).

PAKET: {ad} — {baslik}
NOTUN: `{h}/{ad}/tasarim.md`

{govde}
"""

CURUTME = """Sen bağımsız incelemecisin. Aşağıdaki tasarım notunun İDDİALARINI ve ÇÖZÜMÜNÜ koddan ÇÜRÜTMEYE çalış; onay vermek işin değil. Not, düzeltildikten sonra kodu yazacak ajana gidecek.
ÖNCE baştan sona oku ve AYNEN uygula: `{ortak}` (sınırlar, kurallar). Tasarımı yazan ajanla konuşmuyorsun; gerekçesini kabul etme, koddan bak.

PAKET: {ad} — {baslik}
TASARIM: `{h}/{ad}/tasarim.md` (bittiği hâliyle oku; SALT OKUNUR)
NOTUN: `{h}/{ad}/curutme.md` (yazabildiğin tek dosya; deneme betiği gerekiyorsa `{h}/{ad}/cz/` klasörüne)

ÖZELLİKLE SINA:
{sina}

DENETLE
(a) 'Koddan okundu' denen her önemli cümle: gösterilen yer gerçekten bunu mu yapıyor? Başka bir yol aynı sonucu veriyor mu?
(b) Aynı alanı / işlevi / ekran öğesini kullanıp tasarımda OLMAYAN komşu yol (kendi aramanla; aramanı yaz).
(c) Çözümün bozacağı bir kullanım, kullanıcı kararı, kalıcı test ya da eski sürüm verisi.
(d) Kabul hücreleri: beklenen sayı karar metninden mi geliyor, elle yeniden hesapla; hangi yanlış kod bu hücreyi geçerdi? Eksik hücre var mı?
(e) Çözüm gerçekten en küçük mü; daha dar ve aynı sonucu veren bir yol var mı? Bölünme önerisi doğru mu (iki ajan aynı dosyaya yazar mı)?
(f) SORULAR: gerçekten kullanıcı kararı mı gerekiyor, yoksa verilmiş bir karar zaten yanıtlıyor mu (kararı adıyla göster)? Sorulması gerekip sorulmamış para / kapama / defter kuralı var mı?
Koddan gösteremediğin itiraza GÖSTERİLEMEDİ de.

NOT (en çok ~140 satır, sade Türkçe, her maddede dosya:satır): 1. Düzeltilmesi gerekenler (önem sırasıyla: veri kaybı / yanlış sayı, bozulan kullanım, metin) · 2. Atlanan komşular · 3. Kabul hücreleri ·
4. Sorular · 5. Çürütülemeyen ana iddialar · 6. GÖSTERİLEMEDİ / OKUNMADI. Kapsam dışı fikir yalnız sonda 'ÖNERİ (kapsam dışı)' başlığında birer satır.
Son yanıtın KISA olsun (en çok 25 satır): en önemli itirazlar (etkisiyle), eksik hücreler, soruların durumu, 'bu tasarımla kod başlayabilir mi' hükmün ve nedeni.
"""

PAKET = {
    "go": {
        "baslik": "Gider Ödemesi (Karşılığını da Yaz) + Alacak Yaz'ın nedeni (S-MMI-2 = A) + Değersiz Alacak'lı caride uyarı (S-MMI-7 = A)",
        "govde": """KAYNAKLAR
- Tasarım zaten var: `docs/devir/2.5.2-DEVAM/pg-tasarim.md` (2.5.2'nin koduna göre yazıldı; dosya:satırları ESKİ). Kullanıcı yanıtları: `docs/2.5.2-IS-LISTESI.md` satır 397 (S-PG-1 … S-PG-8 = A, S-PG-9 = B) ve
  aynı belgede BM-PG-1 … BM-PG-3 kayıtları (adlarıyla ara). S-MMI-2 ve S-MMI-7'nin tam metni: `docs/devir/2.5.3-DEVAM/mmi-rapor.md` 'SORU METİNLERİ' (satır 269–279 ve 310–316).
- Kâhinlerde Gider Ödemesi kuralı ZATEN yazılı (cari kâhini `test/bagimsiz/cari/`, muhasebe kâhini `test/bagimsiz/muhasebe/`; kabul edilmiş 17 kayıt 'GÖ: Y35-7 etiketi (G8)' bu işle kapanacak). Kâhini
  değiştirme; hangi senaryoların bu işi beklediğini ve komutunu yaz.

SENİN İŞİN: TAZELEME. Eski tasarımın her maddesini bugünkü kodda yeniden bul (işlev adı + satır), değişeni işaretle, eksiği tamamla:
1. Çiftin (ödeme + karşılık) tek işlemde yazılması, düzeltilmesi, silinmesi, Silinenler'den dönmesi; borç sırasına etkisi: BM-PG-1'in seçilen yolu bugünkü `obligation-input` / `account-lines` / `obligation-queue` düzeninde
   nerede ve kaç satır (2.5.4'te bu dosyalar çok değişti).
2. İstek / yanıt SÖZLEŞMESİ: sunucu ve ekran iki ayrı ajana verilebilsin diye alan adları, türleri, hata kodları ve cümleleri kesin yazılır (POST / PUT / DELETE hareket, toplu 'Karşılığını Yaz', varsayılanın hatırlanması).
3. Alacak Yaz formuna 'Neden' seçimi (yalnız müşteride: 'İndirim / İskonto' → 611, 'Diğer' → 770.90) ve yardım cümlesi; Değersiz Alacak'lı caride önce uyarı + onay. Aynı formda oldukları için bu pakette.
4. Yıl Sonu Devri ve Devri Yenile: karşılığı yazılmış çift devirde ne olur; S-PG-9 = B'nin bilgi satırı nerede.
5. Ödeme Hatırlatma, Vade Takip, zil, Nakit Akışı, Gider Raporu, ekstre / PDF / Excel, mobil: bugünkü yerleri.
KABUL HÜCRELERİ: en az 14 (pg-tasarim §7.2 listesi bugünkü ekranlara göre + S-MMI-2 için 2, S-MMI-7 için 2).""",
        "sina": """1. Çiftin borç sırasından çıkarılması: kısmen faturayla kapanmış ödeme, sonradan düzeltilen tutar (S-PG-8), kilitli dönem, devirden önce / sonra; karşılık satırını doğrudan düzelten, silen ya da geri yükleyen bir yol kalıyor mu?
2. İstek / yanıt sözleşmesi iki ajana yeterli mi: eksik alan, belirsiz hata, ekranın bilemeyeceği durum.
3. 611 hesabı: KDV, Gelir Tablosu satırı, Mutabakat Testi ve kilitli dönem; 'yalnız müşteride' koşulu carinin türü sonradan değişirse.
4. Eski tasarımdan taşınıp bugünkü kodda artık doğru olmayan cümleler.""",
    },
    "fatura": {
        "baslik": "Fatura ve KDV kuralları: iptalde ters kayıt (S-MMI-1 = A), hesap adları (S-MMI-3 = A), finansman gideri türü (S-MMI-4 = A), Değersiz Alacak'ta KDV payı (S-MMI-5 = A), alış faturasında KDV indirim dönemi",
        "govde": """KAYNAKLAR
- Kararların tam metni ve sayıları: `docs/devir/2.5.3-DEVAM/mmi-rapor.md` 'SORU METİNLERİ' (satır 250–320). KDV indirim dönemi: `docs/erp/BILANCO.md` §5.4 (AYNEN: "alış faturası KDV indirim dönemi alanının defter satırına
  taşınması") ve 2.5.0 / 2.5.1 iş listelerinde 'indirim dönemi' geçen satırlar (alan bugün var mı, nerede duruyor, hangi rapor okuyor — koddan bul).
- Ana defter: `server/lib/general-ledger.mjs`, `server/routes/ledger.mjs`, KDV Özeti `server/routes/tax.mjs` ve `server/lib/vat-carry.mjs`, iptal `server/routes/invoices.mjs`, şüpheli / değersiz `server/routes/doubtful.mjs`,
  `server/lib/doubtful-gl.mjs`.

SENİN İŞİN — en ağır madde S-MMI-1; şu noktaları koddan ve örnek sayıyla çöz:
1. İptal bugün defter maddesini nasıl kaldırıyor; asıl madde kendi tarihinde kalıp iptal gününde ters kayıt yazılınca HANGİ okumalar değişir: Yevmiye, Mizan, KDV Özeti ve KDV Mahsup Fişi, Gelir Tablosu, Bilanço, Mutabakat Testi
   ('cari toplamı = 120 / 320' denetimi iki tarih arasında ne der?), cari kartı ve ekstre (iptal edilen fatura iki tarih arasında ekstrede görünür mü — karar metni yalnız DEFTERİ söylüyor), Açık Faturalar, gecikmiş borç, stok ve
   maliyet, faturaya bağlı tahsilat / çek / mahsup.
2. Eski iptaller değişmez: yeni kuralla iptal edilen fatura eskisinden nasıl ayrılır (saklanan bilgi)? Dönem Kilidi ve dondurulmuş defter; iptal tarihi kilitli dönemdeyse; aynı ay içinde iptal; taslak; e-belge durumları; Listeden Sil.
3. YIL SINIRI: 28 Aralık faturası 3 Ocak'ta iptal edilirse (e-Arşiv 8 gün) — hiç devredilmemiş dosyada, devirden ÖNCE Ocak'ta iptal edilip sonra devredilende, devirden SONRA (fatura arşivdeyken) ve Devri Yenile'de ne olur? Örnek sayıyla
   (5.000 + 1.000 KDV) yaz; iki okuma çıkıyorsa SORULAR'a.
4. S-MMI-5: KDV payı 'faturadan orantılı' — değersiz yazılan tutarın hangi faturalardan geldiği nereden okunur (borç sırası), devredilmiş faturada KDV oranı nereden bilinir, kuruş yuvarlaması, geri alma.
5. S-MMI-3 / S-MMI-4: hesap adı ve gider türü listelerinin geçtiği BÜTÜN yerler (ekran, PDF, Excel, kılavuz, test beklentileri, kâhin).
6. KDV indirim dönemi: fatura ayı ile indirim ayı farklıysa 191 satırı hangi ayda; sınır (en geç ertesi takvim yılının sonu) — mevzuat görüşünü mali müşavir ayrıca yazıyor, sen DOĞRULANMADI yaz.
KABUL HÜCRELERİ: en az 16 (S-MMI-1 için 8: aynı ay, sonraki ay mahsuptan sonra, yıl sınırı × 3, kilitli ay, eski iptal, alış faturası).""",
        "sina": """1. S-MMI-1: iki tarih arasındaki her rapor ve denetim (özellikle Mutabakat Testi, cari ekstresi ↔ 120, stok / maliyet, KDV mahsubu yapılmış ay); tasarımın görmediği bir okuma var mı?
2. Eski iptallerin ve kilitli / dondurulmuş dönemin değişmediği; Dönem Kilidi'nin iptal tarihine göre reddi.
3. Yıl sınırı örnekleri: devirden önce / sonra / Devri Yenile — sayıları elle yeniden hesapla.
4. S-MMI-5'te payın hangi faturadan geldiği; kuruş yuvarlaması; geri alma.""",
    },
    "tablo": {
        "baslik": "Gelir Tablosu ve Bilanço ekranları, Büyük Defter ekranı, yevmiyede hesap süzgeci; hazır Ç6-ÖN düzeltmesinin yeni koda taşınması",
        "govde": """KAYNAKLAR
- `docs/erp/BILANCO.md` (tamamı): tarihçe, hazır iş (dal `origin/claude/ajan-252-c6on`, uç 575ebee66; raporu `git -C /home/user/ofis---y-netimi show 575ebee66:docs/devir/2.5.2-DEVAM/c6on-rapor.md`), verilmiş kararlar §4, sıradaki işler §5.
- `docs/erp/C6-HESAP-TASARIM.md`; bugünkü kod: `server/lib/financial-statements.mjs`, `financial-statements-worker.mjs`, `server/routes/financial-statements.mjs`, `server/routes/ledger.mjs`, `server/lib/general-ledger.mjs`, `server/routes/report-center.mjs`,
  `server/lib/report-pdf.mjs`, `server/lib/xlsx-write.mjs`, istemcide `client/assets/hof-report-center.js`, `hof-reports.js`, `hof-export.js`. Ç6-EKRAN'a bağlanmış eski görünüm maddeleri 2.5.0 / 2.5.1 iş listelerinin B bölümünde ('Ç6-EKRAN' diye ara).

SENİN İŞİN
1. HAZIR İŞİN TAŞINMASI: `git merge-tree` ile kuru birleşim (dal ↔ son aday 2ea74165c); çakışan dosyalar, her birinin çözümü, yeniden koşulacak testler. Bugünkü kodda hâlâ gerekli mi (BULGU-1 yalnız 2.5.1 verisinde)?
2. EKRANLAR: Gelir Tablosu ve Bilanço nerede açılır (Rapor Merkezi / Finans Raporları), satırlar (Tek Düzen biçimi), 'Önceki Dönem / Cari Dönem' sütunları, alt hesap açılımı, 'Kesin Değil' kutusu ve nedenleri (BM-C6ON-1 (2), (7); S-C6ON-1 = A), boş dönem,
   yanıt vermeyen büyük dosya, devredilmiş dosya (yeni yıl ile arşiv yılının karşılaştırılması), iki şirket, yetkisiz kullanıcı. Ekran = PDF = Excel aynı veriden nasıl çıkar.
3. BÜYÜK DEFTER ekranı: hesap seçimi, dönem, devreden bakiye, satır → kaynağa git, PDF / Excel, sayfalama; YEVMİYE'de hesap süzgeci. Bugün hangi uç var, ne eksik.
4. HIZ: Gelir Tablosu ve Bilanço 100 bin satırda bugün ne kadar sürüyor (S224 notu; ölçme, belgedeki son sayıyı yaz), hangi yol göç istemeden kısaltır (HIZ İLKESİ: saniye düzeyi).
5. BÖLÜNME: iki ya da üç ajan aynı anda çalışabilsin (ör. mali tablolar ↔ Büyük Defter / yevmiye): hangi ortak dosyaya kim yazar, ortak parça (ör. Rapor Merkezi kaydı) önceden kim tarafından açılır.
6. Hangi rol görür: Muhasebe rolü bugün Finans Raporları'nı görüyor; öneri yaz (ekran yetkisi kararı SORULAR'a yalnız iki okuma varsa).
7. BAĞIMLILIK: Gider Ödemesi ve fatura kuralları (S-MMI-1 … 5) bu tabloların HANGİ satırlarını değiştirir; ekran kodu onları beklemeden yazılabilir mi, hangi kabul hücresi onlar birleşince koşulur?
KABUL HÜCRELERİ: en az 16 (küçük bir şirketin bir yılı: satış, alış, iade, gider, maaş, kredi faizi, amortismansız demirbaş, KDV mahsubu, şüpheli / değersiz, kapanış; Bilanço aktif = pasif; Büyük Defter satır toplamı = Mizan; önceki dönem sütunu).""",
        "sina": """1. Kuru birleşimin sonucu (kendin yinele) ve hazır düzeltmenin bugün gerçekten gerekli olup olmadığı.
2. Ekran = PDF = Excel iddiası; 'Kesin Değil' nedenlerinin tam listesi; kilitli / dondurulmuş dönem; devredilmiş şirkette önceki dönem sütunu nereden geliyor.
3. Büyük Defter: açılış (devreden) satırı, aynı gün sırası, alt hesap toplamı = Mizan, sayfalama ile toplam; yetki (Muhasebe, ikinci şirket).
4. Bölünme: iki ajan aynı anda yazarken gerçekten ortak dosya kalmıyor mu?""",
    },
    "para": {
        "baslik": "Para çekirdeği: yıl sonu devri tahsilatları günü, tutarı ve taksitiyle taşısın (kök çözüm); kart başlığındaki Kalan; yeni taksit kartı sınırı; ikinci yıl devri",
        "govde": """ANA KURAL (kullanıcı kararı S-KD3-3 = a): "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR".
KAYNAKLAR
- Bugünkü sınıflar: `docs/devir/2.5.4-IS-LISTESI.md` B.2 satır 55, 63, 66, 68, 70, 75, 76, 82, 90, 92, 93, 94, 96, 105, 108, 110, 112, 114, 116, 118, 120; D kayıtları BM-254-IK-KOK, -IK-KOK-2, -IK-KOK-3, -DK-IK3, -UC-SIRA, -PARCA-SIRASI,
  -NET-KALAN, -KILITLI-OCAK, -IKI-KOSE; S-P345F-1 = A ve 'Devir açılışının tahsilat türünü tutması' (2.5.3 iş listesi D); yeni kart sınırı S-C5C-4 = A (`docs/2.5.2-IS-LISTESI.md` ve `docs/devir/C5C-ILKE-TASLAK.md`). En yeni bulgu ve denenen küçük çözüm: D BM-254-DK-UC-2 (eşit vadede sıranın, kalemin açıklamasında yazılı KENDİ belge gününe bağlanması; 2.5.4'e girip girmeyeceği henüz belli değil) — kök çözümün bunu da kapsamalı ya da gereksiz kılmalı.
- Kod: `server/lib/obligation-queue.mjs`, `obligation-input.mjs`, `account-lines.mjs`, `held-replay.mjs`, `server/lib/devir/{plan,plan-reader,apply,open-items,doubtful-piece,renew,undo}.mjs`, `server/routes/plans.mjs`, `server/lib/receivable-aging.mjs`.
- Hazır karşılaştırma düzeneği (devredilmemiş ikiz ↔ devredilmiş; rastgele müşteri): `/root/destek-ortam/254-hazirlik/d1t2/kos.mjs` ve `/root/destek-ortam/254-hazirlik/dalga2/ikikart/tara.sh` (oku; koşu gerekirse ortak kuyruktan, küçük sayıyla).

SENİN İŞİN: 2.5.3 ve 2.5.4'te bu çekirdekte art arda düzeltme turları yapıldı; her yama yeni bir köşe açtı. Bu kez yama değil KÖK çözüm aranıyor.
1. SINIF TABLOSU: yukarıdaki her sınıf için — kullanıcının gördüğü yanlış sayı, en erken ne zaman yaşanabilir (Ocak 2027 mi, 2028 mi), yeni yılın dosyasında EKSİK olan bilgi (tahsilatın günü, tutarı, taksiti; şüpheli payın kartı; faturasız borcun ilk günü;
   POS'un bağı …).
2. EN AZ İKİ KÖK ÇÖZÜM ve karşılaştırması: (A) devir satırlarına eksik kimliklerin eklenmesi (tahsilatlar ayrı satır: gün, tutar, taksit; şüpheli payın satırına kart); (B) devrin, açık kalemi olan cari için kapanmamış geçmişin olay listesini (borç, tahsilat, iade,
   şüpheli, mahsup; günü ve sırasıyla) yeni dosyada salt okunur saklaması ve borç sırasının devredilmemiş dosyadakiyle AYNI işlevle bu listeden hesaplanması; varsa (C). Her biri için: kapattığı sınıflar, değişen dosya / satır sayısı, veri boyu ve hız (100 bin
   satır), 2.5.3 / 2.5.4 ile devredilmiş dosyada davranış, Devri Yenile, Devri Geri Al, ikinci devir, Dönem Kilidi, ana defter (açılış fişi değişmez), gerileme riski, ajan saati. ÖNERİN ve nedeni.
3. ADIMLAR: önerdiğin yol, her biri tek başına test edilebilen ve sınıf kapatan adımlara bölünür; her adımın sonunda ölçü ('kaç sınıf / kaç rastgele müşteri düzeldi, bozulan 0'). Hangi sınıf BİLİNEN SINIR kalsın (yarar / bedel)?
4. KART KALAN (S-254-KART-KALAN = B: 2.5.5'te düzeltilir): kart başlığındaki Kalan cariye yazılan Alacak Yaz'ı düşsün; formül üç ekranda (kart penceresi, cari kartı, Taksitler listesi) nerede, tahsilat sınırları ve kâhin nasıl etkilenir.
5. YENİ KART SINIRI (S-C5C-4 = A): kuralı belgeden AYNEN çıkar, bugünkü kodda yerini bul.
6. ŞÜPHELİ MÜŞTERİDE KİLİDİN BÖLDÜĞÜ ÖDEME (B.2 satır 94): para kuralı sorusu — seçenekleri sayılı örnekle ve önerinle SORULAR'a yaz.
7. ÖNCE KIRMIZI ÇİZGİ: hangi kalıcı testler, kâhin adımları ve Mutabakat denetimleri bu değişikliği tutuyor; hangileri beklenti değiştirir (değiştirmemesi beklenir — değişen her beklenti kullanıcı kararı ister).
KABUL HÜCRELERİ: en az 20; her sınıftan en az bir hücre, beklenen sayı devredilmemiş kuraldan ELLE.""",
        "sina": """1. Önerilen kök çözüm gerçekten her sınıfı kapatıyor mu: en az beş sınıfı seçip elle yürüt (devirli dosyada hangi satır okunur, sıra ne çıkar); kapatmadığını göster.
2. Bozacağı bugünkü doğru davranış: 2.5.3 ve 2.5.4 ile devredilmiş dosya, Devri Yenile'nin kullanıcı bağlarını koruması, ikinci devir, Geri Al, Dönem Kilidi, Mahsup Et, iade kuralları (S-P345F-1 = A, S238 = A), ana defter açılışı.
3. Hız ve veri boyu: 100 bin satır, 5.000 cari; borç sırası her cari okunuşunda çalışır.
4. Daha küçük bir çözüm aynı sınıfların çoğunu kapatır mı? 'Hiçbir şey yapmayıp BİLİNEN SINIR bırakmak' hangi sınıflar için daha doğru (kullanıcı kısır döngüden yakınıyor)?""",
    },
    "kucuk": {
        "baslik": "2.5.4'ten kalan küçük maddelerin ayıklanması ve paketlere dağıtılması",
        "govde": """KAYNAK: `docs/devir/2.5.4-IS-LISTESI.md` B.2 satır 52, 54, 57, 59, 60, 61, 62, 64, 67, 71, 72, 73, 77, 79, 86, 91, 95, 96, 97, 101, 103, 104, 106, 112, 118 ve 2.5.4 planının C / H bölümleri. (Para çekirdeğinin sınıfları `para` paketinde; güvenlik maddesi 84 ve 88
ayrı işte — onlara dokunma, yazma.)

SENİN İŞİN (not biçimi bu pakette farklı; hazirlik-ortak §5 yerine bu geçer):
1. Her maddeyi bugünkü kodda BUL (dosya:satır) ve durumunu yaz: HÂLÂ VAR / DÜZELMİŞ / GÖSTERİLEMEDİ.
2. Her madde için: kullanıcı ne görüyor (bir cümle), etkisi (yanlış bilgi / yalnız görünüm / yalnız iç iş), en küçük değişiklik (dosya, işlev, kaç satır), hangi testlerin beklentisi değişir, süre.
3. ÖNERİ: 2.5.5'e al / alma. ÖLÇÜT (20.11 kuralı): programı ya da kullanıcıyı etkilemeyen alınmaz; yeni özellik ve yeni uyarı önerilmez.
4. Alınacakları ORTAK DOSYASI OLMAYAN en çok üç küçük pakete topla (ör. ekran küçükleri, WhatsApp küçükleri, Operatör Merkezi küçükleri — sonuncusu ayrı depo `/home/user/destekofis`, SALT OKUNUR) ve `go`, `fatura`, `tablo`, `para` paketleriyle çakışan dosyayı işaretle; çakışan madde o
   pakete verilir.
5. Her alınan madde için bir kabul cümlesi (adım → ekranda görülecek yazı / sayı).
NOT en çok ~160 satır, tablo olarak.""",
    },
}


def main():
    for ad, p in PAKET.items():
        metin = TASARIM.format(ortak=ORTAK, ad=ad, h=H, baslik=p["baslik"], govde=p["govde"])
        io.open(f"{KOK}/tz-{ad}-istem.txt", "w", encoding="utf-8").write(metin)
        if "sina" in p:
            metin = CURUTME.format(ortak=ORTAK, ad=ad, h=H, baslik=p["baslik"], sina=p["sina"])
            io.open(f"{KOK}/cz-{ad}-istem.txt", "w", encoding="utf-8").write(metin)


if __name__ == "__main__":
    main()
