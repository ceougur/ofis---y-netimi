#!/usr/bin/env python3
# 2.5.2 CARİ KÂHİNİ BAKIMI 40 — karar girdisi + görev metni (ana oturum, 11.12.2026).
# Dayanak: S-KAHIN-1 = A + kullanıcının paralel bakım isteği (D BM-SORU-41; kullanıcı 11.12.2026 ~14:12 UTC AYNEN: "silinmesinde mahsur yoksa sil.
# soru için önerini uygula, sen testlere devam ederken bakımda yapılsın yapılacaksa bakım"). BAŞ MİMAR KARARI (kullanıcıya turun son iletisinde gösterilir,
# değiştirebilir): DAR KAPSAM — yalnız cari kâhini; son adayın son dört para düzeltmesinin yolları (kilitli taksitli faturanın KENDİ kartı, Dönem Kilidi
# kaldır / geri al / yeniden koy, iade iptali, kilitli hâlde kartın kendi hesabı). Muhasebe kâhini bu bakımda DEĞİŞMEZ (defter fişleri bu düzeltmelerle değişmedi).
# Kodu GÖRMEYEN ajan (ders 5, 40). Karar metinleri iş listesi C'den AYNEN çekilir; yalnız baş parantez (kayıt / kaynak), kod turu adları ve süreç / bedel
# cümleleri atılır (her kesim tekil olarak denetlenir). Baş mimar kararları kod adı geçmeden yeniden yazılır (ders 40: 'BAŞ MİMAR KARARI' diye, kullanıcıya gösterilmiş).
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kc40-uret.py   → docs/devir/2.5.2-DEVAM/kc40-kararlar.md + kc40-istem.txt
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
TABAN_KC = 't252-ud4586e-son'   # son adayın kodu (yerel etiket; ortam/etiket-defteri.txt)
TABAN_UC = 'f7beac70c'
SON_CARI = '56b9d8e24'          # KC-39'un cari KARARLAR.md / model.py'ye son dokunan commit'i (taban ağacında)


def git_(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout.strip()


assert git_('rev-parse', TABAN_KC + '^{commit}').startswith(TABAN_UC), 'taban etiketi kaydı'
assert git_('log', '--format=%H', '-1', TABAN_KC, '--', 'test/bagimsiz/cari/KARARLAR.md').startswith(SON_CARI)
assert git_('log', '--format=%H', '-1', TABAN_KC, '--', 'test/bagimsiz/cari/model.py').startswith(SON_CARI)
_k = git_('show', TABAN_KC + ':test/bagimsiz/cari/KARARLAR.md')
assert '\n## 51. 2.5.2 — Cari kâhini bakımı 39' in _k and '\n## 52.' not in _k, 'cari KARARLAR son bölümü'
for _s in ('Ç7b', 'KS35-1', 'Y35-13', 'Y36-1', 'S238', '2B-S3'):
    assert _s in _k, 'kâhin belgesinde beklenen söz yok: ' + _s


def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    if anahtar.startswith('\n'):
        i += 1
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()


def karar(kod, yanit):
    """Soru satırı ('- KOD (' ile başlar): baş parantez atılır, soru + seçenekler + sayılar AYNEN; yanıt kaydı denetlenir."""
    s = satir('\n- ' + kod + ' (')
    j = s.find('): '); assert j > 0, kod
    bas_par = s[:j]
    assert ('YANITLANDI' in bas_par) and ('= ' + yanit + ' (' in bas_par or '= ' + yanit + ' ' in bas_par), kod + ': yanıt kaydı tutmuyor'
    return s[j + 3:].strip()


def kes(metin, parca, yerine=''):
    assert metin.count(parca) == 1, 'kesim tekil değil: ' + parca[:60]
    return metin.replace(parca, yerine)


def kes_arasi(metin, bas, son, yerine=''):
    """bas ile son (son dahil) arasını atar; ikisi de tekil olmalı."""
    assert metin.count(bas) == 1 and metin.count(son) == 1, 'kesim tekil değil: ' + bas[:40] + ' … ' + son[:40]
    i = metin.find(bas); e = metin.find(son, i); assert e > i, 'kesim sırası'
    return metin[:i] + yerine + metin[e + len(son):]


# --- S-KS35-2 = A (kullanıcı 03.12.2026 14:12 UTC) — AYNEN
KS352 = karar('S-KS35-2', 'A')
assert KS352.startswith('kilitten sonra yazılan iade, kilitli dönemdeki TAKSİTLİ faturanın KENDİ kartını küçültecekse.')

# --- S-UD4586-1 = A (kullanıcı 11.12.2026 ~06:50 UTC) — baş parantez + süreç / bedel cümleleri atılır
U1 = karar('S-UD4586-1', 'A')
U1 = kes_arasi(U1, '; iş: düzeltme ajanı (testler:', '~10 saat (8–12)')
U1 = kes_arasi(U1, '; ayrıca kırmızı tohumların ilk uyuşmazlıktan sonraki', '(~3–4 saat)')
U1 = kes(U1, ', süresi A ile yaklaşık aynı')
U1 = kes_arasi(U1, " 'Uç durum' seçeneği YOK", "(5)).)")
assert U1.endswith('denetim modeli de değişir.'), U1[-80:]

# --- S-UD4586-3 = A (kullanıcı 11.12.2026 11:16–11:23 UTC)
U3 = karar('S-UD4586-3', 'A')
U3 = kes_arasi(U3, '; süren tek dar kontrolün bulgularıyla TEK küçük turda', 'zaten koşulacak)')
U3 = kes(U3, '; bedel ~2 saat')
U3 = kes(U3, ' Yanıta kadar kod değişmez, birleştirme / paket yok.')
U3 = kes(U3, ' (son aday bu akışta UD #4586 hatasını zaten taşıyordu: B2 gecikmiş 400)')
assert U3.endswith("düzeltme 2.5.3'te (A)."), U3[-80:]

# --- S-UD4586-4 = A (kullanıcı 11.12.2026 12:21 UTC) — satırda iki baş parantez var (yanıt kaydı + fren gerekçesi); ikisi de atılır
_s4 = satir('\n- S-UD4586-4 (')
assert 'YANITLANDI 12:21 UTC' in _s4 and '→ A: ŞİMDİ düzelt' in _s4, 'S-UD4586-4 yanıt kaydı'
U4 = _s4[_s4.index('Dönem Kilidi kaldırılıp aynı güne yeniden konunca'):]
U4 = kes(U4, ' ud4586d getirdi.')
U4 = kes_arasi(U4, '; süren dar kontrolün bulgularıyla TEK küçük turda', 'GitHub sonuçları ~3 saat kayar')
U4 = kes(U4, " — BM-SORU-38 (4)'ün yedek yolu")
U4 = kes(U4, "; bedel A'ya yakın (kayıt yine gerekir)")
U4 = kes(U4, ' Yanıta kadar kod değişmez, birleştirme / paket yok.')
assert U4.endswith("2.5.3'te A."), U4[-60:]

# --- S-DKUD4586E-1 = B (kullanıcı 11.12.2026 ~14:01 UTC)
_e1 = satir('\n- S-DKUD4586E-1 — ')
assert 'YANITLANDI (11.12.2026 ~14:01 UTC = B' in _e1, 'S-DKUD4586E-1 yanıt kaydı'
E1 = _e1[_e1.index('aynı taksitli faturaya Dönem Kilidi'):]
E1 = kes(E1, ' ud4586e getirmedi (kilitli hâlin dağıtım kuralı).')
E1 = kes_arasi(E1, '; bedel ~4 saat (ajan + dar kontrol + yeniden koşu)', 'devirli dosyada K8 (B-1) de aynı turda')
E1 = kes(E1, ' Yanıta kadar kod değişmez, birleştirme / paket / aday kapısı yok (D BM-DKUD4586E-YU).')
E1 = kes(E1, '; düzeltme bugün beş turdur değişen para çekirdeğine yeni bir kayıt düzeni ekler')
assert E1.endswith('bir vade aralığında.'), E1[-60:]

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 40 — KARAR GİRDİSİ (2.5.2; son adayın son dört para düzeltmesinin yolları; ana oturum yazdı, 11.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 39 = §51).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi, programın iç tur adları ve süre / bedel cümleleri atıldı);
içlerindeki "program …", "son aday …", "ÖLÇÜLDÜ …", "2.5.1'de / 2.5.1 …", "açılış onarımı …", "kayıt …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, seçilen
şıkkın kendi cümlesi ve "KÂHİNE DÜŞEN" satırıdır. "BAŞ MİMAR KARARI" satırları kullanıcıya gösterilmiş, itiraz edilmemiş baş mimar kararlarıdır (ders 40 — kaynak olarak geçerli, adıyla yazılır).
Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" satırları yalnız KURULUMDUR (veri, sıra,
tarih): beklenen değerleri SEN kendi modelinle, kurallardan hesaplarsın. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde HİÇ
olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 11.12.2026 ~14:12 UTC, AYNEN: "silinmesinde mahsur yoksa sil. soru için önerini uygula, sen testlere devam ederken bakımda yapılsın yapılacaksa bakım" — bu bakımın kendisi
  (son dört düzeltmenin yolları bağımsız modelde sayı verilmeyen sınıftaydı; kullanıcı bakımın testlerle paralel yapılmasını istedi).
