#!/usr/bin/env python3
# 2.5.2 KİLİT PAKETİ TUR 3 görev metni — TEK BORÇ SIRASI ZİNCİRİ'nin İLKİ (kilit → D4a tur 2 → Ödeme Hatırlatma); BAĞIMLILIK 8.
# Neden: kâhin 31–34 birleşiminden sonra kilit tur 2 kodu kâhinle karşılaştırıldı (ana oturum, 02.12) — 2.5.1 BM 28.11 06:13 UTC: "SK-65 programın kilit izine
# bağlı → KİLİT PAKETİ yeniden koşusunda kâhin karşılaştırmasıyla ölçülür; fark çıkarsa kilit paketi tur 3". Fark çıktı (girdi: kilit3-girdi.md).
# Kararlar 2.5.1 / 2.5.0 / 2.5.2 iş listelerinden AYNEN çekilir. Ana oturum, 02.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kilit3-uret.py   (TABAN etiketi: t252-kilit3-taban = çalışma dalı + t251-kilit-tur2 birleşimi)
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS = open(ANA + '/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read()
IS250 = open(ANA + '/docs/2.5.0-IS-LISTESI.md', encoding='utf-8').read()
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

ZINCIR = satir('TEK BORÇ SIRASI ZİNCİRİ (BAŞ MİMAR KARARI')
K28 = satir('(3) 2B-S2 / 28 = A:', IS250)
K_1816 = satir('KULLANICI KARARI 27.11 18:16 UTC').split(' UYGULAMA (baş mimar')[0]
K_1616 = satir('KULLANICI KARARI 27.11 16:16 UTC').split(' UYGULAMA (baş mimar')[0]
Q_SUR1 = satir('S-SUR-1 (R-1)')
QK = satir('S-T4-1-K (kilit paketi tur 1')
QKI = satir('S-T4-1-K-İ (kilit paketi tur 2 raporu §9')
QSK65 = satir('SK-65 (cari kâhini bakımı 34')
QKSEML = satir('S-KSEML-1 (')
QS255 = satir('S255 (TEK DAR KONTROL', IS250)
QKD31 = satir('S-KD3-1 (muhasebe kâhini bakımı 3')
BM1 = satir('(KİLİT PAKETİ TUR 1 raporu')
BM2 = satir('(KİLİT PAKETİ TUR 2 raporu — ajan')
BM34 = parca('(CARİ KÂHİNİ BAKIMI 34 ra', 'KARARLAR: (1) SK-64 = A ve SK-65 = A', ' (2) POS iadesi dil adımı')
NEDEN = satir('KULLANICI KARARI 27.11 11:39 UTC (AYNEN: "devir yapılırken').split(' UYGULAMA SIRASI:')[0]
K8_252 = satir('8. Kilit paketi birleşimi — bekler', IS2)
YA2 = parca('BM-252-YA-2 (yapım aşaması listesi', 'KİLİT PAKETİ İÇİN ÖN BULGU', 'Liste dağılımı', IS2)

TABAN = 't252-kilit3-taban'
AD = 'kilit3'
KILIT3 = f"""Sen DestekOfis projesinde 2.5.2'nin KİLİT PAKETİ TUR 3 kod ajanısın (PARA ÇEKİRDEĞİ: tek borç sırası + Dönem Kilidi; eforun high). Tur 1 ve tur 2 2.5.1'de başka ajanlarla bitti (dal ucu etiketi t251-kilit-tur2 = c8384d0f; ana dala GİRMEDİ). Ana oturum kilit tur 2 kodunu, çalışma dalına yeni birleşen cari kâhini 34 ile karşılaştırdı; kararlarla açıklanmayan farklar çıktı. Temiz bağlamla YALNIZ aşağıdaki işleri yaparsın (ders 46). Kâhinin MODEL dosyalarını OKUMAZSIN, `test/bagimsiz/**` YAZMAZSIN — farkların listesi sana ana oturumun girdi dosyasında verilir; senaryo girdilerini (`test/bagimsiz/cari/senaryolar/*.json`) okuyabilir, sürücüyü girdideki komutla koşabilirsin.

{hazirlik(taban=TABAN, taban_ne="çalışma dalı (cari kâhini 31–34 + muhasebe kâhini 2–3 birleşimi dahil) + `git merge --no-ff t251-kilit-tur2` (kilit paketi tur 1 + 2) — ana oturumun birleşim commit'i")}
3. Sonra oku: `{DEVAM}/kilit3-girdi.md` (TAMAMI — ana oturumun kâhin karşılaştırması: kilit tur 2 kodunda KAPANAN / SÜREN / YENİ farklar, her biri senaryo + anahtar + program değeri + beklenen değer + dayandığı KARAR; yeniden üretme komutları); tur 1 ve tur 2 raporları `docs/devir/2.5.1-DEVAM/kilit-rapor.md` ve `kilit2-rapor.md` (TAMAMI — §0 NASIL BOZULUR, §3 ölçümler, §9–§13, §18 komutlar); tur 1 + 2'nin farkı `git diff t251-kilit-taban t251-kilit-tur2 -- server client test`; tek borç sırasının kilit okuması (bağın kilit sınırı, kilit zinciri — S-T4-1-K-İ), Dönem Kilidi'nin ayar ve iz okuması, vade takip / takvim yolunun kilidi nereden okuduğu — YALNIZ OKU, sonra işe göre yaz.

## DOSYA SINIRI (TEK BORÇ SIRASI ZİNCİRİ — AYNEN; zincirin İLKİ sensin, tur 1 + 2'nin sınırı AYNEN)
{ZINCIR}
YAZABİLİRSİN: tek borç sırası ve girdisi, Dönem Kilidi'nin kilit ucu ve kilit okuması, vade takip / takvim yolunun kilit okuması (aynı kuralı aynı yardımcıdan okumak için), kural farkı / devir ön denetimi iletilerinin YALNIZ adım metinleri, tur 2'nin dokunduğu iki istemci dosyasında YALNIZ iş notları, testler, kanıt, rapor. YAZAMAZSIN: devir saf hesabı ve plan okuyucu (D4a TUR 2'nin şartı — BM-K2-1; devir yeri ajanı o dosyalarda çalışıyor), göçler, şüpheli alacak modülü, KDV rotası, Rapor Merkezi, WhatsApp, `test/bagimsiz/**`. Gerekirse DUR → 'BAŞ MİMAR KARARI GEREKİYOR'.
ÇALIŞAN ÖBÜR AJANLAR (dosyaları ayrık; ÇAKIŞMA OLURSA DUR, raporda yaz): devir yeri (D4b tur 1 — yeni devir uygulayıcı modülü; tek borç sırası dosyalarına DOKUNMAZ), iki ekran hatası turu (tarih kutuları / süzgeç stili — istemci).

## Kararlar (AYNEN)
{K_1816}
{K_1616}
{K28}
S-T4-1-K (AYNEN): {QK}
S-T4-1-K-İ (AYNEN): {QKI}
SK-65 (AYNEN): {QSK65}
SK-65'İN BU TURA BAĞLANMASI (2.5.1 BAŞ MİMAR KARARI 28.11 06:13 UTC, AYNEN): {BM34}
S-SUR-1 (AYNEN): {Q_SUR1}
S-KD3-1 (AYNEN): {QKD31}
S-KSEML-1 (AYNEN): {QKSEML}
S255 (2.5.0, AYNEN — girdideki G3 sınıfı): {QS255}
KİLİT TUR 1 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN): {BM1}
KİLİT TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN): {BM2}
DEVİR NEDEN DURDU (AYNEN — ön denetim / kilit ucu iletilerine dokunursan): {NEDEN}
2.5.2 BAĞIMLILIK (AYNEN): {K8_252}
ANA OTURUMUN ÖN BULGUSU (2.5.2 BM-252-YA-2, AYNEN): {YA2}

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/kilit3-tasarim.md`): girdideki her fark sınıfı için 'hangi okuma, hangi kural, hangi yol'; kilidin değiştiği her sıra (ileri al, geri al, kaldır, yeniden koy; iki kez geri al; aynı gün) × okuma yeri (cari kartı, Açık Faturalar, fatura kartı açığı, takvim / vade takip, Cari Listesi, ekstre, devir ön denetimi).
1. İLK İŞ — KÖK NEDEN (ders 6; koddan ÖNCE): girdideki HER fark için (a) kendi kalıcı testinde programın API'si + veri tabanıyla YENİDEN ÜRET (sayılar yanıt gövdesinden / veri tabanından — ders 3); (b) aynı adımları tabanda (t252-kilit3-taban), tur 1'in tabanında (t251-kilit-taban) ve v2.5.0'da (`git worktree add --detach /dev/shm/{AD}-<kısa>/v250 v2.5.0`) koştur — fark hangi committe doğdu; (c) kök nedeni dosya:satırla yaz; (d) SINIFLA: PROGRAM HATASI (yukarıdaki kararlar okumayı açıkça veriyor — düzelt), KARAR GEREKİYOR (para / kapama sırası kararların söylemediği bir durumdaysa — KODLAMA, 'KULLANICIYA SORULMALI'), KARARA UYGUN (programın sayısı kararların açık metnine uyuyor, beklenen değer başka bir okumaya dayanıyorsa — gerekçe + karar metniyle 'BAŞ MİMAR KARARI GEREKİYOR'; beklenen değeri sen DEĞİŞTİRMEZSİN). Kök neden tablosunu rapora §1 olarak yaz ve commit et — düzeltmeye bu tablo commit edildikten sonra geç.
2. SK-65 = A'NIN PROGRAM YOLU: kilit geri alınıp ya da kaldırılıp yeniden İLERİ konunca geri alınmış kilidin günü bağın sınırında SAYILMAZ (kararın örneği: kilit 31.12 → 30.06 → 10.01 → 408,00 / 1.117,40; bakiye 1.525,40). S-T4-1-K-İ = A (kilit ZİNCİRİ — ileri alınan kilitte bağın tarihinden önceki son kilit günü) ile birlikte TEK okuma; kilidin her değişim sırası testte (iş 0 listesi).
3. AYNI KURAL HER YOLDA (ders 10): kilit okuması değişen her yer — tek borç sırası, fatura kartı açığı, cari kartı / Cari Listesi gecikmiş, Açık Faturalar, TAKVİM / vade takip, ekstre, devir ön denetimi — aynı yardımcıdan aynı sonucu verir; girdideki 'takvim eski kilidin değerini gösteriyor' sınıfı bu işin kök nedenidir (önbellek / ayrı okuma — iş 1'de bulunur). Tarama `git grep` ile (tahminle değil); listesi rapora.
4. Girdideki öbür PROGRAM HATASI sınıfları (iş 1 tablosu) — her biri ayrı commit + kalıcı test.
   ESKİ KOD KOPYALARI (iş 1 (b), kabul A): `/dev/shm` BELLEKTİR ve tam kopya ~1 GB — kopyaları SEYREK aç (`git worktree add --detach --no-checkout <yer> <ref>` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; ya da `git archive <ref> server client test tools package.json package-lock.json | tar -x -C <yer>`), aynı anda en çok iki kopya; `free -g` 'available' 4 GB'ın altındaysa yeni kopya açma; iş bitince kendi tam yoluyla kaldır (`git worktree remove`).
5. ESKİ VERİ (ders 17, 53 (b)): kilit izi olmayan eski veride (kilit var, iz yok — tur 2 raporu §10 madde 2) sayıların değişip değişmediği v2.5.0 verisiyle ölçülür; `test/kilit-v250-sinif.mjs` sınıf listesi güncel; her fark karar numarasıyla 'beklenen farklar' dosyasında.
6. HIZ (ders 47, 52, 53): kilit okuması öğe başına ağır okuma eklemez; değişen her yol (cari kartı, Cari Listesi, Açık Faturalar, takvim, kilit ucu, devir ön izlemesi) temiz-100k'da (`{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kendi benzersiz kopyan) `flock -x {SP}/olcum.lock` ile, yük ≤ 2'de önce / sonra; ölçemiyorsan 'ÖLÇÜLMEDİ' + nedeni (ana oturum ölçer).

## Kabul
A yeni / değişen testler tabanda (t252-kilit3-taban) beklenen nedenle kırmızı (NEDEN — ders 38), yenide yeşil iki TZ; B para çekirdeği mutasyonu: tur 2'nin `test/kilit-mutasyon-251.mjs` mutantları + bu turun yenileri, hepsi yakalanır iki TZ; C v2.5.0 sınıf karşılaştırması yazılı farklar dışında 0; D devir gerçek veri (`test/devir-d3-gercek-veri.mjs`, 3 tohum × 2 TZ) açıklanmamış fark 0; E komşular yeşil — tur 2'nin komşu listesi (raporu §18) + `git grep` ile bulduğun yeni çağıranlar, TEST BÖLME ile parçalı; F tur 1 + 2'nin iki ekran senaryosu (`senaryo-kilit-kural-farki-251`, `senaryo-kilit2-bag-izi-251`) yeşil; G iş 1 tablosundaki her fark: düzeltildi (test adı) / soruldu (soru no) / karara uygun (gerekçe) — 'açıklanmamış' YOK.

{KURALLAR_KULLANICI}

{kurallar(AD)}

{rapor()}
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/kilit3-istem.txt'
    open(yol, 'w', encoding='utf-8').write(KILIT3)
    print('yazıldı', yol, len(KILIT3))
