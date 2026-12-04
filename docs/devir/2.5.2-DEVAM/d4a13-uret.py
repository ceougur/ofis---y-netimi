#!/usr/bin/env python3
# 2.5.2 D4a TUR 13 görev metni — DEVİR YERİ: D4a TUR 12'nin raporundan sonra (BM-D4A12-1 (2)): O1 (S-DKA611-1 = A — BM-DKA611 ORTA-1, BM-SORU-13) →
# O2 (BM-DKA611 ORTA-2 = TUR 12 raporu §14 (5)) → İş 2 (X — S-D4A11-2 = A) MUTLAKA → İş 3 → İş S → İş V (TUR 12'de yapılmayanlar; zaman yetmezse 3 / S / V TUR 14'e).
# TABAN: t252-d4a13-taban = 7a2b6adc8 = çalışma dalı + TUR 12 ucu + D5 TUR 1 ucu (ana oturumun AKIŞ sınama ağacı).
# Kararlar iş listesinden AYNEN (d4a12-uret.py'nin çekim bölümü AYNEN — o da d4a11'inkini AYNEN çeker; + BM-D4A12-1, BM-DKA611, BM-SORU-13) + TUR 12 raporunun seçilmiş bölümleri.
# Ana oturum, 04.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a13-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a12 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a12-uret.py', encoding='utf-8').read()
_son12 = 'D4A12 = f"""'
assert _d4a12.count(_son12) == 1, 'd4a12 çekim bölümü bulunamadı'
_onek12 = _d4a12[:_d4a12.index(_son12)]
# d4a12'nin öneki ANA'yı yeniden tanımlar ve d4a11'in önekini exec eder (satir, IS2, _git_show, hazirlik, kurallar, rapor, ZINCIR, KARARLAR_D4A2, X_TASARIM, BM_* …);
# _is_x / _is_mahsup / _is_s10 / R11 / Y / S11 buradan gelir. TABAN / UC onun etiketine bakar — aşağıda TUR 13 için yeniden hesaplanır.
exec(_onek12)
assert all(Y[k] == 'A' for k in (1, 2, 3)), f'S-D4A11 yanıtları beklenmedik: {Y}'

BM_D4A12_1 = satir('BM-D4A12-1 (D4a TUR 12 RAPORUNUN OKUMASI', IS2)
BM_DKA611 = satir('BM-DKA611 (D4a TUR 6–11 birleşimi + BM-CI-3 TEK DAR KONTROLÜ BİTTİ', IS2)
BM_SORU13 = satir('BM-SORU-13 (seçim ekranı; para / defter kuralı', IS2)
assert 'TUR 13' in BM_D4A12_1 and 'ORTA-2' in BM_DKA611 and 'S-DKA611-1 = A' in BM_SORU13

TABAN = 't252-d4a13-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
_rap12 = _git_show('t252-d4a12-uc:docs/devir/2.5.2-DEVAM/d4a12-rapor.md')

def _bolum12(anahtar, duzey='## '):
    s = _rap12.split('\n')
    bas = [i for i, x in enumerate(s) if x.startswith(duzey) and anahtar in x]
    assert len(bas) == 1, f'TUR 12 raporunda bölüm tekil değil: {anahtar} ({len(bas)})'
    son = next((j for j in range(bas[0] + 1, len(s)) if s[j].startswith('## ') or (duzey == '### ' and s[j].startswith('### '))), len(s))
    return '\n'.join(s[bas[0]:son]).strip()

R12 = {k: _bolum12(k) for k in ('1. ÖNCE → SONRA', '3. 5a TABLOSU', '11. DEVİR NEDEN DURDU', '13. İŞ 2 (X)', '14. SONRAKİ DEVİR TURUNA', '15. GÖREV METİNLERİNE', '17. KULLANICIYA SORULMALI')}

KD = '/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-dka611'
DK = '/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/dk-a611'