- 11.12.2026 ~14:01 UTC, AYNEN: "önerini uygula ayrıca son adaya kahin testi yapılacakmı? son değişikliklerden sonra kahin bakımı yapılmalı?" — S-DKUD4586E-1 = B.
- 11.12.2026 12:21 UTC, AYNEN: "düşük bulguyu, fren sorusunu hemen bir ajana düzelltirelim. ajan kapsamını özeleştirine göre yap. dar kontrol sonucu gelen bulgu varsa ekleyelim düzeltmeye" — S-UD4586-4 = A
  (ve kilitli hâlde kartın kendi hesabı — aşağıda 1.5).
- 11.12.2026 11:16–11:23 UTC, AYNEN iki ileti: "hemen şimdi bir ajana düzelttir, tam teste girsin düzeltilmiş hali" ve "tam teste yetişir bence bu düzeltme" — S-UD4586-3 = A.
- 11.12.2026 ~06:50 UTC, AYNEN: "önerin uygun ama cl koşularını biraz daha bekleyelim başka hatalarda çıkarsa onları da yapalım gibi düşünüyorum. madem yeni tur açılıp 10 saat kaybediyoruz. sence?" — S-UD4586-1 = A.
- 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA" — S-KS35-2 = A; aynı iletide gösterilen KS35-1 = A'ya (aşağıda 1.3) itiraz edilmedi.
- 05.11.2026, AYNEN: "önerilerini uygula" — karar (4) 2B-S3 = A (aşağıda 1.1; senin belgende "karar (4)" diye geçen kural).

## 1. CARİ KÂHİNİ — BAKIM 40

