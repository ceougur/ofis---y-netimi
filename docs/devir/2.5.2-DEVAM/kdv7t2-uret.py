#!/usr/bin/env python3
# 2.5.2 KDV-7 TUR 2 görev metni — kullanıcının S-KDV7-1 = B kararı (02.12.2026 14:00 UTC, AYNEN: "önerini uygula"); KDV-7 ucundan, dar kapsam.
# Kararlar 2.5.1 ve 2.5.2 iş listelerinden AYNEN çekilir (kdv7-uret.py'nin çekim satırları AYNEN kullanılır). Ana oturum, 02.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kdv7t2-uret.py   (taban etiketi t252-kdv7t2-taban = ca796460 = KDV-7 yedek dalı ucu)
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
_eski = open(ANA + '/docs/devir/2.5.2-DEVAM/kdv7-uret.py', encoding='utf-8').read()
_bas = "IS = open(ANA + '/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read()"
_son = "TABAN = 't252-kdv7-taban'"
assert _eski.count(_bas) == 1 and _eski.count(_son) == 1, 'çekim bölümü bulunamadı'
exec(_eski[_eski.index(_bas):_eski.index(_son)])  # satir, parca, KARAR, ORTA1, DUSUK, SONRAKI (2.5.1 iş listesinden AYNEN)

IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
S_KDV7_1 = satir('- S-KDV7-1 (SORULACAK 02.12.2026 13:57 UTC', IS2)
K_KDV7_1 = satir('(AYNEN: "önerini uygula") — S-KDV7-1 = B', IS2)
BM_KDV7 = satir('BAŞ MİMAR KARARI 02.12.2026 13:57 UTC — KDV-7 RAPORU §10', IS2)

