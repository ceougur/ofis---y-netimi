#!/usr/bin/env python3
# 2.5.2 D4c TUR 2 görev metni — DEVİR YERİ: KİLİT 4b-2 raporu gelince boşalan yere (BM-D4A12-1 (2), BM-D4C2-0). Kapsam ve sıra BM-D4C2-0'da:
# 0 → Y (Devri Yenile) → D (D5 TUR 2'nin sunucu girdileri) → B1 → B5 → K → G; MUTLAKA 0, Y, D, B1 + kanıt.
# Kararlar iş listesinden AYNEN (d4a13-uret.py'nin çekim bölümü AYNEN — o da d4a12 / d4a11 … zincirini çeker; + bu turun D satırları ya da onların AYNEN alt maddeleri).
# Uzun rapor bölümleri yol / bölüm numarasıyla verilir (TOKEN TASARRUFU (2)); d5-rapor §11 ve d4a12-rapor §14 / §15 AYNEN gömülür.
# Ana oturum, 04.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4c2-uret.py   (ÖNCE: etiket t252-d4c2-taban — BM-D4C2-0 (1); BASLATMA22 sözlüğü başlatma anında güncellenir)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d13 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a13-uret.py', encoding='utf-8').read()
_son13 = 'D4A13 = f"""'
assert _d13.count(_son13) == 1, 'd4a13 çekim bölümü bulunamadı'
exec(_d13[:_d13.index(_son13)])  # satir, IS2, _git_show, hazirlik, kurallar, rapor, ZINCIR, KARARLAR_D4A2, YER_252, WA_252, BM_* …, R12


def tek(anahtar, metin=IS2):
    satirlar = [l for l in metin.split('\n') if anahtar in l]
    assert len(satirlar) == 1, f'{anahtar!r}: {len(satirlar)} satır'
    return satirlar[0]


def alt(metin, no, ad):
    """'(no) ' ile başlayan alt maddeyi bir sonrakine '(no+1) ' kadar AYNEN döndürür."""
    bas = metin.find(f'({no}) ')
    assert bas >= 0, f'{ad}: ({no}) yok'
    son = metin.find(f'({no + 1}) ', bas)
    return metin[bas:son if son > 0 else len(metin)].strip()


BM_D4C2_0 = tek('BM-D4C2-0 (D4c TUR 2 HAZIRLIĞI')
BM_D4C1_R = tek('BM-D4C1 (D4c TUR 1 raporu')
BM_DKF_0 = tek('BM-DKF-0 ((f) DEVİR DAR KONTROLÜ')
S_YEN_1 = tek('- S-YEN-1 (SORULACAK')
BM_K4A_1L = tek('BM-K4A-1 (KİLİT TUR 4a RAPORU;')
BM_K4B1_1 = tek('BM-K4B1-1 (KİLİT TUR 4b-1 RAPORU')
BM_D5_0 = tek('17:33 UTC — BM-D5-0 (')
BM_D5_1 = tek('BM-D5-1 (D5 TUR 1 RAPORU')
BM_SORU11 = tek('17:24 UTC — BM-SORU-11 (')
BM_SORU12 = tek('17:42 UTC — BM-SORU-12 (')
P = {
    'K4A-1 (1)': alt(BM_K4A_1L, 1, 'BM-K4A-1'),
    'K4B1-1 (2)': alt(BM_K4B1_1, 2, 'BM-K4B1-1'),
    'D4A2-1 (2)': alt(BM_D4A2_1, 2, 'BM-D4A2-1'),
    'D4A4-1 (4)': alt(BM_D4A4_1, 4, 'BM-D4A4-1'),
    'D4A6-1 (5)': alt(BM_D4A6_1, 5, 'BM-D4A6-1'),
    'D4A7-2 (7)': alt(BM_D4A7_2, 7, 'BM-D4A7-2'),
    'D4A7-2 (8)': alt(BM_D4A7_2, 8, 'BM-D4A7-2'),
    'D4A9-4 (6)': alt(BM_D4A9_4, 6, 'BM-D4A9-4'),
    'D4A10-1 (7)': alt(BM_D4A10_1, 7, 'BM-D4A10-1'),
    'D4A11-1 (4)': alt(BM_D4A11_1, 4, 'BM-D4A11-1'),
    'D4A11-1 (6)': alt(BM_D4A11_1, 6, 'BM-D4A11-1'),
    'D4A12-1 (4)': alt(BM_D4A12_1, 4, 'BM-D4A12-1'),
}
_b5 = BM_DKD4A2345.find('B5 (Açık Faturalar')
assert _b5 > 0
P['DKD4A2345 B5 + B8'] = BM_DKD4A2345[_b5:BM_DKD4A2345.find('; B6 (', _b5)].strip()
_f = BM_D4A9_5.find("'Faturasız' sütunu:")
assert _f > 0
P['D4A9-5 Faturasız'] = BM_D4A9_5[_f:BM_D4A9_5.find(' (3) ', _f)].strip()