SENARYO AİLESİ (yalnız KURULUM — beklenenleri sen hesaplarsın; aşağıdaki maddeler bu adlarla anar): taksitli satış faturası F 01.12.2026 900 (3 adet × 300; "Bu Satışı Taksitlendir"),
kendi kartı 3 × 300 (vade 01.02 / 01.03 / 01.04.2027); Dönem Kilidi 31.12.2026 (madde kilitsiz demiyorsa); 10.01.2027 F'ye bağlı (borçtan düşülen) iade; "eski borç" = aynı caride 01.11.2026
açık hesap satış faturası D.
- K1: 10.12.2026 kart tahsilatı 300; eski borç YOK; iade 1 adet (300) — S-KS35-2'nin örneği.
- K2: 10.12.2026 kart tahsilatı 300; eski borç 1.000; iade 1 adet (300).
- K3: kart tahsilatı YOK; eski borç 1.000; iade 1 adet (300).
- K4: kart tahsilatı YOK; eski borç YOK; iade 1 adet (300).
- B2: 10.12.2026 kart tahsilatı 300; eski borç 1.000; iade 3 adet (900) — S-UD4586-1 / S-UD4586-3'ün B2'si.
- B3: 10.12.2026 kart tahsilatı 300; eski borç 200; iade 3 adet (900) — iadenin faturayı aşan kısmı eski borçtan büyük.
Kararların örnek sayıları bu kurgulardan birine aittir; hangisine ait olduğunu sayılarla kendin bul, ELLE doğrula — hiçbirine uymuyorsa farkı raporda yaz (sayı uydurma).

### 1.1 Ç7b SINIRI AÇILIR — taksitli faturanın KENDİ kartı, kilit YOKKEN (ya da kilit faturayı kapsamıyorken) iade ve iade iptali (BAŞ MİMAR KARARI + karar (4) 2B-S3 = A + S238 = A)
BAŞ MİMAR KARARI (11.12.2026; bu bakım — senin §48 Y36-1 "kod sırasında netleşen" satırındaki "BAŞ MİMAR KARARI GEREKİYOR (Ç7b sınırının açılması ayrı bakım işi)" isteğinin yanıtı): Ç7b sınırı AÇILIR.
Taksitli satış faturasının ("Bu Satışı Taksitlendir") KENDİ kartı, faturaya bağlı (borçtan düşülen) iadede ve iadenin iptalinde Carinin Mevcut Borcu kartıyla AYNI kuralla küçülür / geri büyür;
yeni kural değildir, kaynakları:
- Karar (4) 2B-S3 = A (kullanıcı 05.11.2026), AYNEN: "kart küçülmesi (iade borçtan düşülünce, kartın faturası iptal / silinince) vadesi en önce gelen açık taksitten başlar; küçülme kartın açık
  kalanını aşarsa fazlası carinin avansı; parası geri verilen iadede kart değişmez."
- Kural kitabı EK-2B madde 32 (a) (kaynak listende; sorunun kendi metni EK-2B §4 2B-S3): "borçtan düşülen iade … o borcu taksitlendiren kartı (faturanın kendi kartı ya da Carinin Mevcut Borcu
  kartı) aynı tutarda küçültür; küçülme kartın açık kalanını aşarsa fazlası carinin bağsız alacağı (avans) olur."
- S238 = A (senin §37'de AYNEN): iade iptalinde geri gelen tutar küçülmenin TERSİYLE, iadenin küçülttüğü AYNI taksite döner (iade hiç olmamış gibi).
KÂHİNE DÜŞEN: senin §13 C13.4 (11) 'Tanımsız' listesindeki "taksitli faturanın iadesi (kartın küçülmesi (4) / 2B-S3 Ç7b'de)" SUS'u ve bu sınıfa bağlı gösterim SUS'ları (örnek: §49 Y37-7 (ii)'nin
fatura gösterimi — Y23-6 (ii) SUS) KALKAR — kilit yokken ya da iadenin yazıldığı anda kilit faturayı kapsamıyorken (S-K4B3-2 = B / KS38-3 = A: kilitsiz yazılan iade ESKİSİ GİBİ). Kilit VARKEN
yazılan iade 1.2'de. "Fazlası carinin avansı" ile S-UD4586-1 = A'nın (1.2) "artanı" aynı kavram mı, iki ayrı kural mı — kendi belgelerinden tek okuma çıkmıyorsa SUS + KULLANICIYA SORULMALI.
SENARYO VERİSİ: (i) kararın kendi örneği (EK-2B §4 2B-S3) — 3 × 3.000 taksit (vade 01.02, 01.03, 01.04), hiç ödenmemiş; 15.03'te 3.000 iade (kararın sayısı: 01.02 taksiti kapanır, 15.03'te
gecikmiş 3.000; B okumasında 6.000 — ELLE doğrula); (ii) K2, K3 ve B2 KİLİTSİZ (Dönem Kilidi hiç konmaz) — bakış günleri 15.01.2027, 15.02.2027 ve 15.03.2027; (iii) B3 kilitsiz (fazlası eski borçtan
büyük); (iv) K2 ve K3 kilitsiz, iade 20.01.2027'de iptal edilir (S238) — aynı bakış günleri. Ders 59: "son taksitten küçülen" (2B-S3 B), "iptalde son taksite büyüyen" (S238 B) ve "fazlasını kartta
borç bırakan" okumaları AYRI sayı versin.

### 1.2 Kilitten SONRA yazılan iade, kilitli dönemdeki taksitli faturanın KENDİ kartı (S-KS35-2 = A + S-UD4586-1 = A + BAŞ MİMAR KARARI)
**S-KS35-2 = A** — {KS352}

**S-UD4586-1 = A** — {U1}