BASLATMA13 = {
    'goc': "64 BOŞ (TUR 6–12 ve KİLİT 4b-2 kullanmıyor — tabanda en büyük göç 63) — yalnız İş S'nin işi için SENİN; birden fazla göç gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR' (65 ve sonrası Gider Ödemesi'nin — sonraki sürüm)",
    'kuru_hedefler': "`claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l` — o anki uç; arada ana oturumun TUR 12 + D5 birleşimi ve KİLİT 4b-2 birleşimi gelmiş olabilir) ve `origin/claude/ajan-252-kilit4b2` (çalışan KİLİT 4b-2'nin yedek dalı — `git fetch origin claude/ajan-252-kilit4b2`; yoksa 'gönderim yok' yaz; yalnız çakışma bilgisi)",
    'calisan': "KİLİT TUR 4b-2 ajanı (ağaç `.claude/worktrees/agent-a1c57e0beedb558c7` — yalnız OKU; yazdığı dosyalar: `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/lib/ledger-snapshots.mjs`, `server/routes/ledger.mjs`'in Dönem Kilidi ve Kural Farkı Düzeltme ön izlemesi blokları, `server/routes/invoices.mjs`'in Mahsup Et ret kodu, `client/assets/hof-kural-farki.js`, `test/kilit-mutasyon-251.mjs`, `test/bagimsiz/cari/kos.mjs`, `YAPIM-ASAMASI.json`, `siniflama.json` — SEN BUNLARA YAZMAZSIN); ana oturum (`/dev/shm/ana-a12` = senin tabanın, `/dev/shm/ana-a611*`, `/dev/shm/ana-d5*`; not defterinde `ana-kabul/`, `k252-*/`, `dk-a611/`) — TUR 12 + D5'in AKIŞ'ını (yeniden koşu, hız ölçümü — ölçüm kilidini alır, ekran yürüyüşü, birleşim) paralel yürütüyor; eski ajan ağaçları `.claude/worktrees/agent-*`, `/dev/shm/rclone-vfscache`, `/tmp/kahin-*` — DOKUNMA.",
    'disk': "ORTAM (ana oturum, başlatma anı): disk boş ~7.7G, bellek kullanılabilir ~8 GB, yük ~1.4 / 4 çekirdek; ana oturumun e2e ve hız koşuları ölçüm kilidini kullanır — disk 5 GB'ın altına düşürülmez (büyük kopya / ham çıktı biter bitmez TAM yolla silinir); bellek kullanılabilir 2 GB'ın, yük 4'ün üstündeyken yeni ağır koşu başlatma, bekle (TUR 12'de tam test parçaları yük 4'ün üstünde başladı — bu kez BEKLE).",
}

O1 = (f"O1. S-DKA611-1 = A (KULLANICI KARARI, aşağıda AYNEN — BM-SORU-13; bulgu BM-DKA611 ORTA-1, aşağıda AYNEN): 2.5.0'dan ÖNCE kilitlenmiş (eski kural sabitli — Ana Defter'in S127 = A ile kullandığı ayrım) dönemde Kayıt Tarihi bulunan Excel / tablo kartında 'Excel'de ödenmiş' kısım cari tarafta da YÜKLEME GÜNÜNDE kalır (kilitli dönemin Cari Ekstresi ve Cari Mizanı 2.5.1'deki gibi, Ana Defter'le uyumlu); öbür kartlarda S-SUR7-2 = A düzeni (TUR 10 İş 1 — `server/lib/accounts.mjs`'teki 'Excel'de ödenmiş' bloğu) AYNEN sürer. "
      "AYRIM: Ana Defter'in kullandığı eski kural yardımcısıyla AYNI (`server/lib/ledger-opening.mjs` S127 bloğu, `server/lib/general-ledger.mjs` ~605–634, `server/routes/ledger.mjs` ~215 — YALNIZ OKU, içe aktarmak serbest; ikinci bir 'eski kural' tanımı YAZMA — tek kaynak); yardımcı değişmeden kullanılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'. "
      f"VERİ (ana oturumun yeniden üretimi, AYNEN kullan — kendi klasörüne kopyala): betik `{KD}/yeniden.sh` + üreticiler `{DK}/p3-uret.mjs`, `{DK}/p3-zincir.mjs` (yoksa `{KD}/` içinde), okuyucu `{DK}/p3-oku.mjs`; ana oturumun sonuçları `{KD}/p3-*.json` ve `{KD}/ozet.txt`. İki sınıf: (a) v2.4.9'un GERÇEK koduyla üretilip v2.5.1'in GERÇEK koduyla açılmış (zincir) — eski kural sabiti 1, dondurma kuralı 2.4.9; (b) doğrudan v2.5.1'in GERÇEK koduyla üretilmiş — sabit 0, dondurma kuralı 2.5.0-defter (`git worktree add --detach /dev/shm/d4a13-v249 v2.4.9`, `… /dev/shm/d4a13-v251 v2.5.1` — SEYREK kopya yeter; işi bitince TAM yolla kaldır). "
      f"KALICI TEST (`test/devir-d4a13-o1.test.mjs` — ad önerisi): iki sınıfın veri dosyası programın GERÇEK eski koduyla üretilip `test/fixtures/d4a13-dka611/` altına konur (her dosyanın yanında üretim komutu + kodun commit'i + sha256 — `test/fixtures/d4a6-v251/` düzeni; boyut küçük tutulur); test yalnız YENİ kodla okur (CI eski sürümü koşmaz). BEKLENEN (ana oturumun ölçümü — `{KD}/p3-*-v251.json` = kullanıcının bugün gördüğü): sınıf (a) kilitli dönemde (30.06 / 30.11) Cari Mizanı 2.400 B / 0 A / bakiye 2.400 = Hesap 120 2.400 / 0 / 2.400, 31.12'de ikisi 1.800 (2.5.1 ile AYNI); kilitli dönemin Cari Ekstresi'nde '15.06.2026 Açılış (devir) · 1. taksit, Alacak 600' satırı YOK; sınıf (b) her tarihte Cari Mizanı 2.400 / 600 / 1.800 = Hesap 120 1.800 (yeni kodun bugünkü doğru hâli AYNEN kalır). İki TZ. "
      "DERS 59 (BM-SORU-13 AYNEN): ayrım yapmayan kod sınıf (a)'da kırmızı, her kartı eski yerde tutan kod sınıf (b)'de kırmızı — ikisi de mutant olarak denenir (İş 8). Devirli dosyada (programın KENDİ devri) aynı iki sınıf: devirli = devirsiz cari tarafı (TUR 10 İş 1'in devir dalı — `server/lib/devir/plan-reader.mjs` ~34 — AYNEN). "
      "MUTABAKAT DEĞERLENDİRMESİ (BM-SORU-13 AYNEN 'değerlendir'): dört durumda Mutabakat Testi 'ok' diyor — neden yakalamadığını koddan oku (`server/lib/integrity.mjs` YALNIZ OKU) ve rapora yaz: hangi denetim Cari Mizanı ↔ 120 farkını kilitli dönemde görmüyor, eklenirse hangi veride ne yakalar, öneri yaması + öneri testi kanıta — KODLAMA (integrity.mjs YAZILMAZ; 'BAŞ MİMAR KARARI GEREKİYOR').")

