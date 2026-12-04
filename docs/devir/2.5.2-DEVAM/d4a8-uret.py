#!/usr/bin/env python3
# 2.5.2 D4a TUR 8 görev metni — DEVİR YERİ: D4a TUR 7'nin raporu geldi (04.12 ~01:3x UTC; devam ajanı) → D4a TUR 8
# (BM-D4A7-1 = A: bankaya geçmemiş POS tahsilatının yeni yıl açılışı; S-D4A2-1 = A: KDV mahsubu yapılmamış ay devri durdurur — D4c TUR 2'den alındı;
# v2.5.1 zincirinin hacmi (TUR 7 İş 4); BM-K4A-1 (1)'in kalanının yeniden üretimi — kod YOK).
# Kararlar iş listesinden AYNEN (d4a7-uret.py'nin çekim bölümü AYNEN + BM-D4A7-2 + S-D4A2-1 + BM-K4A-1 + S-DKK4A-1) + D4a TUR 7 raporunun §1 / §5 / §11 / §12 / §18 / §19 / §21 / §23.
# Ana oturum, 04.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a8-uret.py   (ÖNCE: etiket t252-d4a8-taban = t252-d4a7-uc; iş listesi D'de BM-D4A7-2)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a7 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a7-uret.py', encoding='utf-8').read()
_son = 'D4A7 = f"""'
assert _d4a7.count(_son) == 1, 'd4a7 çekim bölümü bulunamadı'
exec(_d4a7[:_d4a7.index(_son)])  # d4a6 / d4a5 / … çekimleri + BM_D4A6_1, S_SUR7_2, S_D4A6_2, R6_*, R3_BEK, T4_2C, R4_2C

BM_D4A7_2 = satir('BM-D4A7-2 (D4a TUR 7 raporu', IS2)
S_D4A2_1_K = satir('KULLANICI KARARI 03.12.2026 06:35 UTC — S-D4A2-1 = A', IS2)
BM_K4A_1 = satir('BM-K4A-1 (KİLİT TUR 4a RAPORU', IS2)
S_DKK4A_1_K = satir('KULLANICI KARARI 03.12.2026 14:55 UTC — S-DKK4A-1 = A', IS2)
assert 'D4a TUR 8' in BM_D4A7_2, 'BM-D4A7-2 beklenmedik'

_rap7 = _git_show('t252-d4a7-uc:docs/devir/2.5.2-DEVAM/d4a7-rapor.md')
def _bolum7(bas, son):
    assert _rap7.count(bas) == 1, 'tekil değil: ' + bas
    a = _rap7.index(bas)
    b = _rap7.index(son, a)
    return _rap7[a:b].strip()
R7_1 = _bolum7('## 1. Değişen gözlenebilir davranış', '## 2. ')
R7_5 = _bolum7('## 5. DEVİR NEDEN DURDU', '## 6. ')
R7_11 = _bolum7('## 11. HIZ', '## 12. ')
R7_12 = _bolum7('## 12. BAŞ MİMAR KARARI GEREKİYOR', '## 13. ')
R7_18 = _bolum7('## 18. v2.5.1 ZİNCİRİ', '## 19. ')
R7_19 = _bolum7('## 19. SONRAKİ DEVİR TURUNA', '## 20. ')
R7_21 = _bolum7('## 21. DOĞRULANMADI', '## 22. ')
R7_23 = _bolum7('## 23. BİLİNEN SINIRLAR', '## 24. ')

TABAN = 't252-d4a8-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
_e = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', 't252-d4a7-uc'], capture_output=True, text=True)
assert _e.returncode == 0 and _e.stdout.strip() == UC, 't252-d4a8-taban ≠ t252-d4a7-uc'

D4A8 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 8 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; POS AÇILIŞI + KDV MAHSUBU ÖN DENETİMİ + v2.5.1 ZİNCİRİNİN HACMİ; PARA / DEFTER ÇEKİRDEĞİ; eforun high). Senin TABANIN = D4a TUR 7'nin ucu (TUR 7'nin tabanı = TUR 6'nın ucu = TUR 5'in ucu = çalışma dalı (KİLİT TUR 4a DAHİL) + D4a TUR 2 / 3 / 4 / 5 / 6 / 7). Ana oturum aynı anda D4a TUR 2 + 3 + 4 + 5'in ve ardından TUR 6 + 7'nin AKIŞ'ını (yeniden koşu, hız, tam test, ekran yürüyüşü, dar kontrol) ayrı ağaçta yapıyor; bulgusu sonraki tura girer (sana GÖNDERİLMEZ — ders 46). SENİN TURUN AYRI birleşir (TUR 7'den sonra).

