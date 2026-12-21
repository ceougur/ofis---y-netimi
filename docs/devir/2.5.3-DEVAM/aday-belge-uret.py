#!/usr/bin/env python3
# 2.5.3 SON ADAY — BELGE ve SÜRÜM görev metni + girdi dosyası (ajan 'aday-belge', yedek dalı claude/ajan-253-aday-belge). Ana oturum, 21.12.2026.
# Örnek: docs/devir/2.5.2-DEVAM/aday-belge-uret.py (2.5.2'nin aynı işi). Önizleme: DENEME=1 TABAN_B=t253-g1d-aday python3 -I docs/devir/2.5.3-DEVAM/aday-belge-uret.py
# Taban etiketi t253-aday-belge-taban = G1d'nin çalışma dalına birleşimi (dk-g1d temiz çıkınca ana oturum koyar; etiket defterine yazılır).
import os, subprocess
ANA_ = '/home/user/ofis---y-netimi'
exec(open(ANA_ + '/docs/devir/2.5.3-DEVAM/ortak.py', encoding='utf-8').read())
DENEME = os.environ.get('DENEME') == '1'
AD = 'aday-belge'
TABAN_B = os.environ.get('TABAN_B', 't253-aday-belge-taban')
BUGUN = os.environ.get('BUGUN', '2026-12-21')


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout


UC = git('rev-parse', TABAN_B + '^{commit}').strip()
assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't253-g1d-aday', TABAN_B], capture_output=True).returncode == 0, 'taban G1d içermiyor'
assert git('show', TABAN_B + ':package.json').count('"version": "2.5.2"') == 1, 'tabanda sürüm 2.5.2 değil'

# ---- girdi dosyası: karar ve madde metinleri AYNEN (kaynak commit'leriyle) ----
PLAN_C = '4728d9403'  # 2.5.3 plan taslağının ilk commit'i — "B n" numaraları bu commit'teki 2.5.2 iş listesinin satırları
IS252 = git('show', PLAN_C + ':docs/2.5.2-IS-LISTESI.md').split('\n')
B = {n: IS252[n - 1] for n in (171, 238, 239, 247)}
assert B[238].startswith('- [2.5.3'), B[238][:30]
assert B[239].startswith('- [2.5.3'), B[239][:30]
assert B[247].startswith('- [2.5.3'), B[247][:30]
assert '(c) kılavuza' in B[171], 'B 171 (c) yok'
PLAN = open(ANA + '/docs/devir/2.5.3-PLAN-TASLAK.md', encoding='utf-8').read().split('\n')
b7 = PLAN.index('### B.7 Kılavuz (L)')
B7 = PLAN[b7:b7 + 6]
assert B7[-1].startswith('| 247 '), B7[-1][:20]
LP = [s for s in PLAN if s.startswith('| **L** Kılavuz')]
assert len(LP) == 1
f1 = PLAN.index('**F-1 (ZORUNLU i) — Gider Ödemesi ↔ Ödeme Hatırlatma sırası.**')
F1 = PLAN[f1:PLAN.index('**F-2 (ZORUNLU ii) — Ödeme Hatırlatma ve Gelir Tablosu / Bilanço ne zaman.**')]
IS252S = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read().split('\n')
S46 = [s for s in IS252S if s.startswith('- BM-SORU-46 ')]
assert len(S46) == 1

GIRDI = '\n'.join([
    '# aday-belge girdisi (2.5.3 son aday — belge ve sürüm; ana oturum 21.12.2026)',
    '',
    'Bu dosyadaki metinler kaynaklarından AYNEN alındı. Kaynak: plan `docs/devir/2.5.3-PLAN-TASLAK.md` ve 2.5.2 iş listesi (plan commit\'i ' + PLAN_C + ' — planın "B n" numaraları o commit\'teki satırlardır).',
    '',
    '## 1. Plan — kılavuz paketi (L)',
    '', *B7, '', LP[0], '',
    '## 2. Maddelerin metni (2.5.2 iş listesi, commit ' + PLAN_C + ', satır 171, 238, 239, 247 — AYNEN)',
    '', 'B 171:', B[171], '', 'B 238:', B[238], '', 'B 239:', B[239], '', 'B 247:', B[247], '',
    '## 3. Kullanıcı kararı — planın sekiz sorusu (2.5.2 iş listesi D BM-SORU-46, AYNEN)',
    '', S46[0], '',
    '## 4. Plan F-1 (Gider Ödemesi ↔ Ödeme Hatırlatma; yanıt B — kılavuz hap bilgisi), AYNEN',
    '', *F1,
])
for yasak in ('/tmp/claude-0', 'scratchpad', '.pem'):
    assert yasak not in GIRDI, 'girdi dosyasında yasak söz: ' + yasak