TABAN = 't252-kdv7t2-taban'
KDV7T2 = f"""Sen DestekOfis projesinde 2.5.2'nin KDV-7 TUR 2 kod ajanısın (KDV Özeti; PARA / KDV ÇEKİRDEĞİNE YAKIN; eforun high; KÜÇÜK ve DAR tur). KDV Özeti küçük tur 7 (KDV-7) bitti ve senin TABANINDA (raporu `docs/devir/2.5.2-DEVAM/kdv7-rapor.md`, tasarımı `kdv7-tasarim.md`); ana oturum onu henüz yeniden koşmadı / birleştirmedi. Senin işin YALNIZ kullanıcının S-KDV7-1 = B kararını uygulamak: atlanan (kayıtsız) ay, kendisinden SONRA etkin mahsup fişi olan bir aysa HİÇ adım almaz. KDV-7'nin öbür davranışları (öneri A'nın vakası, DÜŞÜK (1) notu, DÜŞÜK (2) satır adı, kararları) AYNEN kalır. Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne="KDV-7'nin yedek dalı ucu ca796460 (claude/ajan-252-kdv7); ana oturum ajanı başlatırken koydu")}
3. Sonra oku: `docs/devir/2.5.2-DEVAM/kdv7-rapor.md` (tamamı; özellikle §1, §9, §10 ve sondaki komutlar), `kdv7-tasarim.md`, KDV-7'nin testleri (`test/kdv-ozeti-kayitsiz-atlama-252.test.mjs`, `test/kdv-ozeti-rastgele-251.test.mjs` 3. sınıf, `test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs`), yeniden üretim betiği `docs/kanit/2026-12-02/kdv7-uretim/yeniden-uretim.mjs` ve B seçeneğinin sayıları `docs/kanit/2026-12-02/kdv7-uretim/bsecenek-UTC.txt`. Kod: `server/routes/tax.mjs` (vatView), `server/routes/report-center.mjs` (KDV Özeti).

## DOSYA SINIRI
YAZAR: `server/routes/tax.mjs` (yalnız vatView'deki atlanan ay adım koşulu ve onun doğrudan gerektirdiği yer), `server/routes/report-center.mjs` (yalnız B ile bir not / satır adı değişmek ZORUNDAYSA), `test/kdv-ozeti-kayitsiz-atlama-252.test.mjs`, `test/kdv-ozeti-rastgele-251.test.mjs` (3. sınıfın değişmezi), `test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs` (yalnız V3'ün kısa ekran adımı). KDV Mahsup Fişi oluşturma / Ters Kaydet, defter, mizan, şema, yedek, istemci DEĞİŞMEZ; `package.json`, `.github/**`, `tools/**`, göç YASAK.

## Kararlar (AYNEN)
2.5.1: KULLANICI KARARI ({KARAR}). {ORTA1}
SORU (AYNEN): {S_KDV7_1}
{K_KDV7_1}
KDV-7 BAŞ MİMAR KARARLARI (AYNEN; bu turda DEĞİŞMEZ): {BM_KDV7}

## İşler
0. Kısa tasarım notu + NASIL BOZULUR (koddan ÖNCE, commit; `{DEVAM}/kdv7t2-tasarim.md`): V3 (azalış fişten SONRA girildi), V6 (azalışın bir kısmı fişten önce, kalanı sonra), azalış fişten ÖNCE (KDV-7'nin öneri A vakası — sonucu DEĞİŞMEMELİ), iki ardışık atlanan ay, Dönem Kilidi atlanan ayı ya da fiş ayını kapsıyor, fiş Ters Kaydet edilip yeniden kesiliyor, atlanan aydan sonra HİÇ fiş yok (bugünkü ay / ön izleme — davranış AYNEN), yıl dönümü (Aralık atlanıp Ocak mahsup edilir), ayın son günü (DÜŞÜK (1) notuyla etkileşim), DÜŞÜK (2) satır adıyla etkileşim; her biri için önce (taban = KDV-7 ucu) / sonra (B) beklenen sayılar (Temmuz / Ağustos / Eylül satırları, Bu Yıl, Tüm Zamanlar).
1. KOD (S-KDV7-1 = B): atlanan ay, kendisinden sonra etkin fiş varsa adım almaz; azalış onu düşen fişin ayında, fiş düşmediyse fişten sonraki ilk aya (ön izlemeyle aynı) düşer; her fişli ayda rapor = fiş = defter; Bu Yıl / Tüm Zamanlar toplamları DEĞİŞMEZ (bsecenek-UTC.txt sayılarıyla karşılaştır). Atlanan aydan sonra hiç fiş yoksa bugünkü davranış AYNEN. Kararların söylemediği bir para / KDV kuralı ayrışması çıkarsa KODLAMA — 'KULLANICIYA SORULMALI'.
2. TESTLER: deterministik testte V3, V6 ve 0. maddedeki her vaka (sayılar veri tabanından ve rapor yanıtından; en az bir vakada ekran = PDF = Excel satırı); rastgele dosyanın 3. sınıfına B değişmezi ('sonrasında etkin fiş olan atlanan ay 0 / 0 / 0', 'her fişli ayda rapor = fiş'); taban (KDV-7 ucu) kırmızısı BEKLENEN NEDENLE (örnek: V3'te Temmuz 500 ≠ 0), yenide yeşil, iki TZ.
3. MUTANT: en az 4 (koşulun kaldırılması, 'sonraki fiş' yerine 'aynı ay', kilit kapsamı, yıl dönümü) — hepsi ölmeli; yaşayan mutant = eksik test.
4. KOMŞULAR: KDV-7 raporundaki komşu listesi (40 dosya) iki TZ; KDV ekran senaryoları (KDV-7 raporundaki liste) UTC; değiştirdiğin e2e iki TZ (ders 28).
5. HIZ ÖLÇME — ana oturum KDV-7 ile birlikte ölçer (raporda yalnız değişen okuma yolunu yaz).

## Kabul
Her yeni sınama tabanda (KDV-7 ucu; ayrı kopya) BEKLENEN NEDENLE kırmızı, yenide yeşil, iki TZ; KDV-7'nin bütün testleri yeşil kalır (öneri A vakası, DÜŞÜK (1), DÜŞÜK (2) sayıları DEĞİŞMEZ — önce / sonra tablosu); Bu Yıl / Tüm Zamanlar toplamları değişmez; ekran görüntüsü (V3: önce / sonra) bakılarak raporda tarif edilir, yeni / değişen satır komşusuyla aynı görünür (ders 57).
{KURALLAR_KULLANICI}
{kurallar('kdv7t2', taban=TABAN)}
{rapor()}
Rapora AYRICA: V1–V6 + yeni vakaların önce / sonra tablosu (Temmuz / Ağustos / Eylül satırları; Bu Yıl; Tüm Zamanlar), ana oturumun KDV-7 ile birlikte yeniden koşacağı komutların tam hâli.
"""
open(ANA + '/docs/devir/2.5.2-DEVAM/kdv7t2-istem.txt', 'w', encoding='utf-8').write(KDV7T2)
print(len(KDV7T2))
