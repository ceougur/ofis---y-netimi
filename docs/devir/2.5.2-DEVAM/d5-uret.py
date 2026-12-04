#!/usr/bin/env python3
# 2.5.2 D5 TUR 1 görev metni — DEVİR YERİ'nin İKİNCİ ajanı (kullanıcı 04.12.2026 17:24 UTC: "birbirine dokunmayan devir adımlarına diğer ajanları verebilirsin";
# iş listesi D BM-SORU-11 + BM-D5-0): Yıl Sonu Devri EKRANI (sihirbaz + işlem + sonuç), arşiv görünümü, 'bu dönem arşivde' notu, Devri Geri Al ekranı,
# evrak kartında arşiv künyesi, Devir Raporu ekranı. YALNIZ İSTEMCİ + testler — D4a TUR 12 (sunucu) ile paralel; dosyaları ayrık.
# Kararlar iş listelerinden AYNEN (d4a12-uret.py'nin çekim bölümü AYNEN kullanılır). Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d5-uret.py   (ÖNCE: etiket t252-d5-taban = t252-a611-sinama1; iş listesi D'de BM-D5-0)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a12 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a12-uret.py', encoding='utf-8').read()
_son = 'D4A12 = f"""'
assert _d4a12.count(_son) == 1, 'd4a12 çekim bölümü bulunamadı'
exec(_d4a12[:_d4a12.index(_son)])  # ortak.py + 2.5.1 / 2.5.2 çekimleri: NEDEN, K_KD, YER_252, WA_252, PD, UZMAN, UZ_EKSIK, BM_D4A* …, satir, IS2

def parca(metin, no, ad):
    """'(no) ' ile başlayan alt maddeyi bir sonrakine '(no+1) ' kadar AYNEN döndürür."""
    bas = metin.find(f'({no}) ')
    assert bas >= 0, f'{ad}: ({no}) yok'
    son = metin.find(f'({no + 1}) ', bas)
    return metin[bas:son if son > 0 else len(metin)].strip()

BM_SORU11 = satir('BM-SORU-11 (', IS2)
BM_D5_0 = satir('BM-D5-0 (', IS2)
assert 'en az 1 ajan' in BM_SORU11 and 'D5 TUR 1' in BM_D5_0 and 'D5 TUR 2' in BM_D5_0, 'karar satırı beklenmedik'
P_A10 = parca(BM_D4A10_1, 7, 'BM-D4A10-1')
P_A11 = parca(BM_D4A11_1, 6, 'BM-D4A11-1')
P_A6 = parca(BM_D4A6_1, 1, 'BM-D4A6-1')
P_A7 = parca(BM_D4A7_2, 8, 'BM-D4A7-2')
P_A9 = parca(BM_D4A9_5, 1, 'BM-D4A9-5')
P_A2 = parca(BM_D4A2_1, 2, 'BM-D4A2-1')
P_S3 = parca(BM_SORU3, 2, 'BM-SORU-3')
P_A5 = parca(BM_D4A5_1, 2, 'BM-D4A5-1')
assert 'D5' in P_A10 and 'D5' in P_A11 and 'Arşiv 2026' in P_A6 and 'D5' in P_A7 and 'Arşivi Aç' in P_A9, 'alt madde beklenmedik'
assert ('Kapatılacak Fatura' in P_A2 or 'Mahsup Et' in P_A2) and 'Dönem Kilidi' in P_S3 and 'D5' in P_A5, 'alt madde beklenmedik (2)'
assert 'B8' in BM_DKD4A2345 and 'A' in S_D4A6_2, 'B8 / S-D4A6-2 yok'

TABAN = 't252-d5-taban'

def _rbolum(dosya, baslik):
    """Taban etiketindeki rapor dosyasından '## <baslik>' bölümünü bir sonraki '## ' başlığına kadar AYNEN döndürür."""
    r = subprocess.run(['git', '-C', ANA, 'show', f'{TABAN}:{DEVAM}/{dosya}'], capture_output=True, text=True)
    assert r.returncode == 0, 'okunamadı: ' + dosya
    satirlar = r.stdout.split('\n')
    bas = [i for i, l in enumerate(satirlar) if l.startswith('## ' + baslik)]
    assert len(bas) == 1, f'{dosya}: {baslik} tekil değil ({len(bas)})'
    son = next((j for j in range(bas[0] + 1, len(satirlar)) if satirlar[j].startswith('## ')), len(satirlar))
    return '\n'.join(satirlar[bas[0]:son]).strip()