IST = f"""Sen DestekOfis projesinde 2.5.3 SON ADAYININ BELGE ve SÜRÜM ajanısın (eforun high). Programın davranışını DEĞİŞTİRMEZSİN; yalnız sürüm numarası, CHANGELOG, değişiklik belgesi, kullanım kılavuzu (HTML + PDF) ve onları okuyan testlerin sürüm satırları. Sunucu ve istemci koduna (`server/**`, `client/assets/**`), testlerin para / devir mantığına, `.github/**` ve `tools/**`'a DOKUNMA.

{hazirlik(AD, kod=False, taban=TABAN_B, taban_ne="2.5.3 son aday ağacı: çalışma dalı + kart görünümü ailesinin son turu (G1d) birleşimi")}
3. BU GÖREVDE Hazırlık 2'nin 'iş listelerinin başka bölümleri okunmaz' kuralı GEÇMEZ (belge işi bütün sürümü anlatır). Şunları da oku: CLAUDE.md'nin 'Kullanım kılavuzu', 'Yazım düzeni', 'Sürüm teslim düzeni' bölümleri ve kalıcı ürün kararlarındaki 'Sürüm notu KISA' maddesi; 2.5.2'nin belge işi — `git log --oneline t252-aday-belge-taban..t252-aday-belge` commit'leri (CHANGELOG.md, package.json, package-lock.json, kılavuz HTML, docs/2.5.2-DEGISIKLIKLER.md farkları — biçim ÖRNEĞİ) ve 2.5.2 belge ajanının raporu `docs/devir/2.5.2-DEVAM/aday-belge-rapor.md` (yalnız yöntem için); `docs/2.5.2-DEGISIKLIKLER.md` (düzen örneği); 2.5.3 iş listesi `docs/devir/2.5.3-IS-LISTESI.md` — A (kapsam ve her paketin durumu), B'de 'BİLİNEN SINIR' geçen satırlar, C'de YANITLANDI satırları ve D'de 'kılavuz' / 'Kılavuz' / 'KILAVUZ' geçen satırlar (yalnız kullanıcıya görünen davranışı belirleyenleri kullan) — satırlar ÇOK uzun: python ile satır satır oku, düzenli ifadeli grep TAKILIR (CLAUDE.md KOPMA KURTARMA notu); 2.5.3 paket raporlarındaki 'kılavuz metni önerisi' bölümleri (`{DEVAM}/*-rapor.md`; yalnız o bölümler). OKUMA: kâhin model dosyaları (`test/bagimsiz/**`), `docs/erp/BILANCO.md`, büyük kanıt klasörleri (`docs/kanit/**`) ve görev metinleri (`{DEVAM}/*-istem.txt`).

## İşler
1. SÜRÜM 2.5.3: package.json ve package-lock.json (yalnız kök sürüm alanları — `npm version` KOŞMA; elle, 2.5.2'deki gibi); kılavuzdaki sürüm yazısı (kapak + dip not); sürüm NUMARASINI denetleyen testler varsa (`git grep -n "2\\.5\\.2"` ile test/ ve tools/ içinde — yalnız güncel sürüm numarası denetimleri; eski sürüm göçü, v2.5.1 / v2.5.2 etiketiyle veri üreten testler ve fikstür adlarına DOKUNMA) gerekiyorsa güncelle ve rapora tek tek listele (dosya:satır, neden).
2. CHANGELOG.md: en üste '## 2.5.3 — <kısa başlık>' ve 2.5.2 biçiminde iki madde ('Yeni:' ve 'İyileştirmeler:'; yeni özellik yoksa yalnız 'İyileştirmeler:' — boş madde yazma), KISA (kullanıcı kararı 11.10.2026: sürüm notu kısa — iki üç satır; ayrıntı docs/2.5.3-DEGISIKLIKLER.md'de). İçerik — kullanıcının GÖRDÜĞÜ değişiklikler, iş listesi A'dan (2.5.3 çekirdeği: Dönem Kilidi, iadenin kestiği taksit, KDV ve devir ön denetimi, taksit kartı görünümü, devir / kilit ekranları, devirli rapor sayıları — A'da gerçekten yapılmış olanlar). 2.5.4'e ve sonraya bırakılanlar (Ödeme Hatırlatma, Gider Ödemesi kodu, Gelir Tablosu / Bilanço, iş listesi B'de 'SONRAKİ SÜRÜME' olanlar) 2.5.3'te YOK (yazma).
3. docs/2.5.3-DEGISIKLIKLER.md (2.5.2 belgesinin düzeninde; kullanıcının göreceği diliyle): özet, ayrıntılı değişiklikler (bölüm bölüm; ekran adlarıyla — adlar kodda `git grep` ile bulunur, ekrandakiyle AYNI yazılır) + BİLİNEN SINIRLAR (iş listesi B'nin ve C'nin bu sürüme özgü, KULLANICIYI ilgilendiren BİLİNEN SINIR satırları — kullanıcının fark edeceği davranış ve ne yapacağı; test / kâhin / sürücü iç işleri, hız ayrıntısı, iç kodlar ve dosya adları YAZILMAZ; girdi §4'ün 'Bedeli' cümlesindeki karşılıksız ödeme sınırı ve kılavuzdaki yolu DAHİL). Belgenin sonuna DENENEN / DENENMEYEN ana oturumca teslimde eklenir (boş başlık bırakma). Her iddia iş listesindeki bir satıra (karar / kapsam) ya da kılavuza dayanır; programda doğrulamadığın davranış iddiasını raporun DOĞRULANMADI'sına yaz.
4. KILAVUZ (`docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html`) — girdi dosyasındaki L maddeleri:
   - B 238: madde başları DÜZ YAZI kalır — kalın istenmedi (BAŞ MİMAR KARARI, 2.5.2'deki kararın sürmesi; kalın yazım metin denetimine istisna ister, o test aracına dokunmak bu sürümün işi değil). İş yok; rapora '238: düz kalır' yaz.
   - B 239: dört öneriyi KODDAN doğrula (ret / uyarı iletilerini `git grep` ile bul; iletinin metni ve hangi durumda çıktığı) ve doğrulananları ilgili bölüme kısa 'nasıl yapılır / ne olur' cümlesiyle ekle; doğrulanamayanı EKLEME — rapora 'DOĞRULANMADI' ve nedeni.
   - B 247: 'Devir durursa' maddesine not — 2.5.3'te KDV ve devir ön denetimi değişti (iş listesi A ve D'nin ilgili satırları); notun bugünkü programla doğru olup olmadığını koddan / kararlardan doğrula, cümleyi bugünkü davranışa göre yaz.
   - B 171 (c) + girdi §3 F-1 = B, F-7 = A: 'faturasız gider ödemesi (kira vb.) nasıl girilir' hap bilgisi — B 171'deki iki doğru yol (cari tutulmayacaksa Banka '+ Diğer İşlem → Diğer Gider', tekrarlayan için '+ Planlı İşlem'; cari tutulacaksa önce yükümlülük — Hizmet ve Gider Alışı faturası ya da Alacak Yaz — sonra Ödeme); düğme / pencere adlarını koddan doğrula (ekrandaki adla AYNI); 770 / 659 ipucu ancak programda VARSA anılır (yoksa yazma).
   - Ayrıca D'deki ve 2.5.3 paket raporlarındaki kılavuz önerilerinin her birinin kılavuzda karşılığı var mı denetle (rapora tablo: öneri kaynağı → kılavuzdaki cümle / EKLENDİ / GEREKSİZ + neden); eksikleri ilgili bölüme kısa 'nasıl yapılır' cümleleriyle ekle (aynı konuda yenisi eskisinin YERİNE geçer).
   - Kılavuz kuralı (CLAUDE.md): yalnız kullanıcıyı ilgilendiren kısa bilgi; sürüm notu, '2.5.3'te …' anlatımı ve teknik bilgi YOK; yazım düzeni. Devirle ilgili cümlelerde aşağıdaki DEVİR NEDEN DURDU kuralı.
5. PDF (ders 42): `node docs/kilavuz/pdf-uret.mjs docs/kilavuz DestekOfis-Kullanim-Kilavuzu && cp docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf client/kilavuz/`, sonra `node docs/kilavuz/pdf-denetle.mjs` (tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; `playwright install` YOK; pdfinfo / pdftotext / pdfimages gerekir). Üretilen PDF'in yeri client/kilavuz/ (izlenen dosya); docs/kilavuz altındaki PDF izlenmez.
6. TESTLER: kılavuzu / CHANGELOG'u / sürümü / DEGISIKLIKLER'i okuyan testler (`git grep -ln "Kullanim-Kilavuzu\\|CHANGELOG\\|DEGISIKLIKLER" test/` — e2e koşucusu run.mjs hariç) + test/yazim-duzeni.test.mjs + test/static.test.mjs + test/ci-kapi-listesi.test.mjs + test/platform-tasinabilirlik.test.mjs + `npm run test:kilavuz-metin` (ekran senaryosu) + pdf-denetle — hepsi yeşil; her koşu `HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR={SP}/{AD}/kanit bash {SP}/yuk-kilit.sh node tools/kanit.mjs kos {AD}-<ad> -- <komut>` ile; kanıt `docs/kanit/{BUGUN}/{AD}-*` (ham çıktı), ayrı 'Kanıt:' commit'iyle. Sonuç gerçek çıkış kodu + `# tests/pass/fail` sayısından okunur (ders 2). Tam `npm test` YOK (ana oturum ve CI koşar — CLAUDE.md ÖZ ELEŞTİRİ (3)).

## Kabul
A sürüm her yerde 2.5.3 (sürüm denetimi tablosu: dosya → eski → yeni); B CHANGELOG kısa ve doğru (metni rapora AYNEN); C DEĞİŞİKLİKLER + BİLİNEN SINIRLAR eksiksiz (her madde → kaynak satırı tablosu: iş listesi bölümü + satırın başı); D kılavuz eklemeleri L maddeleri ve öneri metinleriyle eşleşir (madde → kılavuzdaki cümle → koddaki ileti / ad), PDF üretildi ve denetlendi (sayfa sayısı, sha256); E ilgili testler yeşil (sayılarla). ANA YANIT (aşağıdaki kurala göre) = sürüm + CHANGELOG + DEĞİŞİKLİKLER + kılavuz eklemeleri commit'li; PDF ve testler sonra. HEDEF SÜRE ~2 saat; 3 saati aşma.

{KURALLAR_KULLANICI}

{DEVIR_NEDEN}

{kurallar(AD, kod=False, taban=TABAN_B)}
- Bu görevde İZİNLİ yollar: package.json ve package-lock.json'ın YALNIZ kök sürüm alanları; CHANGELOG.md; docs/2.5.3-DEGISIKLIKLER.md; docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html; client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf; sürüm numarası denetleyen testlerin yalnız sürüm satırları; `{DEVAM}/{AD}-rapor.md`; `docs/kanit/{BUGUN}/{AD}-*`. Başka yol gerekiyorsa DUR — raporda 'BAŞ MİMAR KARARI GEREKİYOR'.
- Koşular `TMPDIR={SP}/{AD}/tmp` ile; yük `cat /proc/loadavg` 4'ün üstündeyse tek seferlik bekle. Dosya adında Windows'ta açılmayan karakter olmaz (ders 33). Kullanıcıya görünen adlar yazım düzenine uyar (CLAUDE.md 'Yazım düzeni').

## Rapor (son iletin; Türkçe)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve üç-beş cümlelik sonuç; değişen dosyalar; sürüm denetimi tablosu; CHANGELOG metni AYNEN; DEĞİŞİKLİKLER'in bölüm listesi + kaynak eşleştirme tablosu; BİLİNEN SINIRLAR listesi (kaynak satırının başıyla); kılavuz tablosu (L maddeleri + öneriler); PDF (sayfa sayısı, sha256) ve testlerin sayıları; KULLANICIYA SORULMALI (varsa); BAŞ MİMAR KARARI GEREKİYOR (varsa); SONRAKİ SÜRÜME; DOĞRULANMADI; commit listesi; yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-{AD}`).
"""
for yasak in ('/tmp/claude-0', 'scratchpad', '.pem', 'claude-opus', 'Opus', 'Fable'):
    assert yasak not in IST, 'görev metninde yasak söz: ' + yasak

if __name__ == '__main__':
    if DENEME:
        on = '/tmp/claude-0/s/464153500745/scratchpad/'
        open(on + 'aday-belge-girdi-ONIZLEME.md', 'w', encoding='utf-8').write(GIRDI + '\n')
        open(on + 'aday-belge-istem-ONIZLEME.txt', 'w', encoding='utf-8').write(IST)
        print('ÖNİZLEME yazıldı', len(GIRDI), len(IST), 'taban', TABAN_B, UC[:9])
    else:
        open(ANA + '/' + DEVAM + '/aday-belge-girdi.md', 'w', encoding='utf-8').write(GIRDI + '\n')
        open(ANA + '/' + DEVAM + '/aday-belge-istem.txt', 'w', encoding='utf-8').write(IST)
        print('yazıldı', len(GIRDI), len(IST), 'taban', TABAN_B, UC[:9])
