#!/usr/bin/env python3
# 2.5.2 KİLİT TUR 4a görev metni — kilit birleşiminin TEK dar kontrolündeki BULGU 1 (YÜKSEK, GERİLEME) — S-KLDK-1 = A (kullanıcı 03.12.2026 03:57 UTC, BM-SORU-1).
# Yalnız Dönem Kilidi'nin geri alma kuralı ve iletisi; tek borç sırasına DOKUNMAZ (S-KLDK-2 + S-K3-1 = KİLİT TUR 4b, D4a TUR 2'den sonra — BM-SORU-1 (2)).
# Kararlar 2.5.1 / 2.5.2 iş listelerinden AYNEN çekilir. Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kilit4a-uret.py   (TABAN etiketi: t252-f-sinama1 = (f) birleşiminin sınama ağacı)
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS = open(ANA + '/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read()
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()

def satir(anahtar, metin=IS):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

def parca(anahtar, bas, son, metin=IS):
    s = satir(anahtar, metin); a = s.find(bas); assert a >= 0, bas
    if son is None:
        return s[a:].strip()
    e = s.find(son, a + len(bas)); assert e >= 0, son
    return s[a:e].strip()

Q_KD23 = satir('S-KD2-3 (muhasebe kâhini devir bakımı 2; DEFTER / KAPAMA KURALI')
K_1816 = satir('KULLANICI KARARI 27.11 18:16 UTC').split(' UYGULAMA (baş mimar')[0]
KD34 = parca('(MUHASEBE KÂHİNİ DEVİR BAKIMI 3 raporu', 'KD3-4 (etkin fiş', ' KD3-17')
Q_KLDK1 = satir('S-KLDK-1 (SORULACAK', IS2)
BMSORU = satir('BM-SORU-1 (kullanıcı AYNEN', IS2)
BMKLDK = satir('BM-KLDK-0 (KİLİT BİRLEŞİMİNİN TEK DAR KONTROLÜ', IS2)
K8_252 = satir('8. Kilit paketi birleşimi — bekler', IS2)

TABAN = 't252-f-sinama1'
AD = 'kilit4a'
ESKI = 't252-dv-birlesim'
KILIT4A = f"""Sen DestekOfis projesinde 2.5.2'nin KİLİT TUR 4a kod ajanısın (DÖNEM KİLİDİ / DEFTER — para çekirdeği; eforun high). Kilit paketi tur 1–3 çalışma dalına birleşti (7ca05f6c); birleşimin TEK dar kontrolü bir YÜKSEK GERİLEME buldu (BULGU 1): Kural Farkı Düzeltme Fişi yazıldıktan sonra Dönem Kilidi ileri alınırsa kilit bir daha geri alınamıyor, iletinin önerdiği yol ekrandan yapılamıyor (ÇIKIŞSIZ) ve iletideki dönem yanlış. Kullanıcı S-KLDK-1'i yanıtladı (= A, aşağıda AYNEN). Temiz bağlamla YALNIZ bu işi yaparsın (ders 46). S-KLDK-2 ve S-K3-1 (tek borç sırası) BU TURUN İŞİ DEĞİL — onlar KİLİT TUR 4b'de, D4a TUR 2'den sonra. Kâhinin MODEL dosyalarını OKUMAZSIN, `test/bagimsiz/**` YAZMAZSIN.

KULLANIM (kullanıcının haftalık kullanım hakkı — S-252-HIZ-1 = A): gereksiz okuma / koşu yok; belgeleri yalnız işine gereken bölümüyle oku; her bitmiş adımı hemen commit edip yedek dalına gönder.

{hazirlik(taban=TABAN, taban_ne="(f) birleşiminin sınama ağacı = çalışma dalı + kilit paketi birleşimi (7ca05f6c) + D4b tur 2 + D4c tur 1 + Mİ-2 + BKT-1 + CI listesi; 18b0a947")}
3. Sonra oku (yalnız gereken bölümler): kilit tur 1 raporu `docs/devir/2.5.1-DEVAM/kilit-rapor.md` (S-KD2-3'ün uygulandığı bölümler: Kilidi Aç reddi, ileti, ekran), `docs/devir/2.5.2-DEVAM/kilit3-rapor.md` (yalnız kilit ucu / ileti bölümleri); kod: `server/routes/ledger.mjs` içinde `unlockBlock` / `assertUnlockAllowed` ve iki kilit ucu (GET `/api/workspace/ledger/lock`, PUT `/api/admin/period-lock`), `server/lib/ledger-opening.mjs` içinde `postedRuleDiffCorrections` (etkin fiş tanımı), Kural Farkı Düzeltme Fişi'nin YAZILDIĞI yer (yalnız 'düzelttiği gün' nereden okunur diye), Dönem Kilidi kartının ve Kural Farkı Düzeltme ekranının istemci kodu (yalnız ileti / düğme durumu). Ana oturumun yeniden üretim betiği ve ham çıktıları (OKUNUR, YAZILMAZ): `{SP}/ana-dkkl/yol-a.mjs`, `{SP}/ana-dkkl/yeniden.sh`, `{SP}/ana-dkkl/b1-*.out`, `{SP}/ana-dkkl/yol-a-*.out`, `{SP}/ana-dkkl/ADIMLAR.txt` — BULGU 1'in iki koddaki yanıtları (yeni = kilit birleşimi; eski = {ESKI}, kilit paketinden önceki kod = 2.5.1 davranışı) ve önerilen yolun eski kodda denenmesi.

## DOSYA SINIRI
YAZABİLİRSİN: Dönem Kilidi'nin değiştirme / geri alma kuralı ve iletisi (kilit uçlarının etkin fiş denetimi), Dönem Kilidi kartının ve Kural Farkı Düzeltme ekranının YALNIZ ileti / düğme durumu ('Kilidi Kaldır' pasifliği ve nedeni), testler, kanıt, rapor. YAZAMAZSIN: tek borç sırası ve girdisi, bağın kilit sınırı (S-T4-1 / kilit zinciri), devir saf hesabı / plan okuyucu / devir uygulayıcı / devir ön denetimi (devir yeri ajanı D4a TUR 2 orada çalışıyor), Kural Farkı Düzeltme Fişi'nin YAZIMI ve tutarı, Ters Kaydet'in tarih kuralı (S-KLDK-1'in B seçeneği SEÇİLMEDİ — ters kayıt kendi tarihinde kalır), göçler, `test/bagimsiz/**`, kılavuz. Gerekirse DUR → 'BAŞ MİMAR KARARI GEREKİYOR'.
ÇALIŞAN ÖBÜR AJAN (dosyaları ayrık; ÇAKIŞMA OLURSA DUR, raporda yaz): devir yeri — D4a TUR 2 (tek borç sırası, devir saf hesabı, plan okuyucu, ön denetim, devir uygulayıcı).

## Kararlar (AYNEN)
S-KD2-3 (2.5.1, AYNEN): {Q_KD23}
KULLANICI KARARI 27.11 18:16 UTC (2.5.1, AYNEN): {K_1816}
KD3-4 KABULÜ (2.5.1 BAŞ MİMAR KARARI 27.11 22:43 UTC'den, AYNEN): {KD34} — BU OKUMA S-KLDK-1 = A İLE DEĞİŞTİ: etkin fiş varken kilit, fişin düzelttiği güne kadar geri alınabilir; yalnız o günün öncesine iniş (ve kaldırma) reddedilir.
S-KLDK-1 (2.5.2, AYNEN — soru, seçenekler, ölçümler): {Q_KLDK1}
KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN): {BMSORU}
DAR KONTROL BULGUSU VE ANA OTURUMUN YENİDEN ÜRETİMİ (2.5.2 BM-KLDK-0, AYNEN): {BMKLDK}
2.5.2 BAĞIMLILIK (AYNEN): {K8_252}

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/kilit4a-tasarim.md`): 'fişin düzelttiği gün' programda nereden okunur — fişte ya da kilit izinde saklı bir alan mı, yoksa fişin yazıldığı 'ilk açık gün'ün bir önceki günü mü (koddan ve gerçek veriden GÖSTER; tahmin etme; saklı alan yoksa hangi okumanın her sırada doğru verdiğini ölçerek yaz). Sıra × durum: fiş yok; tek etkin fiş; fiş ters kaydedilmiş; İKİ etkin fiş (kilit iki kez ileri alınıp ikisinde de fark çıkması — ÖNCE programda oluşup oluşmadığını ölç); hedef = düzelttiği gün / bir gün önce / bir gün sonra / kilidi kaldır; aynı güne yeniden kaydet; ileri al.
1. KURAL (S-KLDK-1 = A): kilit, etkin bir fişin düzelttiği günün ÖNCESİNE alınmak ya da kaldırılmak istendiğinde reddedilir; o güne ya da sonrasına geri alma SERBEST, fiş yerinde kalır, ikinci fiş açılmaz (2.5.1'deki gibi). Birden çok etkin fiş varsa kural HER fişe ayrı uygulanır (her fiş kendi düzelttiği günü korur — kararın doğrudan okuması). Bu okumanın dışında bir ayrışma çıkarsa KODLAMA → 'KULLANICIYA SORULMALI'.
2. İLETİ (bugünkü dört alan + nereye biçimi AYNEN — DEVİR NEDEN DURDU düzeni): dönem, fişin DÜZELTTİĞİ dönemle yazılır (örnekte '31.12.2025 ve öncesi'; bugün yanlışlıkla şimdiki kilit günü yazılıyor). 'Ne Yapmalı' ÜÇ adım: (1) Dönem Kilidi'nde kilidi fişin düzelttiği güne alın, (2) Kural Farkı Düzeltme ekranında fişi Ters Kaydet ile geri alın (kendi tarihiyle), (3) kilidi istediğiniz güne alın — o dönemde fark hâlâ varsa program yeni düzeltme fişini önerir. Birden çok engelleyen fişte adımlar en geç düzelttiği günden başlayarak sırayla. İç kod / İngilizce yok; YAZIM DÜZENİ.
3. EKRAN: 'Kilidi Kaldır' etkin fiş varken pasif kalır (kaldırmak her zaman fişin gününün öncesidir) ve nedeni yeni iletiyle görünür; 'Son Kapalı Gün (Dahil)' ile izinli aralıkta geri alma ekrandan yapılabilir; reddedilen hedefte ileti ekranda okunur. Değişen her görünüm ekran görüntüsüyle (ders 57; yeni denetim eklemiyorsan ileti görüntüsü yeter).
4. YOLUN BÜTÜNÜ (ekrandan, kullanıcı gibi — ders 12; aynı yol API'den kalıcı testte): BULGU 1 örneği — kilit 31.12.2025 → fiş 01.01.2026 22.300,00 → kilit 31.03.2026 → 31.01.2026'ya geri al = KABUL → 30.11.2025'e = RET (iletide 31.12.2025 ve üç adım) → kilit 31.12.2025 → fişi Ters Kaydet (01.01.2026) → kilit 30.11.2025 = KABUL → program 22.300,00'lük farkı yeni fişle öneriyor. Her adımda yanıt kodu + gövde + veri tabanı (fiş sayısı, etkin fiş, kilit izi); defter 'karma ↔ baştan' hiçbir adımda farkı iki kez saymaz.
5. KOMŞULAR (ders 10; `git grep` ile, tahminle değil): kilidi değiştiren / okuyan öbür yollar — devir ön denetiminin kural farkı adımı ve alt defter kural farkı iletisinin 'Kilidi Aç' adımı (YALNIZ OKU: bu kuralla çelişiyor mu; çelişiyorsa DEĞİŞTİRME, raporda 'D4a TUR 3'E'), devir kopyasında kilidin K−1'e çekilmesi (BM-D4B1 (3) — bu canlı uç kuralı kopyanın iç yolunu etkiliyor mu ÖLÇ), Geri Yükle, mobil özet / Operatör Merkezi'nin kilit okuması.
6. HIZ (ders 47, 53 (a)): kilit ucu (PUT + GET) temiz-100k'da (`{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kendi benzersiz kopyan) `flock -x {SP}/olcum.lock` ile, yük ≤ 2'de önce / sonra; ölçemiyorsan 'ÖLÇÜLMEDİ' + nedeni (ana oturum ölçer).

## Kabul
A yeni testler tabanda ({TABAN}) BEKLENEN NEDENLE kırmızı (izinli geri almada 409 rule-diff-correction-active; iletide 31.03.2026; üç adım yok — NEDEN okunur, ders 38), yenide yeşil, iki TZ; B kilit paketinden ÖNCEKİ kodla ({ESKI} — 2.5.1 davranışı; seyrek kopya `/dev/shm/{AD}-eski`) aynı adımlar: izinli aralıkta geri almanın sayıları (fiş sayısı, defter, Kural Farkı ekranı) eski kodla AYNI; C MUTASYON (para çekirdeği; tur 2'nin `test/kilit-mutasyon-251.mjs` düzeninde): sınırda < ↔ ≤, düzelttiği gün yerine fişin tarihi ya da şimdiki kilit, ters kaydedilmiş fişi etkin sayma, iki fişte yalnız birini denetleme, kaldırmayı (boş hedef) serbest bırakma — hepsi yakalanır, iki TZ; D kilit tur 1–3'ün testleri ve iki ekran senaryosu (`senaryo-kilit-kural-farki-251`, `senaryo-kilit2-bag-izi-251`) yeşil — beklentisi BİLEREK değişen test varsa adıyla ve nedeniyle (ders 28); E komşular yeşil (TEST BÖLME ile parçalı); F 'açıklanmamış fark' YOK.

{KURALLAR_KULLANICI}

{kurallar(AD, taban=TABAN)}

{rapor()}
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/kilit4a-istem.txt'
    open(yol, 'w', encoding='utf-8').write(KILIT4A)
    print('yazıldı', yol, len(KILIT4A))