RAPOR_D5 = '\n\n'.join(f'[{d}]\n' + _rbolum(d, b) for d, b in [
    ('d4a2-rapor.md', "18. D5'E"), ('d4a7-rapor.md', '27. '), ('d4a8-rapor.md', '23. '), ('d4a9-rapor.md', '16. '),
    ('d4a10-rapor.md', '18. '), ('d4a11-rapor.md', '13. '), ('d4a11-rapor.md', '19. '), ('d4c1-rapor.md', '16. '), ('d4c1-rapor.md', '22. ')])
assert RAPOR_D5.count('D5') >= 8, 'rapor bölümleri beklenmedik'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()

BASLATMA5 = {
    'ortam': "ORTAM (ana oturum, başlatma anı): disk boş ~6,5 GB, bellek ~5 GB kullanılabilir, yük ~1,3 / 4 çekirdek. Disk DAR — /dev/shm'de yalnız etiketten yeniden kurulabilen kopya; büyük veriyi gerekmedikçe üretme, işin bitince kendi kopyalarını TAM yoluyla sil.",
    'calisan': "ÇALIŞAN ÖBÜR AJAN: D4a TUR 12 (devir yerinin birinci ajanı; yedek dalı claude/ajan-252-d4a12) — YAZDIĞI dosyalar: `server/app.mjs` (sıfırlama), `server/routes/accounts.mjs`, `server/routes/cheques.mjs` (kart notu dalı), `server/lib/bank/money-lines.mjs`, `server/lib/devir/*.mjs`, `server/routes/devir.mjs`, `server/lib/plan-reader*` / `plan*.mjs`, `server/lib/general-ledger.mjs`, `server/routes/ledger.mjs`, `server/lib/accounts.mjs`, `server/lib/pos-commission.mjs`, `server/routes/tax.mjs`, `server/lib/permissions.mjs`, `server/lib/insight/receivable-aging.mjs`, göç 64, İSTEMCİDE YALNIZ `client/assets/hof-tax.js` ve gerekirse `client/assets/hof-ui.css`. ANA OTURUM (dokunma): `/dev/shm/ana-a611*`, `/dev/shm/ana-ci3*`, `/dev/shm/dy3-sin`, `/dev/shm/d4a12-*`; not defterinde `ana-kabul/`, `ana-a611/`, `ana-ci3/`, `ana-dy3/`, `k252-*/`, `d4a12/`.",
}