O2 = (f"O2. SIFIRLAMADA GÖÇ 60 / 63'ÜN AÇILIŞ TABLOLARI (BM-DKA611 ORTA-2 = TUR 12 raporu §14 (5), aşağıda AYNEN; BM-D4A12-1 (3)(b) EVET): devirli dosyada Şirket Verisini Sıfırla (iki kip — 'Tüm Hareketleri Sil', 'Tümünü Sıfırla') göç 60'ın ve göç 63'ün açılış tablolarını (TUR 12'nin okumasıyla `payment_openings`, `vat_invoice_openings` — koddan doğrula) da siler; kilit-istisna testinin sıfırlama silme kümesi (RESET_ALLOWED) DAR genişler + diş testi. "
      f"VERİ: ana oturumun yeniden üretimi `{KD}/p1-sifirla.mjs` (iki kip × iki TZ; sonuçlar `{KD}/p1-*.out`): tabanda sıfırlamadan sonra payments 0 / invoices 0 ama iki tabloda 1 + 1 satır (+ KDV açılışı 2 — TUR 12 öncesi kod; TUR 12'den sonra 0), mizan 191 +60 / 336 −1.000 / 360 −200 / 519 +1.140, Ocak yevmiyesi 6 satır, Ocak KDV Özeti 1 satır; devirsizde hepsi 0. "
      "KABUL (iki kip × iki TZ, kalıcı test): sıfırlamadan sonra iki tablo 0, 2027 Hesap Mizanı'nda 191 / 336 / 360 / 519 YOK, Ocak yevmiyesi 0, Ocak KDV Özeti boş, Mutabakat yeşil; kilit / devir yılı kaydı TUR 12'deki gibi; zorunlu yedekten geri yükleme iki tabloyu AYNEN getirir; iki şirketli dosyada öbür şirket değişmez; devirsiz dosyada sıfırlama bayt bayt aynı (SQL / yanıt); eski kod (taban) kırmızısı BEKLENEN NEDENLE (yukarıdaki sayılar). DERS 59: yalnız birini silen kod GEÇEMEMELİ (iki tablo da dolu veri). "
      "KESİNTİ (BM-D4A12-1 (3)(c)): TUR 12'nin iki işlemli yapısı KALIR (integrity.mjs'e istisna YOK); iki işlem arasında kesinti ZORLA üretilir (ders 20 — sıfırlama işlemi bitti, kilit işlemi başlamadan süreç düşer; test yardımcısıyla, ürün koduna kanca eklemeden — eklemek gerekiyorsa DUR, 'BAŞ MİMAR KARARI GEREKİYOR'); tabloya: kilit '' kalır mı, devir tabanının ≤ K yazım yasağı sürer mi (≤ K tarihli yazma reddedilir — kod + ileti AYNEN), yeniden açılışta Mutabakat. "
      "MUTABAKAT DEĞERLENDİRMESİ (BM-SORU-13 AYNEN): sıfırlamadan sonra kalan açılış satırlarını Mutabakat neden yakalamıyor — O1'deki gibi yalnız rapora + öneri; KODLAMA.")