{hazirlik(taban=TABAN, taban_ne=f"t252-d4a7-uc = {UC} (D4a TUR 7'nin yedek dalı ucu; ürün kodunun son hâli 1b8cedd14 — sonraki commit'ler yalnız kanıt / rapor; KİLİT TUR 4b-1, BKT-2, KC-35 + SE2 ve Ç6-ÖN tabanda YOK — ana oturumda birleşmeyi bekliyor)")}
3. Sonra oku: `{DEVAM}/d4a7-rapor.md` (TAMAMI) ve `{DEVAM}/d4a7-tasarim.md`; `{DEVAM}/d4a6-rapor.md` (§1, §8, §11, §13, §18, §20) ve `{DEVAM}/d4a6-tasarim.md`; `{DEVAM}/d4a5-rapor.md` (§2, §5, §16); `{DEVAM}/d4a2-rapor.md` (§13 — S-D4A2-1'in sayıları); TUR 7'nin betikleri `docs/kanit/2026-12-03/d4a7-*/` ve `docs/kanit/2026-12-04/d4a7d-*/` (100 bin veride sınıf tablosu, devirsiz eşdeğerlik, mutasyon, kâhin, tam test, hız — OKU, kendi kopyanla çalıştır); TUR 6'nın v2.5.1 zincir fikstürü ve betiği (`docs/kanit/2026-12-03/d4a6*/`). KOD: `server/lib/devir/*.mjs` (ön izleme / ön denetim `preflight.mjs`, uygulayıcı `apply.mjs`, plan / plan okuyucu, iletiler, kuru koşu değişmezleri), `server/routes/devir.mjs`, `server/lib/bank/pos-commission.mjs` (`salesSql` / `settledSql`), POS komisyonunun büyük defter türetmesi (`server/lib/general-ledger.mjs` ~761–790) ve defter rotası (`server/routes/ledger.mjs:308`) — bu ikisi YALNIZ OKUNUR; KDV mahsubu ve KDV dönemi (`git grep -n "vat_offset\\|kdvMahsup\\|vat-offset" server | head` ile bul), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (programın KENDİ devrini çağırır — ölçüm şartı kancası YOK).

## DOSYA SINIRI
YAZAR: `server/lib/devir/*.mjs` (ön izleme / ön denetim, uygulayıcı, plan, iletiler, kuru koşu değişmezleri — İş 1–2'nin gerektirdiği; Devri Geri Al / Devri Yenile'nin MANTIĞI değişmez, D4c TUR 2'nin); `server/routes/devir.mjs` (YALNIZ ön izleme / ön denetim / kuru koşu yanıtı ve iletiler — Geri Al / Yenile uçlarının mantığı HARİÇ); `server/lib/bank/pos-commission.mjs` (YALNIZ İş 1: devirli dosyada K ve öncesindeki POS satışının komisyon / satış kaleminin yeni yılda yeniden türetilmemesi — devirsiz dosyada sorgunun sonucu bayt bayt AYNI); `server/lib/integrity.mjs` (YALNIZ İş 1'in gerektirdiği devirli-devirsiz değişmezi, gerekirse — devirsiz dosyada sonuç aynen); `server/lib/migrations.mjs` (YALNIZ göç 64, gerekirse; dosyanın sonuna); testler (`test/**`, `test/bagimsiz/**` HARİÇ).
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: İş 1 POS komisyonunun büyük defter türetmesine (`server/lib/general-ledger.mjs`), defter rotasına (`server/routes/ledger.mjs`) ya da açılış hesaplamasına (`server/lib/ledger-opening.mjs`) dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (bu dosyalar TEK BORÇ SIRASI zincirinde; KİLİT TUR 4b-1 ve SE2 aynı dosyalarda değişiklik bekletiyor); neden, hangi satır ve en küçük değişiklik önerisiyle raporla, öbür işlere geç.
GÖÇ NUMARASI: YALNIZ 64 (BM-D4A6-1 (9); 65 ve sonrası Gider Ödemesi'nin). Kullanmazsan raporda yaz; birden fazla göç gerekirse KODLAMA — 'BAŞ MİMAR KARARI GEREKİYOR'. Göç yazarsan: boş veride, TUR 7'nin ucunun ürettiği veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
İSTEMCİ (`client/**`) YAZILMAZ: ön izleme / ön denetim yanıtına eklediğin bilgi D5 ekran turunda gösterilir; bugünkü ekranlarda bozulma olmadığını ekran görüntüsüyle göster (ders 57 — görünüm değişmediyse 'değişmedi' yaz).
BU TURDA DEĞİŞTİRİLMEZ (yalnız OKU): S-SUR7-1 = A'nın kodu (S-SUR7-2 kullanıcıya soruldu, yanıt bekleniyor — `server/lib/obligation-input.mjs`, `server/lib/accounts.mjs`, Excel / Sheets taksit yükleme yolu ve Tahsilat raporları YAZILMAZ; bugünkü davranışı testle KİLİTLEME); faturasız girişli ürünün K değeri (S-D4A6-2 kullanıcıya soruldu — `server/lib/stock-valuation.mjs` ve fiyat geçmişi YAZILMAZ); Dönem Kilidi'nin kilit uçları, kilit kartı yanıtı ve Kural Farkı ileti / ipuçları (`server/routes/ledger.mjs`, `server/lib/ledger-snapshots.mjs` — KİLİT TUR 4b-1 birleşmeyi bekliyor (`git diff t252-k4b1-taban t252-k4b1-uc -- server client`), ileti / ipucunun tek yerden hesaplanması KİLİT 4b-2'nin işi (S-DKK4A-1 = A)); `server/routes/accounts.mjs` ve `server/routes/report-center.mjs`'in BKT-2'nin değiştirdiği satırları; `server/lib/financial-statements.mjs` (Ç6-ÖN); Devri Geri Al / Devri Yenile'nin mantığı ve TUR 6 §21 / TUR 7 §26 maddeleri (D4c TUR 2); KS35-6'nın devirli hâli (KİLİT TUR 4b-2 ile — BM-K4B-0); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <etiket>` — `t252-k4b1-uc`, `t252-bkt2-uc`, `t252-se2-sinama1` (KC-35 + SE2) ve `t252-c6on-uc` için ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan) ve rapora yaz.
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu, KİLİT TUR 4b-2 ve Gider Ödemesi kod turu D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle gösterilir — Mutabakat, Banka › POS, Ana Defter 108 / 653 dahil).
ÇALIŞAN ÖBÜR İŞLER (dokunma): ana oturumun sınama ağaçları ve kopyaları (`/dev/shm/sa-*`, `/dev/shm/d4a2345-*`, `/dev/shm/d4a5-ana*`, `/dev/shm/k4b1-*`, `/dev/shm/bkt2-*`, `/dev/shm/kc35-*`, `/dev/shm/se2-*`, `/dev/shm/d4a67-*`, `/dev/shm/c6on-ana*`), BKT-2 dar kontrol ajanı (`/dev/shm/dk-bkt2-*`, not defterinde `dk-bkt2/`); kendi kopyaların `/dev/shm/d4a8-*` ve not defterinde `{SP}/d4a8/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (ana oturum D4a2345'in hız ölçümlerini bu kilitle yapıyor — sıra beklenir, kilit zorlanmaz). DİSK: `df -h /` boş alan 5 GB'ın altına düşürülmez (şu an ~5,8 GB) — büyük veriyi DİSKE AÇMA, `/dev/shm` kullan (bellektir: kopma ve yenilemede silinir — sonucu hemen commit'le); bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` boş < 2 GB iken yeni 100 bin kopyası açma.

## Kararlar (AYNEN)
D4a TUR 7 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR 8'İN KAPSAMI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı (1) ve (2)'de): {BM_D4A7_2}
S-D4A2-1 — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — kodu bu turda; (3)'teki 'D4c TUR 2' yönlendirmesi BM-D4A7-2 (2) ile D4a TUR 8'e alındı, kural ve kabul AYNEN): {S_D4A2_1_K}
KİLİT TUR 4a — DEVİR ÖN DENETİMİ BULGUSU (2.5.2 iş listesi D, AYNEN — bu turda YALNIZ YENİDEN ÜRETİM, kod YOK (BM-D4A7-2 (2)); 'D4c TUR 2' yönlendirmesi aynen sürer): {BM_K4A_1}
KİLİT FREN SORUSU — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — bilgi: kilit ileti / ipucu tek yer işlevi KİLİT 4b-2'nin; sen DOKUNMAZSIN): {S_DKK4A_1_K}
KULLANICIYA SORULAN İKİ SORU (2.5.2 iş listesi C, AYNEN — YALNIZ BİLGİ: yanıta kadar KOD YOK, bugünkü davranış korunur; yanıt sana GÖNDERİLMEZ, sonraki devir turuna girer):
{S_SUR7_2}
{S_D4A6_2}
D4a TUR 6 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi; (4) (i) v2.5.1 zinciri bu turun İş 3'ü, (9) göç numarası): {BM_D4A6_1}
D4a TUR 5 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi): {BM_D4A5_1}
STOK DEĞERİ — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — TUR 6'da kodlandı; bilgi): {S_D4A4_K}
D4a TUR 4 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN): {BM_D4A4_1}
D4a TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN): {BM_D4A3_1}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN — S-D4B2-1 = A 108.00 açılış rolünün kuralı; 108.NN onun eşi): {BM_SORU1}
S-SUR7-1 — D4a TUR 3 GÖREV METNİNDEKİ DİKKAT (AYNEN; bilgi — bu turda kod YOK): {SUR7_DIKKAT}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN): {BM_K4A_2}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–7'nin görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
D4a TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4A2_1}
D4a TUR 2'NİN ANA OTURUM TAM TESTİ (2.5.2 iş listesi D, AYNEN — bilgi ve gerileme koruması için): {BM_D4A2_AK2}
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır). İş 1 'Bankaya Geçmemiş POS Tahsilatı Var' durma nedenini KALDIRIYORSA kaldırılan cümle ve artık durmayan senaryo rapora AYNEN; İş 2'nin KDV mahsubu cümlesi S-D4A2-1 kararındaki (2) ile AYNI dilde.