_d5r = _git_show('t252-d5-uc:docs/devir/2.5.2-DEVAM/d5-rapor.md').split('\n')
_b = [i for i, x in enumerate(_d5r) if x.startswith("## 11. 'D4c TUR 2'YE'")]
assert len(_b) == 1, 'd5-rapor §11 yok'
_e = next(j for j in range(_b[0] + 1, len(_d5r)) if _d5r[j].startswith('## '))
D5_11 = '\n'.join(_d5r[_b[0]:_e]).strip()

TABAN = 't252-d4c2-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()

# Başlatma anında güncellenir (ana oturum; ölçülen değerlerle).
BASLATMA22 = {
    'taban_ne': "ana oturumun sınama birleşimi t252-k4b2-sinama = çalışma dalı f2024c0d7 (D4a TUR 12 + D5 TUR 1 birleşimi DAHİL) + D4a TUR 13 ucu 2d58526c3 + KİLİT 4b-2 ucu 799841471; TUR 13 ve 4b-2 ana oturumca HENÜZ yeniden koşulmadı. BİLİNEN TABAN KIRMIZISI (senin değil): devir-d3-bag (2 test), devir-d3-tarih (3), devir-d3-mahsup (1) — iki TZ; nedeni KİLİT 4b-2'nin Mahsup Et kuralının devir planı okuyucusunda karşılığının henüz olmaması (BM 1 — kullanıcı sorusu bekliyor, sonraki kilit turunda). Bu 6 testi düzeltmeye ÇALIŞMA; tam test ve komşu tablolarında 'taban kırmızısı (BM 1)' diye yaz, senin değişikliğinden sonra AYNI 6 test AYNI nedenle mi kırmızı — onu göster",
    'kuru_hedefler': "`claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l` — o anki uç), `origin/claude/ajan-252-hiz20` (hız H1'in yedek dalı — `git fetch origin claude/ajan-252-hiz20`) ve varsa `origin/claude/ajan-252-kilit4b3` (sonraki kilit turunun yedek dalı; yoksa yaz) — yalnız çakışma bilgisi",
    'calisan': "HIZ H1 ajanı (devir yeri; yedek dalı claude/ajan-252-hiz20; kopyaları /dev/shm/hiz20-*; YAZDIĞI dosyalar: server/lib/devir/plan.mjs, plan-reader.mjs (offsetReservations hariç), plan-worker.mjs, kurallar.mjs, report.mjs (yalnız hız), preflight.mjs (kural farkı fişi bloğu HARİÇ — o blok SENİN), server/lib/devir/hiz-*, test/devir-hiz-*; senin dosyaların için önerilerini docs/kanit/<tarih>/hiz20-oneri/ altına yazar — dokunma); cari + muhasebe kâhini bakımı KC-36 (kodu görmeyen ajan; test/bagimsiz/**, /tmp/kahin-* — DOKUNMA); SONRAKİ KİLİT TURU (BM 1 + BM 2; kullanıcı yanıtından sonra) şu işlevlere yazacak — bunlara DOKUNMA: server/lib/devir/plan-reader.mjs offsetReservations, server/routes/invoices.mjs ownTarget / ownCard / retarget; ana oturum: /dev/shm/ana-a13 (D4a TUR 13 yeniden koşusu ve hız ölçümü — olcum.lock) ve KİLİT 4b-2 yeniden koşusu; eski ajan ağacı .claude/worktrees/agent-aa660861cba7cd284 (DOKUNMA)",
    'disk': "Başlarken (05.12 ~00:45 UTC): yük ~1,3 / 4 çekirdek, kullanılabilir bellek 10 GB, disk boş 7,4 GB (bu ağaç ve kâhin ağacı açılınca ~5 GB kalır) — her büyük kopyadan önce `df -h /` ve `free -g`; disk 5 GB'ın altına inecekse kopyayı AÇMA, raporda DENENMEYEN + komut.",
}