IS_V = ("V. TUR 11'İN İKİ DOĞRULANMAMIŞ KABULÜ (TUR 11 raporu §16 AYNEN — TUR 12'de yapılmadı; kod değişikliği BEKLENMİYOR; bulgu çıkarsa küçükse düzelt, değilse 'BAŞ MİMAR KARARI GEREKİYOR'): (a) İş 1 (devirli Alacak Yaşlandırma) v2.5.1'in GERÇEK kodunun ürettiği veride (`git worktree add --detach /dev/shm/d4a13-v251 v2.5.1`; fikstür `test/fixtures/d4a6-v251/`; BM-K4A-2) — devirli = devirsiz dilimler, iki TZ, kalıcı teste; "
        "(b) Nakit Akış Projeksiyonu'nun 'Faturasız Cari Alacağı' satırı için AYIRT EDİCİ veri (ders 59 — TUR 11'in iki verisinde satır çıkmıyordu): devirli = devirsiz, eski sıra (devir satırı önce) testi GEÇEMEMELİ; kalıcı teste.")

D4A13 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 13 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; DAR KONTROLÜN İKİ ORTA BULGUSU (O1: 2.5.0'dan önce kilitlenmiş dönemdeki Excel kartının ödenen kısmı — KULLANICI KARARI S-DKA611-1 = A; O2: devirli dosyada sıfırlamanın bıraktığı iki açılış tablosu) + TUR 12'DE YAPILMAYANLAR (İş 2: K'de bankaya geçmemiş POS satışı — S-D4A11-2 = A; İş 3: 'Sırayla Mahsup Et' — S-D4A11-1 = A; İş S: devirli Alacak Yaşlandırma asıl hareket günü — S-D4A11-3 = A; İş V: iki doğrulanmamış kabul)). Programın kodunu yazarsın; kâhin dosyalarını okumazsın.

{hazirlik(taban=TABAN, taban_ne=f"{UC} — ana oturumun AKIŞ sınama ağacı: çalışma dalı (D4a TUR 2–11, BKT-2 / BKT-3, KC-35 + SE2, KİLİT 4a / 4b-1, BM-CI-3) + D4a TUR 12'nin ucu (t252-d4a12-uc = c7ab0fb94; kod son hâli 0c981b8e3) + D5 TUR 1'in ucu (t252-d5-uc — yalnız istemci: devir sihirbazı / arşiv görünümü / kılavuz). TUR 12 + D5'in AKIŞ'ı (yeniden koşu, hız, ekran, dar kontrol) SÜRÜYOR — bulgusu çıkarsa sana yalnız KAPSAMI DARALTAN bildirim gelir (ders 46). İÇİNDE OLMAYAN: KİLİT 4b-2 (çalışıyor), D4c TUR 2, Gider Ödemesi / Ödeme Hatırlatma (sonraki sürüm), Ç6-ÖN (sonraki sürüm)")}
3. Sonra oku: `{DEVAM}/d4a12-rapor.md` (TAMAMI — senin tabanında) ve `{DEVAM}/d4a12-tasarim.md`; `{DEVAM}/d4a11-rapor.md` (X TABLOSU, B4 TABLOSU, §16) ve `{DEVAM}/d4a11-tasarim.md`; `{DEVAM}/d4a9-tasarim.md` §X (İş 2'nin tasarımı — aşağıda AYNEN); `{DEVAM}/d4a12-istem.txt` (TUR 12'nin görev metni — İş 2 / 3 / S'nin metni orada da AYNEN; NASIL BOZULUR listeleri); DAR KONTROL RAPORU `{DEVAM}/dk-a611-rapor.md` (ORTA-1, ORTA-2) ve ajanın betikleri `{DK}/` + ana oturumun yeniden üretimi `{KD}/` (YALNIZ OKU — kendi klasörüne kopyalayıp çalıştır); TUR 12'nin kanıtı `docs/kanit/2026-12-04/d4a12-*` (hız / komşu / tam test / mutasyon betikleri başlangıç) ve TUR 11'in `docs/kanit/2026-12-04/d4a11-*` (X deney kopyası `d4a11-x/`); v2.5.1 zincir fikstürü `test/fixtures/d4a6-v251/`. KOD: cari (`server/lib/accounts.mjs` — TUR 10 İş 1 'Excel'de ödenmiş' bloğu; eski kural ayrımı `server/lib/ledger-opening.mjs`, `server/lib/general-ledger.mjs`, `server/routes/ledger.mjs`), sıfırlama (`server/app.mjs` resetData), devir (`server/lib/devir/*.mjs`, `server/routes/devir.mjs`; iletiler `server/lib/devir/iletiler.mjs`), Alacak Yaşlandırma (`server/lib/receivable-aging.mjs`), POS (`server/lib/bank/pos.mjs`, `pos-commission.mjs`), KDV Mahsup Fişi (`server/routes/tax.mjs`, `client/assets/hof-tax.js`), Mutabakat (`server/lib/integrity.mjs` — YALNIZ OKU), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (programın KENDİ devrini çağırır).

## DOSYA SINIRI
YAZAR: O1: `server/lib/accounts.mjs` YALNIZ 'Excel'de ödenmiş' kısmın gün kuralı (TUR 10 İş 1 bloğu) + gerekirse `server/lib/devir/plan-reader.mjs`'in aynı kuralın devir dalı; O2: `server/app.mjs` YALNIZ resetData'nın silme listesi; İş 2: TUR 9 tasarımı X.6'nın YAZAR listesi AYNEN (aşağıda); İş 3: TUR 11 görev metnindeki İş 3 sınırı AYNEN (`server/routes/tax.mjs` YALNIZ sırayla mahsup ucu, `client/assets/hof-tax.js` YALNIZ KDV Mahsup Fişi ekranındaki düğme / onay / sonuç penceresi, `client/assets/hof-ui.css` YALNIZ var olan sınıflar yetmezse — ders 57, `server/lib/permissions.mjs` YALNIZ yeni ucun yetki eşlemesi); İş S: `server/lib/receivable-aging.mjs` (YALNIZ faturasız hareketin yaşlandırma günü) + devrin yazdığı kalemin asıl hareket günü (`server/lib/devir/*.mjs`) ve göç 64; `server/lib/devir/*.mjs` ve `server/routes/devir.mjs` (Devri Geri Al / Devri Yenile'nin MANTIĞI HARİÇ — D4c TUR 2'nin); testler ve fikstürler (`test/**`, `test/bagimsiz/**` HARİÇ).
YAZILMAZ (yalnız OKU): KİLİT 4b-2'nin dosyaları (aşağıda 'ÇALIŞAN ÖBÜR İŞLER' — `obligation-queue.mjs`, `obligation-input.mjs`, `ledger-snapshots.mjs`, `routes/ledger.mjs`'in Dönem Kilidi / Kural Farkı blokları, `routes/invoices.mjs`, `hof-kural-farki.js`, `test/kilit-mutasyon-251.mjs`); `server/lib/ledger-opening.mjs` ve `server/lib/general-ledger.mjs` (O1'in tek kaynağı — içe aktar, değiştirme); `server/lib/bank/pos.mjs`, `server/lib/integrity.mjs`, `server/lib/bank/repair.mjs` (bekçi testiyle değişmediği gösterilir); `client/**` (İş 3'ün dosyaları HARİÇ; Rapor Merkezi `client/assets/hof-report-center.js` ve ortak canlı yenileme katmanı `hof-core.js` / `hof-live.js` kesinlikle yalnız OKU; D5'in devir ekranı dosyaları — D5 TUR 2'nin); `server/routes/accounts.mjs`, `server/routes/cheques.mjs`, `server/lib/bank/money-lines.mjs` (TUR 12'nin AKIŞ'ı sürüyor — bulgu sana gelmez, sonraki tura); `server/lib/financial-statements.mjs` (Bilanço — sonraki sürüm); `server/lib/account-collections.mjs`, `server/routes/report-center.mjs` (O1 bunlardan birini gerektirirse DUR), `server/lib/finance-report.mjs`; Açık Faturalar / yaşlandırmanın 'Faturasız' etiketi (DK B5 — D4c TUR 2 / D5'in); `test/platform-tasinabilirlik.test.mjs`; kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta); öbür işlere geç.
GÖÇ NUMARASI: {BASLATMA13['goc']}. Göç yazarsan: boş veride, senin tabanının ürettiği devirli veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA13['kuru_hedefler']} için ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan) ve rapora yaz.
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: KİLİT TUR 4b-2 (çalışıyor) ve D4c TUR 2 D4a'nın ANA DALA girmiş hâlinden başlar / birleşir — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle — Alacak Yaşlandırma, Vade Takip, Açık Faturalar, Mutabakat, Ana Defter, Hesap Planı Mizanı, Alt Hesap Mizanı, Cari Mizanı, Cari Ekstre, KDV Özeti, KDV Mahsup Fişi ön izlemesi, Genel Bakış, POS / Banka ekranları dahil; zaman alanları hariç) — İSTİSNA: O1'in sınıf (a) verisinde Cari Mizanı / Cari Ekstre'nin kilitli dönemi (KULLANICI KARARI S-DKA611-1 = A: 2.5.1'deki hâline DÖNER — fark tablosu raporda, ölçümün kaynağı v2.5.1 ↔ taban ↔ sen).
ÇALIŞAN ÖBÜR İŞLER (dokunma): {BASLATMA13['calisan']} Kendi kopyaların `/dev/shm/d4a13-*` ve not defterinde `{SP}/d4a13/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (sıra beklenir, kilit zorlanmaz). {BASLATMA13['disk']} Büyük veriyi DİSKE AÇMA, `/dev/shm` kullan (bellektir: kopma ve yenilemede silinir — sonucu hemen commit'le); bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` kullanılabilir < 2 GB iken yeni 100 bin kopyası açma; aynı anda en çok BİR 100 bin kopyası.