D5 = f"""Sen DestekOfis projesinde 2.5.2'nin D5 TUR 1 kod ajanısın (DEVİR YERİ'nin İKİNCİ ajanı — kullanıcı 04.12.2026 17:24 UTC: "birbirine dokunmayan devir adımlarına diğer ajanları verebilirsin"; eforun high). Durum: devrin bütün sunucu tarafı (saf hesap D3, devirli dosyanın kuralları D4a TUR 1–11, kopyada üret → doğrula → takas D4b, Devri Geri Al D4c TUR 1) senin TABANINDA; KULLANICININ GÖRDÜĞÜ HİÇBİR DEVİR EKRANI YOK — bütün uçlar yalnız yönetici API'si ("ekran YOK — D5"). Senin işin bu ekranlar: (1) Ayarlar › Yıl Sonu Devri (durum + beş adımlı sihirbaz + işlem + sonuç); (2) ARŞİV GÖRÜNÜMÜ (şirket seçicide arşiv satırı, salt okunur kip); (3) dönemi arşive düşen raporlarda 'bu dönem arşivde' notu + Arşivi Aç; (4) Devri Geri Al ekranı; (5) evrak kartında arşiv künyesi; (6) Devir Raporu ekranı; (7) uçtan uca senaryo (insan hızı + klavye). YALNIZ İSTEMCİ + testler: sunucuya YAZMAZSIN (aynı anda D4a TUR 12 sunucuda çalışıyor). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne=f"{UC} = t252-a611-sinama1 — D4a TUR 6–11'in birleşim ağacı + çalışma dalı (ana oturumun sınadığı, birleşmek üzere olan hâl; devir uçlarının en son hâli)")}
3. Sonra oku (kendi ağacında): `docs/devir/DEVIR-PLANI.md` (başındaki 2.5.1 OKUMA NOTU, §1 'Kullanıcı gözüyle akış' TAMAMI, §2.1–§2.3 arşiv, G5, G8 arşiv örneği, G14, §6 tablosunun D5 satırı ve e2e maddesi), `docs/devir/D3-D4-TASARIM.md` (§4.7 Geri Al, §4.10, §6.1 D5 satırı), `docs/devir/D2-ALTYAPI-TASARIM.md` (§3–§5 arşiv açılışı / yazma yasağı / şema uyarısı), `{DEVAM}/d4b1-tasarim.md` ve `{DEVAM}/d4b2-tasarim.md` (§1 Uçlar — kuru koşu ve takaslı devir, iş durumu, 001'de yeniden başlatma), `{DEVAM}/d4c1-tasarim.md` (Geri Al uçları ve aşamaları) ve `{DEVAM}/d4c1-rapor.md` (§0, §10 uyarı başlıkları, §16 'D5'E', §22), D3 ileti kataloğu (`docs/devir/2.5.1-DEVAM/d3t5-iletiler.md`, `d3t6-iletiler.md` — DEVİR NEDEN DURDU'nun dört alanı), D5 maddeleri olan rapor bölümleri: `{DEVAM}/d4a2-rapor.md` §18, `d4a7-rapor.md` §27, `d4a8-rapor.md` §23, `d4a9-rapor.md` §16, `d4a10-rapor.md` §18, `d4a11-rapor.md` §13 ve §19, `d4a6-rapor.md` §8-1 (evrak künyesi). Kod (YALNIZ OKU): `server/routes/devir.mjs` (uçların istek / yanıt biçimi), `server/lib/devir/iletiler.mjs` (`DEVIR_TARGETS`, dört alanlı ileti), `server/lib/devir/report.mjs` (Devir Raporu satırları), `server/lib/devir/archive-open.mjs`, `server/lib/devir/maintenance.mjs` (503 'Devir yapılıyor', bakım kapısı), `server/app.mjs` (`?hofArchive=` arşiv örneği, 403 archive-read-only, 409 archive-changed), `server/lib/companies.mjs` (şirket listesinde `archives`). İstemci: `client/assets/hof-core.js` (`?hofCompany=` ekleyen API sarıcısı), `client/admin.html` + `client/assets/admin.js` (Ayarlar; Şirket Verisini Sıfırla'nın onay düzeni — onay kutusu şirket koduyla dolu gelir), `client/assets/hof-devir-yedekleri.js`, `client/assets/hof-companies.js`, `client/assets/hof-cheques.js`, rapor ekranları (`hof-overview.js`, `hof-report-center.js`, `hof-reports.js`, `hof-accounts.js` ekstre). Kâhin MODEL dosyaları ve `test/bagimsiz/**` OKUNMAZ / YAZILMAZ.

## DOSYA SINIRI
YAZAR (yalnız istemci + test + kendi belgen): YENİ `client/assets/hof-devir.js` (sihirbaz, işlem, sonuç, Geri Al ekranı; ad tasarım notunda gerekçeyle değişebilir), YENİ `client/assets/hof-devir.css` (bu işin bütün stili — ortak stil dosyası `client/assets/hof-ui.css`'e YAZMA: D4a TUR 12 gerekirse oraya yazıyor; birleşim çakışmasın), `client/admin.html` ve `client/index.html` (yalnız yeni dosyaların bağlantı satırları ve Yıl Sonu Devri bölümünün yeri), `client/assets/admin.js` (yalnız Yıl Sonu Devri bölümünün girişi), `client/assets/hof-core.js` (arşiv kipi: isteklere `hofArchive` eklenmesi, salt okunur bayrağı, 403 archive-read-only / 409 archive-changed / 503 bakım yanıtlarının Türkçe gösterimi — mevcut davranışı DEĞİŞTİRMEDEN, yalnız arşiv kipinde), `client/assets/hof-companies.js` / `hof-workspace.js` / `hof-boot.js` (şirket seçicide arşiv satırı, arşiv şeridi, arşivden çıkış), `client/assets/hof-devir-yedekleri.js` (Yıl Sonu Devri'ne bağlantı), `client/assets/hof-cheques.js` (yalnız arşiv künyesi gösterimi), rapor ekranları `hof-overview.js`, `hof-report-center.js`, `hof-reports.js`, `hof-accounts.js` (YALNIZ ortak bir yardımcıyla 'bu dönem arşivde' notu + Arşivi Aç; başka davranış değişmez), YENİ testler `test/devir-d5-*` ve `test/e2e/senaryo-d5-*.mjs`, YENİ belgeler `{DEVAM}/d5-tasarim.md` ve `{DEVAM}/d5-rapor.md`.
YAZILMAZ: `server/**` (BÜTÜNÜYLE — D4a TUR 12 ve D4c TUR 2'nin), `client/assets/hof-tax.js` (TUR 12'nin İş 3'ü; KDV Özeti'ndeki not / uyarı D5 TUR 2'de), `client/assets/hof-ui.css`, göçler, `test/bagimsiz/**`, `.github/**`, `package.json`, `tools/**`, kılavuz (`client/kilavuz/**`, `docs/kilavuz/**`). Bir ekran sunucuda olmayan bir alan / uç gerektiriyorsa KODLAMA — raporun 'D4c TUR 2'YE' başlığına (uç + alan + gerekçe + ekranın o alan gelince ne göstereceği); ekranda o parça ya hiç görünmez ya da sunucunun bugün verdiğiyle sınırlı kalır (UYDURMA veri yok).
{BASLATMA5['calisan']}
{BASLATMA5['ortam']}
BİRLEŞİM: senin dalın ancak D4a TUR 6–12 ve D4c TUR 2 çalışma dalına girdikten SONRA birleşir (aşağıdaki BM-D5-0 (3)) — sunucunun nedenleri ve alanları o arada çoğalabilir: ekran nedenleri ve alanları GENEL biçimde gösterir (neden kodlarının listesine bağlanma; dört alan + Nereye her neden için aynı bileşenle). Raporda kuru birleşim: `git merge-tree --write-tree claude/epic-thompson-w0lc2l HEAD` ve `git merge-tree --write-tree t252-d4a12-taban HEAD` sonucu (çakışma varsa dosya adlarıyla).

## Kararlar (AYNEN)
D5'İN KAPSAM KARARI (2.5.2, AYNEN): {BM_D5_0}
KAPSAM (kullanıcı, AYNEN): {BM_SORU11}
{YER_252}
DEVİR NEDEN DURDU (kullanıcı kararı, AYNEN — ekranın EN ÖNEMLİ kuralı: nedenlerin hepsi birlikte, dört alanla, iç kod / İngilizce YOK): {NEDEN}
WHATSAPP DEVİRDE (2.5.2, AYNEN): {WA_252}
P-D BAŞ MİMAR KARARLARI (AYNEN): {PD}
{K_UZ1}
UZMAN GÖRÜŞÜ (kullanıcının sorusu, AYNEN): {UZMAN}
ONDAN ÇIKAN BAŞ MİMAR KARARLARI (AYNEN — Devir Raporu başlığı ve onay ekranındaki şirket / kaynak dönem / hedef dönem bilgisi buradan): {UZ_EKSIK}
TAKASLI DEVİR KULLANICIYA AÇILMADAN KAPANACAKLAR (BM-D4A5-1, AYNEN): {P_A5}
D4b TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN): {BM_D4B2}
EVRAK KÜNYESİ (BM-D4A6-1, AYNEN): {P_A6}
D4a TUR 7 (BM-D4A7-2, AYNEN): {P_A7}
ARŞİV İPUCU (BM-DKD4A2345 — B5 / B8 maddeleri; AYNEN): {BM_DKD4A2345}
ARŞİV NOTU (BM-D4A9-5, AYNEN): {P_A9}
D4a TUR 10 (BM-D4A10-1, AYNEN): {P_A10}
D4a TUR 11 (BM-D4A11-1, AYNEN): {P_A11}
D5 TUR 2'YE BIRAKILAN SEÇİCİ (BM-D4A2-1, AYNEN — bu turda YAPMA): {P_A2}
STOK FİYATI SORUSU (AYNEN — A: ekrana birim fiyat adımı EKLENMEZ): {S_D4A6_2}
KILAVUZ HAP BİLGİSİ (BM-SORU-3, AYNEN): {P_S3}
ÖNCEKİ TURLARIN D5 MADDELERİ (BM-D4A7-2 (8), BM-D4A9-4 (6), BM-D4A10-1 (7), BM-D4A11-1 (6) gereği raporlardan AYNEN; 'D4c TUR 2' maddeleri senin değil — yalnız bilgi):
{RAPOR_D5}
KALICI ÜRÜN KARARLARI (anayasadan; ekranda AYNEN uygulanır): pasif düğmenin nedeni görünür yazıdır; Şirket Verisini Sıfırla düzeni (önce zorunlu yedek, onay kutusu şirket koduyla dolu gelir); yazım düzeni (pencere / düğme / sekme / sütun / seçenek adlarında her sözcüğün ilk harfi büyük, bağlaçlar küçük, cümleler cümle düzeninde); raporlarda ekran = PDF = Excel; en çok 2 şirket — arşiv şirket SAYILMAZ, şirket seçicide ayrı satır olarak görünür ("001 · Firma · 2026 (Arşiv)").

## İşler
0. TASARIM NOTU + NASIL BOZULUR listesi (koddan ÖNCE, commit; `{DEVAM}/d5-tasarim.md`): ekran haritası (bölüm, adım, düğme, hangi uç, hangi alan), her adımın durumları (yükleniyor / boş / engel var / uyarı var / hata / ağ koptu), iş kimliğiyle sayfa yenilemede İŞE YENİDEN BAĞLANMA (devir ya da Geri Al sürerken sekme kapanıp açılırsa), iki yönetici aynı anda, yönetici olmayan kullanıcı (bölüm görünmez, uç 403), 002 ↔ 001 (001'de takas ve Geri Al programı yeniden başlatır — bekleyiş ve yeniden bağlanma), devir sürerken öbür kullanıcının 503 'Devir yapılıyor' görünümü, arşiv kipinde yazma denemesi (403), değişmiş arşiv (409) ve daha yeni sürümün arşivi (şema uyarısı), uzun iletiler (`tamListe` / 'Ayrıntı:' binlerce karakter), birden çok neden, Nereye bağlantısının hedefi (`DEVIR_TARGETS` anahtarları — ör. `tax:vat-offset` → KDV Mahsup Fişi penceresi; hedef ekranı açan mevcut istemci işlevine bağlan, hedef dosyasını DEĞİŞTİRMEDEN; açamıyorsan hedef adını yazı olarak göster ve raporda 'D5 TUR 2'YE'), klavye (Tab sırası, Enter / Esc), dar ekran. Planın bir adımı sunucuda YOKSA (ör. Seçenekler adımındaki bir seçenek) uydurma: ekranda yalnız sunucunun desteklediği; raporda 'BAŞ MİMAR KARARI GEREKİYOR' (plan satırı + uçta ne var).
1. AYARLAR › YIL SONU DEVRİ (yalnız `system.manage`): durum kutusu (son devir: yıl, kesim, tarih; arşivler ve durumları — doğrulandı / değişmiş / göç bekliyor; Devir Yedekleri'ne bağlantı; son Geri Al), 'Devri Başlat' ile SİHİRBAZ: 1 Başlangıç (Oluşturulacak Çalışma Yılı, Devir İçin Son İşlem Tarihi — yalnız geçmiş yıl sonu; bilgi cümlesi planın §1 metniyle), 2 Ön Denetim (DURDURUR varsa İleri PASİF + nedeni görünür yazı; nedenlerin HEPSİ birlikte, her biri dört alan + Nereye bağlantısı; UYARIR'lar ayrı bölümde; 'Yeniden Denetle'), 3 Seçenekler (sunucunun desteklediği kadar; stok değeri bilgi olarak), 4 Ön İzleme (aktarılacak sayılar + tutarlar + kesimden sonra yeni yıla taşınacak hareket sayısı; Devir Raporu ön izlemesi ekranda + PDF + Excel uçlarından), 5 Onay (zorunlu yedek bilgisi; şirket, kaynak dönem, hedef dönem açıkça; onay kutusu şirket koduyla dolu gelir; 'Devri Başlat'), İŞLEM (aşamalı ilerleme; iş durumu ucu yoklanır — yoklama aralığı makul, sekme görünmezken seyrelir; 001'de yeniden başlatma bekleyişi), SONUÇ (Devir Raporu ekranda + PDF + Excel; durduysa nedenler dört alanla ve 'Verileriniz değişmedi' güvencesi sunucudan geldiği gibi; başarıda yeni yıla geç / arşivi aç). Kuru koşu ucu (`uygula-dene`) ile takaslı uç (`uygula`) arasındaki seçimi d4b1 / d4b2 tasarımına göre yap (öneri: Ön İzleme'de 'Denetle' = kuru koşu, Onay'da 'Devri Başlat' = takaslı uç) — tasarım notunda gerekçe.
2. ARŞİV GÖRÜNÜMÜ: şirket seçicide her şirketin arşivleri ayrı satır ("<kod> · <ad> · <yıl> (Arşiv)"); seçilince istemci bütün isteklere `hofArchive=<yıl>` ekler; üstte görünür salt okunur şeridi ("<yıl> arşivi — yalnız görüntüleme" + çalışma yılına dön); kaydet / düzenle / sil / yeni düğmeleri arşivde görünmez ya da pasif + nedeni görünür yazı; yine de bir yazma isteği 403 dönerse sunucunun cümlesi gösterilir (çıkmaz yok); raporlar, ekstre, belge görüntüleme, PDF / Excel çalışır; değişmiş arşiv / şema uyarısı şeritte. Canlı güncelleme bağlantısı arşiv kipinde sorun çıkarıyorsa kapat ve raporda yaz.
3. 'BU DÖNEM ARŞİVDE' NOTU (BM-DKD4A2345 B8, BM-D4A9-5 (1)): devirli dosyada seçilen dönemin bir kısmı ya da tamamı kesim tarihi ve öncesine düşen raporlarda (Rapor Merkezi raporları, Cari ekstre, Genel Bakış dönem göstergeleri ve devirle anlamı değişen öbür rapor ekranları — liste tasarım notunda `git grep` taramasıyla) TEK ortak yardımcıyla görünür not ("<yıl> yılı <kesim tarihi>'nde devredildi; bu dönemin hareketleri arşivde" gibi, cümle düzeninde) + 'Arşivi Aç' (arşiv kipine o raporla geçer, mümkünse aynı süzgeçlerle). KDV Özeti HARİÇ (D5 TUR 2). Devirsiz dosyada HİÇBİR ekran değişmez (kanıt: devirsiz veride önce / sonra ekran görüntüsü + DOM karşılaştırması).
4. DEVRİ GERİ AL EKRANI: `{DEVAM}/d4c1-rapor.md` §16 'D5'E' AYNEN (ön bilgi penceresi; şirket kodu + "GERİ AL" yazımı + parola + gerekçe; kayıt varsa İKİNCİ onay ve `kayitSayisi`; aşamalı iş durumu; 001'de yeniden başlatma bekleyişi; bakım kapısının okuma reddi dört alanla). Yalnız SON devir geri alınır — ekran bunu cümleyle söyler.
5. EVRAK KÜNYESİ (BM-D4A6-1 (1), d4a7-rapor §27): evrak kartında fatura bağındaki künyeyle aynı biçimde "Arşiv 2026 · <devirsiz fiş no>" ve 'Bankada Tahsilde' etiketinde numara — alan yanıtta varsa; yoksa 'D4c TUR 2'YE'.
6. DEVİR RAPORU EKRANI: başlık ve onay bilgisi UZMAN kararlarına göre; 'Ayrıntı:' (`tamListe`) uzun metin sarılır / kaydırılır (sayfa taşmaz); `onceki-yil-kdv-mahsubu` uyarısı ve S-D4A8-2 = B'nin BİLİNEN FARK cümlesi sunucunun raporunda geldiği gibi gösterilir (rapor metni sunucuda — eksikse 'D4c TUR 2'YE'); ekran = PDF = Excel (PDF / Excel sunucunun ucundan; ekranda gösterdiğin her satırın PDF'te de olduğunu bir örnekte DENE).
7. UÇTAN UCA (DEVIR-PLANI §6 D5 satırı — 'e2e yeşil'): `test/e2e/senaryo-d5-*.mjs` — sıfırdan, ARAYÜZDEN: veri gir (cari, fatura, tahsilat, kasa, en az bir evrak) → Yıl Sonu Devri sihirbazı İNSAN HIZINDA ve KLAVYEYLE (Tab / Enter; ders 12) → ön denetimde en az bir DURDURUR'u ekranda gör, Nereye ile git, gider, geri dön, İleri açılsın → Ön İzleme sayıları (veri tabanından okunan beklenenle — ders 3, 12; DERS 59: veri, kesim tarihi ↔ vade ↔ devir günü karışıklığını ve kaynak ↔ hedef yıl karışıklığını AYIRT EDECEK biçimde seçilir) → Onay → işlem → sonuç → arşivi aç → rapor / ekstre / PDF → yazma düğmesi YOK (ve zorla yazma 403 cümlesi) → çalışma yılına dön → 'bu dönem arşivde' notu → Devri Geri Al (iki onaylı yol) → devirsiz hâle dönüş sayılarla. Takaslı devir için 002 şirketini kullanabilirsin; 001'in yeniden başlatma yolu senaryo düzeneği destekliyorsa ayrıca (desteklemiyorsa DENENMEYEN + neden). Yetkisiz kullanıcı: bölüm görünmez, uç 403. DERS 57: yeni her düğme / kutu / seçici komşusuyla hesaplanmış stil denetimi (yazı ailesi, punto, yükseklik, çerçeve) e2e'de; her adımın ekran görüntüsü alınır ve BAKILIR. DEVİR NEDEN DURDU: ekranda görünen her neden cümlesi raporuna AYNEN (ana oturum okuyacak); iç kod / İngilizce / 'undefined' / boş alan ekranda OLMAZ — e2e bunu da denetler. SÜRÜM NOTU kuralı (kullanıcı 03.12.2026 "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"): en az bir yürüyüş 2.5.1'in GERÇEK koduyla üretilmiş veride (önceki devir turlarının v2.5.1 veri betikleri — `{DEVAM}/d4a10-rapor.md`, `d4a11-rapor.md`'de 'v2.5.1' geçen yerler; eski kod `git worktree add --detach /dev/shm/d5-<kısa>/v251 v2.5.1`; üretmesi uzun veri not defterinde). Koşu ≤ ~30 dk parçalar (TEST BÖLME).
8. KILAVUZ ÖNERİSİ (kılavuza DOKUNMA — son adayda tek seferde, ders 42): devir bölümünün kısa 'nasıl yapılır' metni TEK PARÇA hâlinde raporda: d4c1-rapor §22, d4a11-rapor §19, BM-SORU-3 (2)'nin hap bilgisi ve senin ekranlarının adlarıyla (Ayarlar › Yıl Sonu Devri, arşivi açmak, Devri Geri Al). DİKKAT: D4a TUR 12 (çalışıyor) S-D4A11-1 / -2 / -3 = A'yı kodluyor — K'de bankaya geçmemiş POS satışı devri artık DURDURMAZ (brüt + ters komisyon satırıyla taşınır) ve KDV Mahsup Fişi'ne 'Sırayla Mahsup Et' geliyor; d4a11-rapor §19'un POS ve 'Sırayla Mahsup Et' maddelerini kılavuz metninde '[TUR 12 birleşince yazılır]' diye işaretle (eskimiş cümleyi önerme). Ekran bu iki maddeye kod listesiyle bağlanmadığı için değişiklik gerektirmez.
9. KOMŞULAR (ders 9, 10): değiştirdiğin her istemci dosyasına dokunan e2e'ler (`git grep` ile bul; özellikle şirket seçici, Ayarlar, Rapor Merkezi, Cari ekstre, evrak kartı senaryoları) + kaynak tarayıcılar (ders 58) + `test/e2e/senaryo-211.mjs` (yazım düzeni gezintisi) — iki TZ. Tam `npm test` YOK.

## D5 TUR 2'YE (bu turda YAPMA; raporun 'D5 TUR 2'YE' başlığına girdi ekle)
KDV Özeti'nde arşiv notu ve BİLİNEN FARK cümlesi; Kapatılacak Fatura / Mahsup Et seçicisinde devir kalemleri; Devri Yenile ekranı; bu turda sunucu yüzünden yapılamayanlar.

{KURALLAR_KULLANICI}
{kurallar('d5', taban=TABAN)}
{rapor()}
Rapora AYRICA: EKRAN TABLOSU (ekran / adım · durum · ekran görüntüsü yolu · bakıldı mı · DERS 57 karşılaştırması · klavyeyle denendi mi); NEDEN TABLOSU (ekranda görülen her DEVİR NEDEN DURDU cümlesi AYNEN · hangi veriyle · Nereye nereye götürdü); UÇ TABLOSU (ekranın çağırdığı her uç · hangi adım · yanıt alanları · eksik alan); 'D4c TUR 2'YE' (sunucu ihtiyaçları); 'D5 TUR 2'YE'; KURU BİRLEŞİM sonucu; KILAVUZ METNİ (tek parça); DERS 59 TABLOSU.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d5-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D5)
    print('yazıldı', yol, len(D5))