BAŞ MİMAR KARARI (11.12.2026 09:24 UTC; kullanıcıya gösterildi, değiştirilmedi): kuralına giren iade (kilitten SONRA yazılmış, asıl fatura kilitli dönemde, güncel kilit zinciri faturayı hâlâ kapsıyor)
asıl faturanın açığını önce faturanın kendi kaleminden, sonra faturanın KENDİ kartının açık taksitlerinden (en eskiden) kapatır; üst sınır bugünkü bağ sınırı (kilit anındaki kapanışlar yerinde
kalır — S-T4-1 = A, S-KLDK-2 = A); artan bağsız gider (carinin en eski açık borcu). Kart küçülmez (S-KS35-2 = A). Kararın gerekçesindeki sayılar: S-UD4586-1 = A'nın B2 sayıları (kart 900 / 900 / 0,
fatura açığı 0, eski borç 700, gecikmiş 700) iadenin ÖNCE faturanın kendi kartını kapattığını, YALNIZ artanın en eski borca gittiğini söyler; S-KS35-2 = A'nın örneği iadenin faturanın kendi taksitini
ödediğini söyler. Faturanın kendi kartı YOKKEN (kapsayan Mevcut Borç kartı) S-KLDK-2 = A DEĞİŞMEZ.
KÂHİNE DÜŞEN: §47 Y35-13 (c) SUS'u (S-KS35-2'nin sınıfı) ve §48 Y36-1'in "Ç7b sınırı" susması KALKAR; §48 Y36-1'in kendi okuması (`kldk2`: L_b itibarıyla açık kısmı en eski açık taksitten
kapatır, fazlası bağsız) bu kararla aynı yönde — "zaten var" ise öyle yaz, eksik alt durumu ekle. §49 Y37-4 (S-K4B3-1 = C — gösterim) AYNEN.
SENARYO VERİSİ: K1, K2, K3, K4, B2, B3 (kilitli) — bakış günleri 15.01.2027, 15.02.2027, 15.03.2027 ve 15.04.2027. Ders 59: "kartı küçülten" (S-KS35-2 B), "artanı hedeften düşen",
"iadeyi faturanın kendi kartına bağlamayıp bağsız dağıtan" (K2 / K3'te eski borcu kapatır) ve "taksitleri en YENİDEN kapatan" okumaları ayrı sayı versin (açık taksitin vadesi + bakış günü).

### 1.3 Kilit kaldırılınca ya da faturanın gününden önceye geri alınınca (KS35-1 = A + S-UD4586-3 = A)
BAŞ MİMAR KARARI (03.12.2026; kullanıcıya S-KS35-2 ile aynı iletide gösterildi, itiraz edilmedi) — KS35-1 = A: kilitten sonra yazılan bağlı iadeden SONRA kilit kaldırılırsa — S-T4-1-K = A kararından
ÇIKAR: kilit kalkınca kural kalkar, küçülme kurulur (ÖRNEK: gecikmiş 300, bakiye 600).

**S-UD4586-3 = A** — {U3}

KÂHİNE DÜŞEN: §47 Y35-13 (b) SUS'u (iadeden sonra kilit kalkar — KS35-1) KALKAR: güncel kilit zinciri faturayı artık kapsamıyorsa (kilit kaldırıldı ya da faturanın gününden önceye geri alındı)
1.2'nin kuralı o iade için düşer ve kart 1.1'in kuralıyla (2B-S3 = A) küçülmüş sayılır — HEMEN (bir sonraki işlemi beklemeden; ölçü kontrol anındaki kilit — S-T4-1-K = A). Küçülme, seçeneğin
"sayılar 2.5.1 ile aynı" sözüyle, iadenin YAZILDIĞI andaki en eski açık taksitten sayılır (iade hiç kilitli olmamış gibi). İade ile kilidin kalkması arasında karta tahsilat, tahsilat silme / iptal
gibi bir işlem varsa ve "yazıldığı an" ↔ "kilidin kalktığı an" okumaları farklı sayı veriyorsa: beklentin "yazıldığı an"dır, o alanları "1.6 ADAYI — <tetikleyici>" etiketiyle ayır ve raporda listele
(bilinen sınıfa girip girmediğine ana oturum karar verir; sen BİLİNEN demezsin). Kilit faturayla iade ARASINDAKİ bir güne alınırsa fatura hâlâ kilitli dönemde → 1.2 sürer.
BAŞ MİMAR KARARI (11.12.2026 11:51 UTC; kullanıcıya gösterildi, değiştirilmedi): kilit kalkınca kart hemen küçülmüş sayıldığı için küçülmüş (ödenmiş) karta kartın kalanını aşan tahsilat 2.5.1'deki gibi
REDDEDİLİR — senin karttan tahsilat sınırı kuralların (S165 = A / S118 = B) küçülmüş kartla.
SENARYO VERİSİ: B2, K2, K3, K4 (kilitli, 1.2'deki gibi); 15.01.2027'de kilit (a) kaldırılır, (b) 30.11.2026'ya geri alınır (faturanın gününden önce), (c) 15.12.2026'ya alınır (fatura ve kart tahsilatından
SONRA, iadeden ÖNCE — kilit sürer); bakış günleri 15.01.2027, 15.03.2027 ve 15.04.2027; (a) ve (b) sonrası karta 20.01.2027'de kalanı aşan tahsilat (ret beklenen yerde ret kodu). Kararın sayıları (S-UD4586-3
A seçeneğinin metni): B2 kart 300/300/0, gecikmiş 700; K2 kart 600/300/300, gecikmiş 1.000; KS35-1'in örneği "gecikmiş 300, bakiye 600" — ELLE doğrula. Ders 59: "kilit kalkınca kartı kilitteki hâlinde
bırakan" (hayalet açık taksit: B2 kart 900/300/600 — sorunun ölçümü) okumasını ayıran alan.

### 1.4 Kilit aynı kapsama yeniden konunca ve kilit kalkıkken iade iptal edilince (S-UD4586-4 = A + BAŞ MİMAR KARARI)
**S-UD4586-4 = A** — {U4}

BAŞ MİMAR KARARI (11.12.2026 ~11:29 UTC; kullanıcıya gösterildi, değiştirilmedi): kart ve kural her an GÜNCEL kilide göre (S-T4-1-K = A "güncel kilit"): kilit kaldırılıp aynı kapsama yeniden
konunca kart kilitteki hâline döner (B2 900/900/0, K2 900/600/300); para sütunları (fatura açığı, eski borç, bakiye, gecikmiş) iki yolda AYNI — fark yalnız kartın Toplam'ı / taksit dağılımı.
KÂHİNE DÜŞEN: güncel kilit zinciri faturayı YENİDEN kapsayınca 1.2 o iade için yeniden geçerli; kart, kilit kalkınca kesilen AYNI taksitlerle (vadeleriyle) geri büyür — kilit hiç kalkmamış gibi.
Kilit kalkıkken (1.3) iadenin iptali kartı S238 = A ile AYNI taksitlere geri büyütür. Kilit dururken kuralına giren iadenin iptali: iade hiç olmamış gibi (kapattığı taksitler yeniden açık).
Senin §46 Y34-6 / §47 Y35-12 kilit zinciri kuralların (kaldırma boşaltır, geri alma, ileri alma) AYNEN ölçüdür.
SENARYO VERİSİ: B2, K2, K3 (kilitli, 1.2'deki gibi); kilit 15.01.2027'de kaldırılır, 16.01.2027'de yeniden 31.12.2026'ya konur; bakış günleri 15.02.2027 ve 15.03.2027 (vadeler arası). Ayrı cariler: K2 ve
K3, kilit kaldırılır, iade 16.01.2027'de iptal edilir, kilit 17.01.2027'de yeniden konur. Kararın örnek sayısı (S-UD4586-4): gecikmiş doğrusu 1.300 (ölçülen yanlış 1.000) — hangi kurgu ve bakış gününe
ait olduğunu bul, ELLE doğrula. Ders 59: "yeniden konmada kartı büyütmeyen" (S-UD4586-4 B — kart Toplam'ı), "geri gelen tutarı son taksite yazan" (sorunun ölçümü: açık tutar daha geç vadeye kayar,
gecikmiş eksik) okumalarını AYIRAN kurgu + bakış günü (iki vade arasında; K2'de iki okuma aynı çıkabilir — ayıran K3'tür, kendin denetle).

### 1.5 Kilitli hâlde kartın KENDİ hesabı (BAŞ MİMAR KARARI — kullanıcının 12:21 UTC iletisinin "düşük bulgu"su)
BAŞ MİMAR KARARI (11.12.2026 12:36 UTC; kullanıcıya gösterildi, değiştirilmedi): kilitli hâlde (1.2'nin kuralı geçerliyken) kartın KENDİ hesabı — karttan tahsilat sınırı, kalanı aşan tahsilatta
soru / "Fazlasını Avans Yaz", formun önerdiği sıradaki taksit, kartın kendi kalanı ve fazla tahsilat — 2.5.1'deki gibi: kuralına giren iadenin kartta tutulan payı kendi hesapta iadenin gününde en
eski açık taksiti kapatan pay olarak sayılır (2.5.1'de iade o taksitleri keserdi). Kartın GÖSTERDİĞİ Tahsil Edilen / Kalan (S129 = A, tek kuyruk) ve kart tahsilatı iadesinin sınırı ("iade tahsil
edilenden fazla olamaz") DEĞİŞMEZ.
KÂHİNE DÜŞEN: modelinde karttan tahsilat sınırı (RET / "Fazlasını Avans Yaz") varsa kilitli hâlde sınır, 1.1'in kuralıyla küçülmüş kartın sınırıdır (kendi hesap = kilit yokmuş gibi); gösterge
alanların 1.2'deki gibi kalır. Önerilen taksit modelinde yoksa yalnız belgene yaz (DENENMEYEN). Kendi belgelerindeki S165 = A ("karttan tahsilat sınırı YALNIZ karttan alınan parayı sayar") —
2.5.1'de iade kartı küçülttüğü için sınır küçülmüş karttan hesaplanırdı — ile bu kararın birlikte tek okuması çıkmıyorsa SUS + KULLANICIYA SORULMALI.
SENARYO VERİSİ: B2 ve K4 (kilitli), kilit dururken 20.01.2027'de karttan tahsilat — B2'de 100, K4'te 700 — hem "Fazlasını Avans Yaz" ile hem onsuz (ret beklenen yerde ret kodu); ardından kartın
gösterge alanları. Ders 59: "sınırı küçülmemiş karttan (iadeyi saymadan) hesaplayan" okumayı ayıran tutar.

### 1.6 Aynı faturaya kilitten sonra iki iade, ilki iptal (S-DKUD4586E-1 = B — BİLİNEN SINIF)
**S-DKUD4586E-1 = B** — {E1}

KÂHİNE DÜŞEN: kural (2.5.3'te programa girecek olan, seçeneğin kendi cümlesi): A — kuralına giren iade, yazıldığı anda (1.1'in 2B-S3 = A kuralıyla) keseceği taksite bağlı kalır; kilitli hâlin
dağıtımı ve kilit kalkınca küçülme bu kayda göre. 2.5.2'de program bunu yapmıyor (kullanıcı B: BİLİNEN SINIR — teslim notunda). Bu sınıfta senin beklentin A'dır, AMA 2.5.2'nin karşılaştırmasında
iki okumanın ("yazıldığı anki taksit" ↔ "o anki en eski açık taksit") FARKLI çıktığı her alan "S-DKUD4586E-1 = B — BİLİNEN SINIF" adıyla ayrılır: ya o alanları SUS'a alırsın (iki okuma dünyası —
senin SK-55 düzenin) ya da A ile yazıp sınıf etiketiyle ayırırsın — hangisi senin dilinde daha az yanlış eşleme riski taşıyorsa (gerekçesiyle). ŞART: iki okumanın AYNI çıktığı alanlar (tek iade,
öncesindeki bir kapanış sonradan kaldırılmamış) DEĞERLE yazılır — 1.2–1.5'in senaryoları SUS'a düşmez. Kullanıcının kararı YALNIZ "aynı faturaya kilitten sonra iki iade, ilki iptal" yoluna aittir;
iki okumanın ayrıştığı BAŞKA bir tetikleyici bulursan (iadeden önceki bir kapanışın sonradan kalkması — örneğin kilit kalkıkken silinen / iptal edilen kart tahsilatı, sonra yeniden kilit — ya da 1.3'teki
ara işlem) onu bu sınıfa katma: beklentin "yazıldığı an" okumasıdır, alanı "1.6 ADAYI — <tetikleyici>" etiketiyle DEĞERLE yaz ve raporda listele (sınıflamayı ana oturum yapar).
SENARYO VERİSİ: kararın örneği — K3 (kart tahsilatı YOK, eski borç 1.000), kilitten sonra iki iade (10.01.2027 300, 12.01.2027 300), 14.01.2027'de ilki iptal; bakış günleri 15.02.2027 ve 15.03.2027
(kararın sayısı: 15.02'de bu sınıfta programda 1.000, 2.5.1'de 1.300 — ÖLÇÜM; ELLE doğrula). Aynı kurgu K2 ile (kart tahsilatı 300): iki okuma ayrışıyor mu — kendin hesapla, yaz.

### 1.7 Değişmeyenler (bu bakımda AYNEN)
- S-K4B3-2 = B / KS38-3 = A (kilitsiz yazılan iade eskisi gibi — 1.1'in kuralı), S-K4B4-1 = A (ölçü ilk yazılış), S-KTA2-1 = B (2.5.1'in yazdığı iade — senin dilinde kurulamaz, DENENMEYEN AYNEN),
  S-KLDK-2 = A (kapsayan Mevcut Borç kartı), KS38-1 / KS38-2 / S-KC37-1 (POS iadesi ayrı kalemi), S-D82-1 = A (d82'nin iade belgesi açığı — beklentin 2.5.3'te düzeltilir; bu bakımda o alana
  DOKUNMA; Ç7b açılınca d82'nin başka alanları değişirse G3'te adıyla yaz).

## 2. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (defter fişleri bu düzeltmelerle değişmedi; açık kalem / gecikmiş tarafındaki eşleri 2.5.3'te) — `test/bagimsiz/muhasebe/` OKUNABİLİR (yalnız İ16-12 çevresi), YAZILMAZ.
- Devir (cari dilinde yok — §48 Y36-3): devirli dosyada aynı kurallar ve devirli dosyada kilitli hâlin kendi hesabı (BİLİNEN SINIR — 2.5.3) kapsam dışı.
- Taksit sıra numarası, ekran seçicileri, ileti cümleleri, Mutabakat iç denetimleri: kâhinin işi değil.
- Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma: SONRAKİ SÜRÜME (AYNEN).
- Yanıtı gelmemiş soru: YOK (11.12.2026 ~14:12 UTC'den beri açık soru yok).

## 3. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 11.12.2026)
YENİ DİL ADIMI ve var olan adımlara YENİ ALAN AÇILMAZ — gereken adımlar dilde var (taksitli satış faturası ve kendi kartı, karttan tahsilat, faturaya bağlı iade, fatura / iade iptali, Dönem Kilidi
koy / kaldır / geri al / ileri al, Borç Yaz). Bir eksik çıkarsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı.
RASTGELE ÜRETİCİ: var olan adımlarla YENİ BİR BÖLÜM açabilirsin (yeni adım değildir): taksitli satış faturası + kendi kartı, kart tahsilatı, eski borç, Dönem Kilidi, kilitten sonra faturaya bağlı
iade (açığın içinde / açığı aşan), kilit kaldır / geri al / yeniden koy, iade iptali, kilitli / kilitsiz hâlde karttan tahsilat. Bölüm 1.6'nın sınıfını bilerek KURMAZ (ama model sınıfı yine tanır).
Bu bölüm ANA YANITTAN SONRA ve süre hedefiyle (görev metni).
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'obligation', 'ownReturn', 'ownTarget', 'ownCut', 'heldLedger', 'withHeld', 'assertRoom', 'ownCardHeld',
             'lockAware', 'payment_json', 'relockOwn', 'splitCuts', 'putOwnCuts', 'plans.', 'invoices.', 'ud4586', 'hayalet2', 'hayalet3', 'hayalet4',
             'hayalet5', 'hayalet6', 'hayalet7', 'hayalet-', 'yedek-ana', '/root/', 'docs/kanit/', 'kanit/2026', '-rapor.md', '313dd8902', 'b506d2bd0',
             'e8f58a955', '4a40408b3', 'f7beac70c', 'YAPIM', 'BILINEN.json', 'kos.mjs', 'sonda', '.txt', 'tyk-', 'D BM-', 'BM-UD4586', 'BM-SORU',
             'UD #', '#4586', 'Uzun Doğrulama']
for s in YASAK_SOZ:
    assert s not in KARARLAR, 'karar girdisinde yasak söz: ' + s
# Süreç sözleri yalnız §0'daki kullanıcı alıntılarında (AYNEN) geçebilir; kural bölümlerinde YOK.
_kural = KARARLAR[KARARLAR.index('\n## 1. CARİ KÂHİNİ'):]
for s in ('dar kontrol', 'ajan', 'aday kapısı', 'GitHub', 'CI ', 'tam test', 'tohum'):
    assert s not in _kural, 'kural bölümlerinde süreç sözü: ' + s

KC40 = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.2; son adayın son dört para düzeltmesinin yolları): CARİ KÂHİNİ BAKIMI 40 (`test/bagimsiz/cari/`) — PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Muhasebe kâhinine DOKUNMAZSIN. Programla karşılaştırma koşusu SENİN işin DEĞİL (ana oturum yapar).

{KURALLAR_KULLANICI}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — İş 0–4 + rapor taslağı (hedef: başlangıçtan ~2,5 saat; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder); sonra İş 5–7 (hedef: ~1 saat daha). Ana oturum ana yanıtının commit'inden kendi yeniden koşusuna paralel başlar; gerekirse sana 'bitir ve raporla' der — o iletide eldeki işi commit edip raporu bitirirsin.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kc40-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_KC}`; `git log --oneline -1` ile doğrula ({TABAN_UC} olmalı). `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` ve `git log --oneline -1 -- test/bagimsiz/cari/model.py` {SON_CARI}'i göstermeli (kâhin bakımı 39'un son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_KC}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 53, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §13 C13.4 (1)–(11) ve 'Tanımsız' listesi; §36 Y24-5; §37 (S238 / S239 / S240); §38–§39 (kendi kartında Düzenle — S246 / S249); §44 Y32-4; §46 Y34-6; §47 (Y35-10, Y35-12, Y35-13, KS35-1); §48–§51 TAMAMI; 'Ç7b', '2B-S3', 'karar (4)', 'S234', 'S237', 'S238', 'S165', 'S118', 'S129', 'S158', 'kldk2', 'taksitli', '"fatura" planı', 'kilit zinciri', 'SK-55' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `oz-test.py`, `uretici.py`, `senaryolar/` (kendi kodun — gereken kadar); `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-2B.md` (yalnız madde 32, madde 35 ve §4'ün 2B-S3 maddesi); `test/bagimsiz/muhasebe/README.md` (yalnız İ16-12 ve bakım 16 / K-D 4 bölümünün bu sınıfa ilişkin satırları — OKUNUR, YAZILMAZ).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`, `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/`, `test/bagimsiz/whatsapp-248/` ve öbür kâhinler, `test/bagimsiz/cari/YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/2.5.0-IS-LISTESI*`, `docs/2.5.1-IS-LISTESI*`, `docs/2.5.2-IS-LISTESI*` (HER sürümü — eski commit'teki hâli dahil); `docs/devir/**` (bu görevin girdisi `kc40-kararlar.md`, kendi rapor dosyan ve kâhinin 'Kaynaklar'ındaki `docs/devir/DEVIR-PLANI.md` HARİÇ — öbür her dosya, `ortam/` ve `SONRAKI-SURUM-AKTARIM.md` KESİNLİKLE okunmaz); `docs/erp/*-TASARIM.md`, `docs/erp/BILANCO.md` ve yukarıda adı geçmeyen `docs/erp/` dosyaları; `docs/kanit/` altında başka ajanların dosyaları; `{SP}/` altında yalnız `yuk-kilit.sh` okunur (öbür her şey — ana oturumun betikleri ve ham çıktıları dahil — OKUNMAZ); git geçmişinin içeriği (yalnız kendi commit'lerin ve kâhin klasörünün `git log --oneline`'ı). CLAUDE.md'nin 'Açık iş' bölümünde programın durumu hakkında gördüğün hiçbir şey kural / beklenti kaynağı DEĞİLDİR.
- `kos.mjs` programı koşar: yalnız var olan adımların olay / alan EŞLEMESİNİ görmek için okunabilir, KOŞULMAZ, DEĞİŞTİRİLMEZ (`npm run test:kahin-cari`'yi ana oturum koşar). Yapım aşaması listesine DOKUNMA (ana oturum birleşimde üretir).
- YAZABİLECEĞİN: yalnız `test/bagimsiz/cari/**` (YAPIM-ASAMASI.json / BILINEN.json / kos.mjs HARİÇ), `docs/kanit/<bugünün tarihi>/kc40-*` ve `{DEVAM}/kc40-rapor.md`. Başka her şey YASAK (muhasebe kâhini dahil).

## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): `KARARLAR.md`'ye yeni '## 52. 2.5.2 — Cari kâhini bakımı 40 …' bölümü. Girdinin her maddesi (1.1–1.7; §2 'girmeyen') için: modelde bugün ne var, ne değişir, hangi alan SUS'a döner / SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — §X'; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). 1.1'de Ç7b sınırının açılışı ve 1.6'da seçtiğin yol (SUS / etiket) gerekçesiyle bu commit'te.
1. MODEL: 1.1 (kilitsiz iade / iade iptali — taksitli faturanın kendi kartı), 1.2 (kilitten sonra yazılan iade — kart küçülmez, kendi kartının taksitleri en eskiden), 1.3 (kilit kalkınca / geri alınınca hemen küçülme), 1.4 (yeniden konmada aynı taksitlere geri büyüme; kilit kalkıkken iade iptali), 1.5 (kilitli hâlde kartın kendi hesabı), 1.6 (BİLİNEN SINIF — iki okuma). Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz. §3 dışında yeni dil adımı / alanı YOK.
2. ELLE SENARYOLAR: her yeni / değişen kural için EN AZ bir senaryo; beklenenler ELLE (model koşulmadan; hesap yorumda) — kararların örnekleri AYNEN (2B-S3: 01.02 taksiti kapanır, 15.03'te gecikmiş 3.000; S-KS35-2 A: kart 900, taksit 1 ve 2 ödenmiş, taksit 3 300 açık (01.04), bakiye 300; S-UD4586-1 A: B2 kart 900 / 900 / 0, fatura açığı 0, eski borç 700, gecikmiş 700; S-UD4586-3 A: kilit kalkınca B2 kart 300/300/0, gecikmiş 700, K2 kart 600/300/300, gecikmiş 1.000; S-UD4586-4 A + BAŞ MİMAR: yeniden konmada B2 900/900/0, K2 900/600/300; KS35-1: gecikmiş 300, bakiye 600; S-UD4586-4: gecikmiş doğrusu 1.300; S-DKUD4586E-1: 15.02'de 2.5.1'in sayısı 1.300 — kurgusunu girdinin SENARYO AİLESİ'nden kendin bul, ELLE doğrula; uymazsa farkı yaz), 'SENARYO VERİSİ' satırlarının kurulumları (beklenenleri SEN hesaplarsın). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı. İki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13). Mevcut senaryolardan Ç7b açılınca DEĞER alanlar (d82 dahil) G3'te.
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — en az: kilitsiz iade kartı SON taksitten küçültür (2B-S3 B); kilitsiz iade iptali son taksite büyütür (S238 B); kilitten sonraki iade kartı küçültür (S-KS35-2 B); artanı hedeften düşer (S-UD4586-1'in ölçülen yanlışı); iadeyi kendi kartına bağlamaz, bağsız dağıtır; taksitleri en yeniden kapatır; kilit kalkınca kart kilitteki hâlinde kalır (S-UD4586-3 C); yeniden konmada kart büyümez (S-UD4586-4 B); yeniden konmada geri gelen tutar son taksite yazılır; kilitli hâlde kartın kendi hesabı küçülmemiş karttan (1.5'in tersi); 1.6'da seçtiğin yolun tersi (SUS'lu yolda: iki okumanın farklı çıktığı alan SUS'suz yazılır; etiketli yolda: etiket düşer ve alan bilinen sınıf sayılmadan karşılaştırılır). Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantları hâlâ yakalanıyor mu (yaşayan mutant adıyla; beklenen bedelse gerekçesiyle). Yeni mutantlar iki saat diliminde, ayrı ayrı.
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kc40/eski && git archive HEAD test/bagimsiz/cari | tar -x -C {SP}/kc40/eski/` (yalnız kâhin dosyaları — etiket gerekmez; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da (SUS'lu sınıf olduğu için) 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3: bakım 39'a göre (taban {TABAN_KC}) değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'a dönen / SUS'tan çıkan her anahtar adıyla ve maddesiyle (Ç7b açılınca değer alan eski senaryolar ayrı tablo).
6. RASTGELE ÜRETİCİ (girdi §3; süre hedefiyle): var olan adımlarla yeni bölüm — 1.1–1.5'in yolları; 1.6'nın sınıfını bilerek kurmaz. Öz test tohumlarıyla (iki TZ) koşulur; bölümün tohum başına işlem sayısı ve süresi rapora.
7. TOPLU SORULAR + TAM MUTASYON: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye / açık taksit / gecikmiş; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Önceki bakımlarda sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC (İstanbul'u ana oturum koşar), parçalara bölünmüş (aşağıda).

## Yöntem
- Kâhinin testleri iki TZ (TZ=UTC ve TZ=Europe/Istanbul): `KANIT_DIR={SP}/kc40/kanit node tools/kanit.mjs kos kc40-<ad> -- python3 -I -B <dosya>` (öz test ve mutasyon komutları kendi KARARLAR / README'ndeki gibi). Ölçüm DIŞI HER koşu `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` altında (paylaşımlı kilit; süre sınırı sarıcının İÇİNDE; bekleyen bir ölçüm varsa sarıcı ona yol verir — çıkış 75 = 'ölçüm sürdü, sonra yeniden koş'; tek seferlik, döngü YOK). Sarıcının kullanımını `head -30 {SP}/yuk-kilit.sh` ile oku. Ana oturum bu sırada aday kapısını (tam test, uçtan uca, ölçüm) koşuyor: sarıcı seni bekletebilir — o sürede kural yorumu, senaryo yazımı ve elle hesap gibi kilitsiz işleri sürdür.
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (tam mutasyon, geniş tarama, tohum dizisi) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı 'Kanıt:' commit'iyle kaydedilip yedek dalına gönderilir. Süresi bilinmeyen koşu önce küçük örnekle ölçülür. Parça tablosu raporda; eksik / yarım parça varsa sonuç BELİRSİZ (ders 2). Arka plan koşusu en çok 2 saat; sınır ölçülen sürenin 1,5 katından kısa olmaz (ders 55).
- Yük: önce `cat /proc/loadavg` (koşu başlatmayla AYNI adımda gönderme); 4'ün üstündeyse tek seferlik bekle (`timeout 600 bash -c 'until [ "$(cut -d" " -f1 /proc/loadavg | cut -d. -f1)" -lt 4 ]; do sleep 20; done'`), sonra yeniden oku. `free -g`'de kullanılabilir bellek 2 GB'ın altındaysa yük koşusu başlatma. Disk 5 GB'ın altına düşmez (`df -h /`). /tmp üzerinde boyut ölçme / tarama komutu koşma. Ana oturumun ağır koşularıyla AYNI ANDA çalışırsın: yükü kendin artırma — iki TZ'yi aynı anda koşma, parçaları sırayla koş.
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/kc40-*` altında, ayrı 'Kanıt:' commit'leriyle. Not defterin BENZERSİZ ve DİSKTE: `{SP}/kc40/` (`TMPDIR={SP}/kc40/tmp`).

{kurallar('kc40', kod=False, taban=TABAN_KC)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.7; 'zaten var' ve 'kapsam dışı' olanlar dahil; §2 'girmeyen' satırları tek satırla); Ç7b açılışının ve 1.6 yolunun gerekçesi; SÜRÜCÜ İÇİN (alan alan; değişmediyse 'değişmedi'); SUS'a dönen / SUS'tan çıkan anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve değerleri (tablo; her birinde 'hangi yanlış kod geçerdi' — ders 59); öz test + mutasyon sayıları (yeni mutantlar iki TZ; tam mutasyon UTC — çıkış kodlarıyla, parça tablosuyla); eski modelde kırmızı / SUS + nedenleri, iki TZ; yaşayan mutantlar; G3 dökümü (beklenmeyen 0; Ç7b'nin değer verdiği eski senaryolar ayrı); rastgele bölüm (varsa); KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DENENMEYEN; OKUNAN DOSYALARIN TAM LİSTESİ (satır aralıklarıyla — bağımsızlık denetimi için); değişen yollar; commit listesi; dal ucu ve yedek dalının son commit'i; ana oturumun yeniden koşacağı komutlar (her biri tek satır, süresiyle; İstanbul tam mutasyonu dahil).
"""

if __name__ == '__main__':
    for ad, metin in (('kc40-kararlar.md', KARARLAR), ('kc40-istem.txt', KC40)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