## Kararlar (AYNEN)
D4a TUR 12 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı ve sırası (2), TUR 12'nin soruları (3)): {BM_D4A12_1}
S-DKA611-1 = A — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — O1): {BM_SORU13}
D4a TUR 6–11 TEK DAR KONTROLÜNÜN SINIFLAMASI VE ANA OTURUMUN YENİDEN ÜRETİMİ (2.5.2 iş listesi D, AYNEN — ORTA-1 = O1, ORTA-2 = O2): {BM_DKA611}
D4a TUR 11 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — İş 2 / 3 / S'nin kaynağı): {BM_D4A11_1}
S-D4A11-1 (2.5.2 iş listesi C, AYNEN): {S11[1]}
S-D4A11-2 (2.5.2 iş listesi C, AYNEN): {S11[2]}
S-D4A11-3 (2.5.2 iş listesi C, AYNEN): {S11[3]}
S-D4A8-2 = B + C — KULLANICI KARARI (2.5.2 BM-SORU-4, AYNEN — 'Sırayla Mahsup Et'in kaynağı): {BM_SORU4}
D4a TUR 8 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — X'in kaynağı (1)): {BM_D4A8_3}
KİLİT FREN SORUSU — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — kilit ileti / ipucunun tek yer işlevi KİLİT 4b-2'nin; sen DOKUNMAZSIN): {S_DKK4A_1_K}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN; kullanıcı 04.12.2026 19:04 UTC civarı AYNEN yineledi: "2.5.1 son sürüm"): {BM_K4A_2}
DERS 59 — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN; bu turun her kalıcı kabul testine uygulanır): {BM_SORU6}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–12'nin görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni, uyarı ve devirli dosyada gösterilen HER ret iletisi için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır). 'pos-bekleyen' durdurmasının kalkışı (İş 2) ve mahsupsuz ay cümlesinin yeni 'ne yapmalı' adımı (İş 3) bu kurala AYNEN uyar; değişen her cümle rapora AYNEN. ('Nereye' adımlarında menü adı ekrandaki gibi: Ayarlar sayfası artık 'Yönetim ›' altında görünüyor — D5'in yeniden koşusunda görüldü; senin EKLEDİĞİN cümlelerde ekrandaki yolu kullan, mevcut cümleleri D4c TUR 2 düzeltir.)