D4C2 = f"""Sen DestekOfis projesinde 2.5.2'nin D4c TUR 2 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; 04.12.2026: "en az 1 ajan"; devir: DEVRİ YENİLE'nin sunucu kodu + devir ekranının (D5 TUR 2) beklediği sunucu uçları + devir kalemine bağlı tahsilatın düzeltilmesi + Açık Faturalar'ın devirli dosyada görünmesi + ön denetimin kilit hesabı + Devri Geri Al düzeltmeleri; para çekirdeğine dokunur; eforun high). Programın kodunu yazarsın; kâhin dosyalarını okumazsın.

{hazirlik(taban=TABAN, taban_ne=f"{UC} — {BASLATMA22['taban_ne']}")}
3. Sonra oku: Devri Yenile tasarım notu `{DEVAM}/d4c-yenile-tasarim.md` (TAMAMI — §3 kararları aşağıda BM-D4C1 (5)'te AYNEN onaylı; §4'ün sorusu S-YEN-1 = A; §5 NASIL BOZULUR listesi testlerin kaynağı; §9 dosya sınırı önerisi aşağıdaki DOSYA SINIRI'nın temeli); D4c TUR 1 raporu `{DEVAM}/d4c1-rapor.md` (TAMAMI — Geri Al'ın kesme noktaları, sayımı, hız §9, §12, §13, §16, §22) ve `{DEVAM}/d4c1-tasarim.md`; devir turlarının D4c'ye bıraktıkları (YALNIZ bu bölümler): `{DEVAM}/d4a6-rapor.md` §21, `{DEVAM}/d4a7-rapor.md` §26, `{DEVAM}/d4a9-rapor.md` §16, `{DEVAM}/d4a10-rapor.md` §18, `{DEVAM}/d4a11-rapor.md` §13, `{DEVAM}/d4a12-rapor.md` §14 – §15 (TUR 12'nin iki bölümü aşağıda da AYNEN); D5 TUR 1 raporu `{DEVAM}/d5-rapor.md` §6 – §8 ve §11 (§11 aşağıda AYNEN — ekran bu uçları bekliyor); TUR 9 tasarımı `{DEVAM}/d4a9-tasarim.md` §X (Yenile × bekleyen POS için yapı). KOD: devir (`server/lib/devir/*.mjs` — undo / swap / apply / devir-worker / iletiler / report / archives / archive-open / preflight / plan-reader; `server/routes/devir.mjs`), arşiv kipi (`server/app.mjs`), şirket kayıt defteri (`server/lib/companies.mjs`), defter (`server/lib/ledger-vouchers.mjs`, `server/lib/ledger-snapshots.mjs`), cari hareket düzeltmesi (`server/routes/accounts.mjs`), fatura seçicisi (`server/routes/invoices.mjs`), Açık Faturalar / Genel Bakış / Şirketler Özeti hesapları (koddan bul), kilit iletisinin tek yer işlevi (KİLİT 4b-2'nin — tabanında; adını koddan bul), Mutabakat (`server/lib/integrity.mjs` — YALNIZ OKU), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs`, v2.5.1 zincir fikstürü `test/fixtures/d4a6-v251/`.

## DOSYA SINIRI
YAZAR: Y: yeni `server/lib/devir/renew.mjs`; `server/lib/devir/apply.mjs` (yerinde kip), `swap.mjs` (iki dosyalı takas), `devir-worker.mjs`, `undo.mjs` (yalnız Yenile'den sonra Geri Al zinciri — BM-D4C1 (5)(c) — ve tek 'devir işi' kilidi), `iletiler.mjs` (Yenile / Geri Al / arşiv iletileri + kataloğun 'nereye' yolu), `report.mjs` (önceki ↔ yeni), `server/routes/devir.mjs` (yalnız yönetici uçları + D'nin okuma uçları), `server/app.mjs` (YALNIZ yazılabilir arşiv kipi ve arşiv örneğinin yazma bayrakları — resetData D4a TUR 13'ün), `server/lib/ledger-vouchers.mjs` (yalnız devir fişlerinin yeniden yazımı), `server/lib/ledger-snapshots.mjs` (YALNIZ kurallı yeniden donma / dar geri çekme — KİLİT 4b-2'nin blokları değişmez), `server/lib/companies.mjs` (arşivin kural sürümü, renewedFrom); D: `server/routes/devir.mjs`, `server/lib/devir/archives.mjs` / `archive-open.mjs` (arşiv bilgisi, yazma bayrakları), çek yanıtında arşiv künyesi alanı (`server/routes/cheques.mjs` YALNIZ o alan), `server/routes/invoices.mjs` YALNIZ Kapatılacak Fatura / Mahsup Et seçicisinin listesine devir kalemleri (KİLİT 4b-2'nin Mahsup Et ret kodu değişmez); B1: `server/routes/accounts.mjs` YALNIZ cari hareket düzeltme yolunun bağ denetimi; B5: Açık Faturalar / Genel Bakış / Şirketler Özeti'nin açık kalem okuması (dosyasını koddan bul — aşağıdaki YAZILMAZ listesindeyse DUR); K: `server/lib/devir/preflight.mjs` YALNIZ kural farkı fişi nedeninin hesabı (4b-2'nin tek yer işlevini ÇAĞIRIR, değiştirmez); G: `undo.mjs`, `iletiler.mjs`, `devir-backups.mjs`; testler ve fikstürler `test/devir-d4c2-*`, `test/fixtures/d4c2-*` (`test/bagimsiz/**` HARİÇ).
YAZILMAZ (yalnız OKU): D4a TUR 13'ün dosya / blokları (çalışıyor ya da yeni bitti — `server/lib/accounts.mjs`, `server/app.mjs` resetData, `server/lib/receivable-aging.mjs`, `server/lib/bank/pos.mjs`, `pos-commission.mjs`, `server/routes/tax.mjs`, `client/assets/hof-tax.js`, göç 64; ön denetimin 'pos-bekleyen' ve KDV mahsubu nedenleri); KİLİT 4b-2'nin kodu (tabanında — `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/routes/ledger.mjs`, `client/assets/hof-kural-farki.js`; ledger-snapshots / invoices'ta yukarıdaki dar bloklar dışı); tek borç sırası zinciri (aşağıda); `plan*.mjs` (yalnız ÇAĞRILIR — tasarım §9); `server/lib/integrity.mjs`, `server/lib/ledger-opening.mjs`, `server/lib/general-ledger.mjs`, `server/lib/bank/repair.mjs`; `server/lib/financial-statements.mjs` (Bilanço — sonraki sürüm); `client/**` (ekran D5 TUR 2'nin — BM-D4C2-0 (5)); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta); öbür işlere geç.
GÖÇ NUMARASI: BM-D4C2-0 (4) AYNEN — tasarım göç beklemiyor; gerekirse 65 SENİN (birden fazla göç gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR'). Göç yazarsan: boş veride, senin tabanının ürettiği devirli veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA22['kuru_hedefler']} için ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan) ve rapora yaz (`iletiler.mjs`'te aynı cümleye iki tur dokunduysa satır satır yaz).
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı ve yanıt değişmez — eşdeğerlik testiyle (Açık Faturalar, Genel Bakış, Şirketler Özeti, cari hareket düzeltmesi, Kapatılacak Fatura / Mahsup Et seçicisi, çek yanıtı, Şirket Verisini Sıfırla, yedek / geri yükleme; zaman alanları hariç; 100 bin veride eski ↔ yeni bayt bayt).
ÇALIŞAN ÖBÜR İŞLER (dokunma): {BASLATMA22['calisan']} Kendi kopyaların `/dev/shm/d4c2-*` ve not defterinde `{SP}/d4c2/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (sıra beklenir, kilit zorlanmaz). {BASLATMA22['disk']} Büyük veriyi DİSKE AÇMA, `/dev/shm` kullan (bellektir: kopma ve yenilemede silinir — sonucu hemen commit'le); bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` kullanılabilir < 2 GB iken yeni 100 bin kopyası açma; aynı anda en çok BİR 100 bin kopyası.

## Kararlar (AYNEN)
D4c TUR 2'NİN KAPSAMI, SIRASI VE YERİ (2.5.2 iş listesi D, AYNEN): {BM_D4C2_0}
D4c TUR 1 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — Devri Yenile'nin onaylı tasarım kararları (5), S-YEN-2 İLKEYLE (6), tek kilit (4)): {BM_D4C1_R}
S-YEN-1 (2.5.2 iş listesi C, AYNEN — yanıt A, KULLANICI KARARI): {S_YEN_1}
KULLANICI KARARI BM-SORU-1 (AYNEN — S-YEN-1 = A dahil): {BM_SORU1}
(f) DEVİR DAR KONTROLÜ (AYNEN — DÜŞÜK-2 / DÜŞÜK-3 bu turun G'si): {BM_DKF_0}
D5 TUR 1'İN KARARLARI (AYNEN — ekran tarafı; sunucu ihtiyacı sende): {BM_D5_0}
{BM_D5_1}
KAPSAM KARARLARI (AYNEN): {BM_SORU11}
{BM_SORU12}
ÖBÜR TURLARDAN D4c TUR 2'YE BIRAKILANLAR (iş listesi D'nin alt maddeleri, AYNEN):
""" + '\n'.join(f'[{k}] {v}' for k, v in P.items()) + f"""
D4a TUR 12 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — tabanındaki sıfırlama ve TUR 13'ün kapsamı): {BM_D4A12_1}
KİLİT FREN SORUSU — KULLANICI KARARI (AYNEN — kilit ileti / ipucunun tek yer işlevi 4b-2'nin; K'de sen yalnız ÇAĞIRIRSIN): {S_DKK4A_1_K}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN; kullanıcı 04.12.2026 19:04 UTC civarı AYNEN yineledi: "2.5.1 son sürüm"): {BM_K4A_2}
DERS 59 — KULLANICI KARARI (AYNEN; bu turun her kalıcı kabul testine uygulanır): {BM_SORU6}
WHATSAPP DEVİRDE (2.5.2, AYNEN — Yenile'de hatırlatma elemesi bu kuralla): {WA_252}
DEVİR YERİ (2.5.2, AYNEN): {YER_252}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–13'ün görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni, uyarı ve ret iletisi için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce / ISO tarih / ham dosya adı yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır); 'nereye' ekrandaki yol: 'Yönetim › Yıl Sonu Devri' (BM-D5-1 (1)). Değişen her cümle rapora AYNEN.

D5 TUR 1 RAPORU §11 (AYNEN — ekranın beklediği sunucu uçları; 'D5 TUR 2'YE' satırları bilgi için, ekran kodu SENİN DEĞİL):
{D5_11}

D4a TUR 12 RAPORU — §14 / §15 (AYNEN; D4c'ye düşen maddeler BM-D4A12-1 (4)'te seçildi):
{R12['14. SONRAKİ DEVİR TURUNA']}

{R12['15. GÖREV METİNLERİNE']}

## İşler (SIRA ÖNEMLİ: 0 → Y → D → B1 → B5 → K → G, sonra kanıt 6 → 9. ZAMAN YETMEZSE B5, K ve G sonraki devir turuna (D4c TUR 3) yazılır; 0, Y, D, B1 ve kanıtı (6–9) MUTLAKA biter — D5 TUR 2 (Devri Yenile ekranı, seçici, arşiv notları) Y ve D'yi bekliyor)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4c2-tasarim.md`): (a) tabanında küçük devirli veride (programın KENDİ devri — `test/fixtures/devir-d4a-yeni-yil.mjs`) Geri Al'ın bugünkü davranışı: sayım (BM-DKF-0 DÜŞÜK-2 — silinen fatura / cari / çek), ileti (DÜŞÜK-3), sıfırlamadan sonra Geri Al (TUR 12 §15 (a)), 7a izi Geri Al → yeniden devir (BM-D4A10-1 (7)) — iki TZ, sayılar; (b) B1'in bugünkü hâli (devir kalemine bağlı Ocak tahsilatını düzelt → bağ boşalıyor mu; BM-D4A4-1 (4)); (c) B5 (Açık Faturalar / Genel Bakış / Şirketler Özeti devirli ↔ devirsiz; 'Faturasız' 5.000,00 örneği BM-D4A9-5); (d) K (BM-K4A-1 (1)(b)'nin ana oturum yeniden üretimi D'de AYNEN — kilit 31.12.2025 → fiş 01.01.2026 → kilit 31.03.2026 → ön izleme 'Kural Farkı Fişi Yeni Yılda' ilk adımı 'Ters Kaydet ile geri alın' kilitli döneme düşüyor; tabanında 4b-2'nin tek yer işlevi ne diyor); (e) Yenile tasarımının (§1 akış ↔ bugünkü kod) güncel eşlemesi: D4a TUR 2–12'de değişen plan okuyucusu, takas, arşiv, kilit — tasarım notunun eskiyen yerleri; (f) NASIL BOZULUR — tasarım §5'in 20+ maddesi AYNEN + Yenile → Geri Al → yeniden devir, Yenile sırasında ikinci sekmede yazma, Yenile'de kesinti (her kesme noktası — §2), arşivin kural sürümü ile yeni kural farklıyken Yenile, Yenile'de S-YEN-1 çakışması (bağlı tahsilatın altına düşen kalem), iki şirket, sıfırlamadan sonra Yenile, v2.5.1'den gelen veri, gece yarısı İstanbul ↔ UTC, 1 M satırlı arşiv (bellek — BM-D4A7-2 (7)); (g) DERS 59: aşağıdaki her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?' yazılı yanıt + ayırt edici veri (tasarım notunda tablo).
Y. DEVRİ YENİLE (MUTLAKA): tasarım notu §1–§9 + BM-D4C1 (5)(a)(b)(c) (düzeltme OTURUMU: arşiv bakımda yazılabilir açılır, kullanıcı olağan ekranlardan düzeltir, 'Bitir' yeniden üretir, 'Vazgeç' devri-yenile-öncesi yedeğinden döner, süre aşımı → Vazgeç; arşivin kural sürümü kayıt defterinde, yeniden donma arşivin KENDİ kuralıyla, kural farkı Devir Raporu'nda; Yenile YENİ çalışma kimliği alır, Yenile'den sonra Geri Al ilk devrin 'devir öncesi' yedeğine döner — renewedFrom zinciri) + BM-D4C1 (4) (applyRunning + undoRunning + Yenile → TEK 'devir işi' değişkeni; üçüncü değişken eklenmez) + S-YEN-1 = A (bağlı tahsilatın ALTINA düşen kalemde Yenile DURUR, çakışma listesinde tutarlarıyla — örnek: '10.01.2027 tahsilatı 800,00 TL, düzeltilen kalem 600,00 TL'; cari bakiye ve kalem tutarları değişmez) + BM-D4C1 (6) S-YEN-2 İLKEYLE (Yenile'den sonra aynı dönemde gönderilmiş hatırlatma elenir — tutar değişse de) + iki dosyalı okuyucunun 1 M satır belleği (BM-D4A7-2 (7) — ölçüm, bütçe aşılırsa akışlı okuma) + Geri Al / Yenile'nin kilit beklentisi sıfırlamanın yeni kilidiyle tutarlı (BM-D4A12-1 (4)(b)) + Yenile × K'de bekleyen POS (BM-D4C2-0 (3) — yalnız yapı; kabul D4a TUR 14 / D4c TUR 3). Her kesme noktasında şirket YA önceki devir çifti YA yenilenmiş çift (tasarım §2 — ARA DURUM YOK; zorla kesinti testi, ürün koduna kanca eklemeden). KABUL (iki TZ, kalıcı test): Aralık'ta düzeltilen fatura / tahsilat / stok / KDV → Yenile → yeni yılın açılışları devirsiz yolla aynı sayılar (ayırt edici veri — düzeltme yeni yılın açılışını DEĞİŞTİRMELİ; eski açılışla yanlışlıkla aynı çıkmamalı); S-YEN-1 çakışmasında durur ve hiçbir sayı değişmez; Vazgeç / süre aşımı → bayt bayt önceki çift; Yenile → Geri Al → ilk devir öncesi; 100 bin devirli veride Yenile 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0.
D. D5 TUR 2'NİN SUNUCU GİRDİLERİ (MUTLAKA): d5-rapor §11 'D4c TUR 2'YE' 1–5 AYNEN (yukarıda) — (1) yönetici olmayan kullanıcıya arşiv bilgisi (okuma ucu; yazma yetkisi YOK), (2) çek yanıtında arşiv künyesi alanı (etiket + fiş no), (3) uygulanmış devrin ölçülmüş Devir Raporu ucu (ekran / PDF / Excel aynı; sayfa yenilenince Sonuç'ta rapor kaybolmasın — d5-rapor §11 D5 TUR 2'YE 7) + son Geri Al bilgisi, (4) ileti kataloğunda 'Ayarlar › Yıl Sonu Devri' → 'Yönetim › Yıl Sonu Devri' (bütün katalog), (5) arşiv örneğinde yazma bayrakları kapalı — sunucu da reddeder (BM-D5-1 (4)), istemci süzgeci ikinci kat; + Kapatılacak Fatura / Mahsup Et seçicisinin listesinde devir kalemleri (BM-D4A2-1 (2): eski faturanın numarası, tarihi, kalanı; seçilince bağ devir kalemine kurulur — devirli = devirsiz kapanış; tek borç sırasının bağ hedefi D4a TUR 3'te kuruldu, sen yalnız LİSTEYE alanları verirsin); + 'Devir öncesi yedek' satırında ham dosya adı yerine kullanıcı adı / tarih (D5 yeniden koşusu — DÜŞÜK). Her uç için örnek yanıt rapora ('D5 TUR 2'YE' başlığı).
B1. DEVİR KALEMİNE BAĞLI TAHSİLATIN DÜZELTİLMESİ (MUTLAKA; BM-D4A4-1 (4) AYNEN): düzeltme yolu devir kalemi hedefini geçerli bağ sayar; sessiz boşaltma yok; reddedilecekse açık Türkçe cümleyle. KABUL: Aralık faturası 1.000,00 devredildi, Ocak'ta 800,00 tahsilat bağlandı → tahsilat 700,00'e düzeltildi → bağ kalır, kalem kalanı 300,00 (devirsiz dosyada aynı fatura + aynı düzeltme ile AYNI sayılar); tahsilatın carisi değiştirildi → bağ açık cümleyle reddedilir ya da devirsiz yoldaki gibi çözülür (devirsizdeki davranışı ÖNCE ölç, aynısı); eski kod (taban) kırmızısı BEKLENEN NEDENLE (bağ boşalıyor).
B5. AÇIK FATURALAR DEVİRLİ = DEVİRSİZ (BM-DKD4A2345 B5 + BM-D4A9-5 'Faturasız'; S-KD3-3 = a): Açık Faturalar / Genel Bakış / Şirketler Özeti devirli dosyada devredilmiş açık faturayı devirsizdeki gibi gösterir (numara, tarih, kalan); yaşlandırmanın 'Faturasız' sütunu `server/lib/receivable-aging.mjs`'teyse (D4a TUR 13'ün dosyası) KODLAMA — öneri yaması + öneri testi kanıta, 'D4a TUR 14'E'.
K. ÖN DENETİMİN KİLİT HESABI (BM-K4A-1 (1) + BM-K4B1-1 (2)): ön denetimin 'Kural Farkı Fişi' nedeni KİLİT 4b-2'nin tek yer işlevini çağırır (hedef = devrin indireceği gün; aynı üç adım; fiş K−1'i ya da öncesini düzeltiyorsa devir gereksiz durmaz; Ters Kaydet kilitli döneme düşüyorsa ilk adım kilidi geri almak); cümle DEVİR NEDEN DURDU kuralıyla. KABUL: 0 (d)'nin verisi (2.4.9 ve 2.5.1'in gerçek koduyla hazırlanan veri — BM-K4A-2) iki TZ; tek tablo testine (S-DKK4A-1 = A) devir ön denetimi satırı.
G. DEVRİ GERİ AL DÜZELTMELERİ: BM-DKF-0 DÜŞÜK-2 (tarih sütunu olmayan tablolarda silineni sayım görsün; silinen fatura doğru adla) ve DÜŞÜK-3 (güvence cümlesi olanı anlatır); d4a6-rapor §21'in yedi maddesi (fiyat geçmişinin sayımı: ürün kartı değişikliği zaten sayılıyorsa ayrıca gerekmez — doğrula, karar raporda); d4a7-rapor §26; d4a9-rapor §16; d4a10-rapor §18 (7a izi Geri Al → yeniden devir / geri yükleme sonrası AYNI; sıfırlamadan sonra Geri Al); TUR 12 §15 (a). Her madde için önce → sonra + kalıcı test.
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
6. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME: senaryo grubuyla en az iki parça, her parça ≤ ~30 dk) tabanda ve sende; fark satırları birebir mi (TUR 12'nin yöntemi — betikleri `docs/kanit/2026-12-04/d4a12-kahin/`), değişen her satırın nedeni karar numarasıyla — 'kâhinin sonraki bakımına girdi' listesi ayrı (Yenile olayları sürücü eşlemesine — tasarım §8).
7. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — Yenile (yerinde ve iki dosyalı; ön bilgi, başlatma, Bitir, Vazgeç), Geri Al (sayım dahil — d4c1-rapor §9'un ölçüleriyle karşılaştır), Devir Raporu ucu, arşiv bilgisi ucu, Kapatılacak Fatura / Mahsup Et seçicisi, cari hareket düzeltmesi, Açık Faturalar / Genel Bakış / Şirketler Özeti, ön izleme (devirli ve devirsiz); 1 M satırlı arşivde iki dosyalı okuyucunun belleği; "olay döngüsü en çok" ayrıca. Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan 'DOĞRULANMADI' + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra — UTC'de eski önce, İstanbul'da yeni önce; TUR 12'nin hız betikleri (`docs/kanit/2026-12-04/d4a12-hiz/`) ve D4c TUR 1'inkiler (`docs/kanit/2026-12-03/d4c1-*`) başlangıç. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
8. MUTASYON: her yeni kural için en az bir mutant (iki TZ; ayrı kopyada) — Y: Yenile çakışmada durmaz (S-YEN-1'in B'si), arşiv yeni kuralla donar, Yenile eski çalışma kimliğini kullanır, Vazgeç yedeği yanlış seçer, tek kilit yerine iki değişken; D: arşivde yazma bayrağı açık kalır, seçici devir kalemini listelemez; B1: bağ yine boşalır; B5: devir kalemi fatura sayılmaz; K: kilit kuralı yerine 'önce ters kaydedin'; G: silinen satır sayılmaz; yaşayan mutant = eksik test → test eklenir, yeniden koşulur (yaşamaya devam ederse nedeni rapora).
9. TAM `npm test` (ders 41 — Y para çekirdeğine ve ortak katmana (arşiv kipi, takas, defter) dokunur; aşağıdaki ortak kurallardaki 'Tam `npm test` YOK (ana oturum koşar)' satırı BU TUR İÇİN GEÇERSİZ — bu madde onun yerine geçer): bitişte BİR KEZ, DÖRT PARÇA, UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme, her parça ≤ ~30 dk; her parçadan önce `cat /proc/loadavg` — 1 dk yük 4'ün üstündeyse parçayı BAŞLATMA, bekle. TAM test SEYREK kopyada KOŞULMAZ — `git worktree add --detach /dev/shm/d4c2-tam <son commit'in>` TAM kopyasında (+ `ln -s {ANA}/node_modules /dev/shm/d4c2-tam/node_modules`); her kırmızının tabanda da olup olmadığı ve nedeni tabloda; kırmızıyı düzelttiysen o dosyalar SON kodda iki TZ yeniden koşulur.
9.1 KOMŞU TESTLERİ (G2 / ders 10, 58): değişen her işlevin çağıranları uzaklık 2'ye kadar `git grep` ile (TUR 12'nin komşu betiği `docs/kanit/2026-12-04/d4a12-komsu/` başlangıç); liste rapora; kaynak tarayıcıları (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) DAHİL — seyrek kopyada `.github` ve `docs` de olmalı (yoksa tarayıcılar ENOENT ile düşer); iki TZ, son kodda; dosya adlarıyla tek tek sayım; Şirket Verisini Sıfırla, yedek / geri yükleme, iki şirket, mobil özet, WhatsApp Gönderimler komşudur.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs .github .claude package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4c2-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez (yukarıdaki DEVİRSİZ DOSYA). 100 bin veride takaslı devir → Yenile → Geri Al KANCASIZ 'done', her adımdan sonra Mutabakat yeşil, devirli-devirsiz satırları 0 (iki TZ). v2.5.1'in GERÇEK koduyla üretilmiş veride (`test/fixtures/d4a6-v251/` ya da `git worktree add --detach /dev/shm/d4c2-v251 v2.5.1` — SEYREK kopya) devir → Yenile → Geri Al. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — rapor vermeden bitirme.

{KURALLAR_KULLANICI}
{kurallar('d4c2', taban=TABAN)}
{rapor()}
Rapora AYRICA: YENİLE TABLOSU (senaryo · yerinde / iki dosyalı · Bitir / Vazgeç / süre aşımı / kesinti noktası · yeni yılın açılışları (cari / kasa / banka / stok / KDV) · Mutabakat · devirli ↔ devirsiz · iki TZ) + S-YEN-1 çakışma iletisi AYNEN; D TABLOSU (uç · yöntem · örnek yanıt · yetki · devirsizde aynı mı); B1 TABLOSU (düzeltme türü · bağ · kalem kalanı · devirli ↔ devirsiz · taban ↔ sen); B5 TABLOSU (ekran · devirli ↔ devirsiz · taban ↔ sen); K TABLOSU (veri · kilit · fiş günü · ön denetim nedeni ve ilk adımı AYNEN · 4b-2 tek tablo testi satırı); G TABLOSU (madde · önce → sonra · test); DERS 59 TABLOSU; 100 BİN SINIF TABLOSU; devirsiz eşdeğerlik tablosu; GÖÇ (varsa); muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; TAM TEST parça tablosu (başta yük dahil); KOMŞU tablosu (dosya adlarıyla); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden, uyarı ve ret iletisi — AYNEN); KURU BİRLEŞİM sonucu; CI LİSTESİ; 'SONRAKİ DEVİR TURUNA' listesi (yapılmayan B5 / K / G dahil); 'D5 TUR 2'YE' (uç + alan + örnek yanıt + ekranın göstermesi gereken cümleler); D4a TUR 13 / 14 ile kesişen her nokta; KILAVUZ önerisi (Devri Yenile 'nasıl yapılır').
"""

if __name__ == '__main__':
    assert '[doldurulacak' not in D4C2, 'BASLATMA22 doldurulmadı'
    yol = ANA + '/' + DEVAM + '/d4c2-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4C2)
    print('yazıldı', yol, len(D4C2), 'taban', UC)