D4a TUR 7 RAPORU — DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (AYNEN; bilgi — senin tabanın bu):
{R7_1}

{R7_5}

{R7_12}

{R7_18}

{R7_19}

{R7_21}

{R7_23}

{R7_11}

## İşler (SIRA ÖNEMLİ: 0 → 1 → 2 → 3, sonra kanıt 4 → 7; zaman yetmezse 3 sonraki devir turuna yazılır, ama 0–2 ve kanıtı (4–7) MUTLAKA biter)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a8-tasarim.md`): (a) TUR 7 §12'nin küçük POS senaryosunu (01.12 POS 400 bankaya geçti; 30.12 800 TL satış, komisyon 20 TL, valör 04.01) TABANINDA koş: ön izleme 'Bankaya Geçmemiş POS Tahsilatı Var' ile DURUR — cümleyi AYNEN yaz; aynı senaryoyu DEVİRSİZ dosyada yürüt (04.01 banka geçişi) ve 108.NN / 102.NN / 653 / Banka › POS bekleyen sayılarını yaz (devirli dosyanın hedefi bunlar); komisyon kaleminin yeni yılda nerede yeniden türetildiğini koddan göster (dosya / işlev / sorgu satırı); valörü K'den ÖNCE olan, valörü tam K günü olan, K'de satılıp iade edilen, iki POS hesabı / iki banka, komisyonu sıfır, taksitli POS satışı (varsa) alt durumlarını listele. (b) S-D4A2-1: ana oturumun ölçüm senaryosunu (Aralık satış KDV 400 / alış KDV 800, Aralık tarihli Ocak dönemli alış 60, Ocak satış 140) TABANINDA koş: bugün mahsupsuz Aralık'ta devir ne yapıyor (durmuyorsa devirli ↔ devirsiz KDV Özeti / KDV Mahsubu sayıları), KDV dönemi ve mahsup kaydının nerede tutulduğu (dosya / tablo). (c) BM-K4A-1 (1): TUR 7'nin BM-K2-1 değişikliğinden sonra (Ters Kaydet adımı yalnız kilidi engelleyen fiş için) bulgunun iki alt durumu hâlâ var mı — fiş K−1'i ya da öncesini düzeltiyorsa devir gereksiz duruyor mu; kilit fişin tarihinden ilerideyse ileti çıkışsız mı — iki TZ yeniden üret, cümleleri AYNEN yaz; KOD YOK. (d) nasıl bozulur listesi (sıra değiştir, ad / kod değiştir — POS hesabı adı / banka adı, sil + aynı adla yeniden aç, eski sürümden gelen veri (v2.5.1), yarıda kesilen devir, yedekten geri yükleme, Devri Geri Al → yeniden devir, devirli ↔ devirsiz, iki şirket, gece yarısı İstanbul ↔ UTC, K günü / K+1 günü kayıt, Ocak'ta K öncesi POS satışının iadesi).
1. POS AÇILIŞI (BM-D4A7-1 = A — BM-D4A7-2 (1)): K+1 açılışında bankaya geçmemiş POS tutarı 108.NN'ye borç (karşı hesap açılış rolü — S-D4B2-1 = A'nın 108.00 kuralının 108.NN eşi); devirli dosyada K ve öncesindeki satışın komisyon / satış kalemi yeni yılda YENİDEN TÜRETİLMEZ; banka geçişi (04.01) aynen 108.NN'yi sıfırlar; ön izlemenin 'Bankaya Geçmemiş POS Tahsilatı Var' durması bu durumda KALKAR (kararların söylemediği alt durum — ör. K'de satılıp Ocak'ta iade — kalırsa o alt durum için durma KALIR ve 'KULLANICIYA SORULMALI', iki seçenek + öneri + örnek sayılar). KABUL: devirli = devirsiz iki TZ — Banka › POS bekleyen (K+1: 780,00 → 04.01: 0), Ana Defter 108.NN / 102.NN / 653 (Ocak'ta 653'e yeni komisyon YOK; komisyon arşivde Aralık'ta 20,00), Mutabakat yeni yıl yeşil, cari / Vade Takip etkilenmez; devirsiz dosyada POS sorgusunun sonucu ve bütün banka / defter okumaları eski = yeni (bayt bayt, zaman alanları hariç); muhasebe sürücüsünün POS senaryolarında (s23, s72, rastgele-7) devir yine uygulanır (TUR 7'de 409 ile duruyordu — red farkı 10'dan geri iner; sayılar rapora).
2. KDV MAHSUBU ÖN DENETİMİ (S-D4A2-1 = A — kural, cümle ve kabul kararda AYNEN): K ve öncesinde dönemi kapanmış, mahsup edilmemiş KDV bakiyesi olan her ay devri ön denetimde DURDURUR; Aralık tarihli Ocak dönemli belge durdurma nedeni DEĞİL; cümle kararın (2)'si; birden çok ay birlikte; Devir Raporu'nda da. KABUL kararın (3)'ü (mahsupsuzken DURUR iki TZ; Aralık mahsubundan sonra devir sürer, devirli = devirsiz: Ocak önceki dönemden devreden 400, sonraki döneme devreden 320; eski kod kırmızısı; mutant). M02 mutantı (KDV açılışının dönem boyutu) bu turun mutasyon listesinde yeniden denenir (kararın (4)'ü). Muhasebe sürücüsü / kâhin senaryolarında KDV mahsubu yapılmamış ayı olan devirli senaryolar artık durur — hangileri, sayılarıyla rapora (kâhinin sonraki bakımına girdi; kâhin DEĞİŞMEZ).
3. v2.5.1 ZİNCİRİNİN HACMİ (TUR 7 İş 4 — BM-D4A6-1 (4) (i); TUR 7 §18 / §19-1): TUR 6'nın v2.5.1 zincir fikstürü (ayrı `git worktree add --detach` kopyası, etiket v2.5.1; ders 17, 23, 54 — `GIT_DIR` / `GIT_WORK_TREE` VERİLMEZ) İKİ ŞİRKET ve 12+ ay hacimle (her şirkette cari, taksit kartı, Excel'den yüklenmiş kart, fatura, evrak, banka / POS (Aralık sonu POS satışı dahil — İş 1), şüpheli, stok, kayıt tahsilatı, KDV mahsubu yapılmış aylar (İş 2); binlerce satır) → bu turun koduyla göç → devir (kuru ve takaslı) her şirkette → devirli = devirsiz; bir şirketin devri öbürünün sayısını değiştirmez. VERİ /dev/shm'de üretilir (disk 5 GB sınırı); üretim betiği, satır sayıları ve sonuç tabloları HEMEN commit (BM-YEDEK-1); veri yeniden üretilebilir olmalı (tohum + komut). ZAMAN YETMEZSE sonraki devir turuna — neden ve kalan adım rapora.
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
4. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; fark satırları birebir mi (TUR 7 §14'ün yöntemi), değişen her satırın nedeni karar numarasıyla (kâhinin sonraki bakımına girdi listesi ayrı — POS bekleyen beklentisi ve KDV mahsubu durdurması dahil).
5. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — ön izleme / kuru koşu / takaslı devir, POS sorgusunun ve defter rotasının devirsiz ve devirli okuması (Banka › POS, Ana Defter 108 / 653), Mutabakat (devirsiz ve yeni yıl); "olay döngüsü en çok" ayrıca. Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan ölçümü 'DOĞRULANMADI' yaz + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra — UTC'de eski önce, İstanbul'da yeni önce; TUR 7'nin hız betiği (`{SP}/d4a7/betik/hiz-d.sh`, kopyası `docs/kanit/2026-12-04/d4a7d-hiz/`) başlangıç. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
6. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada) — POS açılışı yazılmazsa, K öncesi komisyon yeniden türetilirse, KDV durdurması kaldırılırsa, Aralık tarihli Ocak dönemli belge durdurursa testler yakalamalı; M02 yeniden; yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
7. TAM `npm test` (ders 41; bu turda ortak kurallardaki 'Tam `npm test` YOK' cümlesinin YERİNE bu madde geçer — POS komisyon sorgusu bankanın ortak katmanıdır): bitişte BİR KEZ, DÖRT PARÇA (TUR 7 §15'in yöntemi: package.json "test" ile AYNI küme, sıralı dosya listesinin dörtte biri her parça, `--test-concurrency=1`, her parça ≤ ~30 dk, UTC); her kırmızının tabanda da olup olmadığı ve nedeni tabloda; kırmızıyı düzelttiysen o dosyalar SON kodda iki TZ yeniden koşulur.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a8-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez: değişen her okuma yolunun yanıtı (Mutabakat, Banka › POS, Ana Defter DAHİL) 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç) — TUR 7 §10'un yöntemi. 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ) — TUR 7'deki gibi kalır (100 bin veride KDV mahsubu yapılmamış ay varsa İş 2'den sonra devir DURUR — o zaman veriyi değiştirmeden önce durma cümlesini AYNEN yaz, sonra kopyada mahsubu yapıp devri sürdür; ikisi de rapora).
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce (04.12 00:13'te kapsayıcı yenilendi — TUR 7'nin ilk ajanı kesildi; kayıp yalnız /dev/shm'deki kopyalardı).
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş.

{KURALLAR_KULLANICI}
{kurallar('d4a8', taban=TABAN)}
{rapor()}
Rapora AYRICA: POS TABLOSU (alt durum · tabanda · bu turda · devirli = devirsiz sayıları: Banka › POS bekleyen, 108.NN, 102.NN, 653 · test); KDV TABLOSU (ay · Hesaplanan / İndirilecek · mahsup var mı · ön denetim · cümle AYNEN); BM-K4A-1 (1) YENİDEN ÜRETİM (iki alt durum · bugün ne oluyor · cümle AYNEN · KİLİT 4b-2'den sonra ne gerekir); 100 BİN SINIF TABLOSU (değişmez / sınıf · taban · bu tur UTC · bu tur İstanbul · kök neden); devirsiz eşdeğerlik tablosu (okuma yolu · eski = yeni; Mutabakat, Banka › POS, Ana Defter dahil); GÖÇ (64 kullanıldıysa ayrıntısı; kullanılmadıysa 'kullanılmadı'); v2.5.1 ZİNCİRİ (şirket · ay · satır sayıları · devirli = devirsiz · tohum + komut); muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; TAM TEST parça tablosu; DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden — programın cümlesiyle AYNEN); KURU BİRLEŞİM sonucu (dört etiket); 'SONRAKİ DEVİR TURUNA' listesi (yetişmeyen maddeler dahil); D4c TUR 2'nin ve D5'in görev metnine girmesi gerekenler (TUR 7 §26 / §27'ye EK olanlar).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4a8-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A8)
    print('yazıldı', yol, len(D4A8))