TUR 9 TASARIMI — §X POS TAŞIMA (AYNEN; İş 2'nin tasarımı — X.2 (2) S-D4A11-2 = A kararıyla DEĞİŞTİ; başlıktaki iş / tur numaraları TUR 9'un kendi planıydı):
{X_TASARIM}

D4a TUR 12 RAPORU — SEÇİLMİŞ BÖLÜMLER (AYNEN; senin tabanın bu; tamamı `{DEVAM}/d4a12-rapor.md`):
{R12['1. ÖNCE → SONRA']}

{R12['3. 5a TABLOSU']}

{R12['11. DEVİR NEDEN DURDU']}

{R12['13. İŞ 2 (X)']}

{R12['14. SONRAKİ DEVİR TURUNA']}

{R12['15. GÖREV METİNLERİNE']}

{R12['17. KULLANICIYA SORULMALI']}

D4a TUR 11 RAPORU — X VE B4 ÖLÇÜMLERİ (AYNEN):
{R11['X']}

{R11['B4']}

{R11['16. DOĞRULANMADI']}

## İşler (SIRA ÖNEMLİ: 0 → O1 → O2 → 2 → 3 → S → V, sonra kanıt 6 → 9. ZAMAN YETMEZSE 3, S ve V sonraki devir turuna (D4a TUR 14) yazılır; 0, O1, O2, 2 ve kanıtı (6–9) MUTLAKA biter — TUR 12'de 2 yapılamadı, bu tur yapılmazsa devir zinciri yayına yetişmez: O1 / O2'yi DAR tut, X'e zaman bırak)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a13-tasarim.md`): (a) O1 — ana oturumun iki sınıf verisini (yukarıdaki VERİ) kendi kopyanda üret; TABANINDA ve v2.5.1'de Cari Mizanı / Hesap 120 / Cari Ekstre (30.06, 30.11, 31.12; iki TZ) — ana oturumun `{KD}/p3-*.json` sayılarıyla AYNI mı; eski kural ayrımının kodda nerede okunduğu (satır). (b) O2 — `{KD}/p1-sifirla.mjs` iki kip × iki TZ TABANINDA (TUR 12'den sonra KDV açılışı 0 olmalı — iki tablo kalıyor mu). (c) İş 2 / 3 / S — TUR 11 tasarım notunun (b) / (d) / S10 ölçümü TABANINDA yeniden (TUR 12'nin tasarım notunda da varsa karşılaştır). (d) NASIL BOZULUR listesi — O1: kilit 2.4.9'da / 2.5.0-defter'de / kilitsiz, Kayıt Tarihi kilidin içinde / dışında / tam kilit gününde, ödenen 0 / kısmi / tam, kart silinip yeniden yüklenmiş, devirli / devirsiz, kilit açılıp yeniden konmuş; O2: iki kip, iki şirket, sıfırlama → geri yükleme → yeniden sıfırlama, devirsiz, iki işlem arası kesinti; X / mahsup / S için TUR 12 görev metnindeki NASIL BOZULUR AYNEN; gece yarısı İstanbul ↔ UTC; v2.5.1'den gelen veri. (e) DERS 59: aşağıdaki her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?' yazılı yanıt + seçtiğin ayırt edici veri (tasarım notunda tablo).
{O1}
{O2}
{_is_x()}
{_is_mahsup()}
{_is_s10()}
{IS_V}
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
6. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME: sürücü koşusu senaryo grubuyla en az iki parçaya bölünür, her parça ≤ ~30 dk) tabanda ve sende; fark satırları birebir mi (TUR 12'nin yöntemi — betikleri `docs/kanit/2026-12-04/d4a12-kahin/`), değişen her satırın nedeni karar numarasıyla — 'kâhinin sonraki bakımına girdi' listesi ayrı (O1'in sınıf (a) farkı ve X'in Ocak POS satırları dahil).
7. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — Cari Mizanı / Cari Ekstre / cari detay (O1; devirli ve devirsiz), Şirket Verisini Sıfırla (O2; devirli ve devirsiz), yanıtlanan işlerin yolları (Ocak POS aktarımı, Banka › POS, ön izleme / kuru koşu / takaslı devir; KDV Mahsup Fişi + 'Sırayla Mahsup Et' 12 ay; Alacak Yaşlandırma ve Nakit Akış Projeksiyonu); "olay döngüsü en çok" ayrıca. Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan ölçümü 'DOĞRULANMADI' yaz + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra — UTC'de eski önce, İstanbul'da yeni önce; TUR 12'nin hız betikleri (`docs/kanit/2026-12-04/d4a12-hiz/`) başlangıç. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
8. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada) — O1: ayrım yapmayan kod (her kart yeni yerde) ve her kartı eski yerde tutan kod; O2: iki tablodan yalnız biri silinir; X: kararın öbür seçeneği (B — tek net satır), komisyon iki kez yazılır, ödeme kuruluşu banka POS'u gibi işlenir; mahsup yılı öbür iki seçenek; S: vadeden yaşlandıran kod; yaşayan mutant = eksik test → test eklenir, yeniden koşulur (yaşamaya devam ederse nedeni rapora).
9. TAM `npm test` (ders 41 — O2 ortak katmana (sıfırlama), X para çekirdeğine dokunur; aşağıdaki ortak kurallardaki 'Tam `npm test` YOK (ana oturum koşar)' satırı BU TUR İÇİN GEÇERSİZ — bu madde onun yerine geçer): bitişte BİR KEZ, DÖRT PARÇA, UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme, her parça ≤ ~30 dk; her parçadan önce `cat /proc/loadavg` — 1 dk yük 4'ün üstündeyse parçayı BAŞLATMA, bekle (TUR 12'de üç parça yük 4–6'da başladı). TAM test SEYREK kopyada KOŞULMAZ — `git worktree add --detach /dev/shm/d4a13-tam <son commit'in>` TAM kopyasında (+ `ln -s {ANA}/node_modules /dev/shm/d4a13-tam/node_modules`); her kırmızının tabanda da olup olmadığı ve nedeni tabloda; kırmızıyı düzelttiysen o dosyalar SON kodda iki TZ yeniden koşulur.
9.1 KOMŞU TESTLERİ (G2 / ders 10, 58): değişen her işlevin çağıranları uzaklık 2'ye kadar `git grep` ile (DY2'nin betiği `git show origin/claude/ajan-252-dy2:docs/devir/2.5.2-DEVAM/betik-komsu.py.txt` başlangıç; TUR 12'nin komşu betiği `docs/kanit/2026-12-04/d4a12-komsu/`); liste rapora; kaynak tarayıcıları (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) DAHİL; iki TZ, son kodda; dosya adlarıyla tek tek sayım (TUR 12'nin '+1 farkı kaynağı DOĞRULANMADI' satırını bu kez yazma — adları karşılaştır).

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs/kilavuz .claude package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a13-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez (O1'in kullanıcı kararlı sınıf (a) istisnası hariç): değişen her okuma yolunun yanıtı 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç). 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ) — X girdiyse K'de bekleyen POS satışlı veriyle. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — rapor vermeden bitirme.

{KURALLAR_KULLANICI}
{kurallar('d4a13', taban=TABAN)}
{rapor()}
Rapora AYRICA: O1 TABLOSU (sınıf (a) / (b) · devirli / devirsiz · tarih 30.06 / 30.11 / 31.12 · Cari Mizanı B / A / bakiye · Hesap 120 · Cari Ekstre kilitli dönem satırı · v2.5.1 ↔ taban ↔ sen · iki TZ) + Mutabakat değerlendirmesi; O2 TABLOSU (kip · şirket · iki tablonun satırı · 191 / 336 / 360 / 519 · Ocak yevmiyesi · Ocak KDV Özeti · Mutabakat · kilit · geri yükleme · kesinti · taban ↔ sen · iki TZ) + Mutabakat değerlendirmesi; X TABLOSU (X.3 alt durumları · banka POS'u / ödeme kuruluşu · devirli · devirsiz · 102 / 108 / 653 · Banka › POS bekleyen net · iki TZ) + X.4 satırları; MAHSUP TABLOSU (senaryo · tek tek · sırayla · fark · ileti AYNEN) ve S TABLOSU (sınıf · devirsiz · devirli · iki TZ) yapıldılarsa; V TABLOSU; DERS 59 TABLOSU; 100 BİN SINIF TABLOSU; devirsiz eşdeğerlik tablosu; GÖÇ; muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; TAM TEST parça tablosu (başta yük dahil); KOMŞU tablosu (dosya adlarıyla); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden, uyarı ve ret iletisi — AYNEN); KURU BİRLEŞİM sonucu; CI LİSTESİ; 'SONRAKİ DEVİR TURUNA' listesi; D4c TUR 2'nin ve D5 TUR 2'nin görev metnine girmesi gerekenler (X.4 (6) Devri Yenile × bekleyen POS dahil); KİLİT 4b-2 ile kesişen her nokta; KILAVUZ önerisi.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in D4A13
    yol = ANA + '/' + DEVAM + '/d4a13-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A13)
    print('yazıldı', yol, len(D4A13), 'yanıtlar:', Y, 'taban', UC)
