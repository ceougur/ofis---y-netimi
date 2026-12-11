#!/usr/bin/env python3
# 2.5.2 SON ADAY — BELGE ve SÜRÜM görev metni: aday-belge-istem.txt (ajan 'aday-belge', yedek dalı claude/ajan-252-aday-belge). Ana oturum, 11.12.2026.
# Örnek: docs/devir/2.5.1-DEVAM/aday-belge-uret.py (2.5.1'in aynı işi). Önizleme: DENEME=1 python3 -I docs/devir/2.5.2-DEVAM/aday-belge-uret.py
import os, subprocess
ANA_ = '/home/user/ofis---y-netimi'
exec(open(ANA_ + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
DENEME = os.environ.get('DENEME') == '1'
AD = 'aday-belge'
TABAN_B = 't252-aday-belge-taban'


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


UC = git('rev-parse', TABAN_B + '^{commit}')
assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't252-son-mm1', TABAN_B], capture_output=True).returncode == 0, 'taban son-mm1 içermiyor'
assert git('show', TABAN_B + ':package.json').count('"version": "2.5.1"') == 1, 'tabanda sürüm 2.5.1 değil'

IST = f"""Sen DestekOfis projesinde 2.5.2 SON ADAYININ BELGE ve SÜRÜM ajanısın (eforun high). Programın davranışını DEĞİŞTİRMEZSİN; yalnız sürüm numarası, CHANGELOG, değişiklik belgesi, kullanım kılavuzu (HTML + PDF) ve onları okuyan testler. Aynı anda başka ajanlar aday kodunu inceliyor / düzeltiyor — sunucu ve istemci koduna (`server/**`, `client/assets/**`), testlerin para / devir mantığına, `.github/**` ve `tools/**`'a DOKUNMA.

{hazirlik(kod=False, taban=TABAN_B, taban_ne="son aday ağacı: çalışma dalı + son adayın tek düzeltme turunun MM-1 kısmı (Devri Yenile'de durma) + CI listesi + kılavuza Devri Yenile 'durursa' maddesi")}
3. Sonra oku (Hazırlık 2'deki 'A tablosunda yalnız kendi satırın' ve 'SONRAKI-SURUM-AKTARIM.md' bu görevde geçmez — A'nın tamamını oku, aktarım belgesi gerekmez): CLAUDE.md'nin 'Kullanım kılavuzu', 'Yazım düzeni', 'Sürüm teslim düzeni' bölümleri ve kalıcı ürün kararlarındaki 'Sürüm notu KISA' maddesi; 2.5.1'in aday belge commit'i 4725ae928 (`git show --stat 4725ae928` ve CHANGELOG.md, package.json, package-lock.json, kılavuz HTML, docs/2.5.1-DEGISIKLIKLER.md farkı — biçim ÖRNEĞİ) ve 2.5.1 belge ajanının raporu `docs/devir/2.5.1-DEVAM/aday-belge-rapor.md` (yalnız yöntem için); `docs/2.5.1-DEGISIKLIKLER.md` (düzen örneği); `docs/devir/DEVIR-PLANI.md` (devrin kullanıcıya görünen işleyişi — Ön İzleme, ön denetim, devir, Devir Raporu, arşiv yılı, Devri Geri Al, Devri Yenile); kılavuzun Yıl Sonu Devri / Dönem Kilidi / KDV bölümleri; iş listesi `docs/2.5.2-IS-LISTESI.md` — A (kapsam, SÜRDÜRME PLANI, DURUM ÖZETİ), B'de 'BİLİNEN SINIR' ya da 'SONRAKİ SÜRÜM' geçen satırlar, D'de 'KILAVUZ' / 'Kılavuz' / 'kılavuz' geçen satırlar, C'de YANITLANDI satırları (yalnız kullanıcıya görünen davranışı belirleyenleri kullan) — satırlar ÇOK uzun: python ile satır satır oku, düzenli ifadeli grep TAKILIR (CLAUDE.md KOPMA KURTARMA notu). OKUMA: kâhin model dosyaları (`test/bagimsiz/**`) ve `docs/erp/BILANCO.md`; büyük kanıt klasörlerini (`docs/kanit/**`) ve öbür ajanların görev metinlerini / raporlarını gerekmedikçe açma (bağlamını boşa doldurur).

## İşler
1. SÜRÜM 2.5.2: package.json ve package-lock.json (yalnız kök sürüm alanları — `npm version` KOŞMA; elle, 4725ae928'deki gibi); kılavuzdaki sürüm yazısı (kapak + dip not); sürüm NUMARASINI denetleyen testler varsa (`git grep -n "2\\.5\\.1"` ile test/ ve tools/ içinde — yalnız güncel sürüm numarası denetimleri; eski sürüm göçü, v2.5.1 etiketiyle veri üreten testler ve fikstür adlarına DOKUNMA) gerekiyorsa güncelle ve rapora tek tek listele (dosya:satır, neden).
2. CHANGELOG.md: en üste '## 2.5.2 — <kısa başlık>' ve 2.5.1 biçiminde iki madde ('Yeni:' ve 'İyileştirmeler:'), KISA (kullanıcı kararı 11.10.2026: sürüm notu kısa — iki üç satır; ayrıntı docs/2.5.2-DEGISIKLIKLER.md'de). İçerik — kullanıcının GÖRDÜĞÜ değişiklikler: Yıl Sonu Devri (Ön İzleme, devri durduran nedenlerin açık Türkçe cümleleri, devir, Devir Raporu, geçen yılın arşivi, Devri Geri Al, Devri Yenile ile devirden sonra geçen yılı düzeltme), Dönem Kilidi'nin devirle ilişkisi, KDV mahsubu ve devir, POS / iade / Excel kartlarının yeni yıla taşınması — iş listesi A'dan ve kılavuzdan. Ödeme Hatırlatma, Gider Ödemesi, Gelir Tablosu / Bilanço ve 'SONRAKİ SÜRÜME' bırakılan işler 2.5.2'de YOK (yazma).
3. docs/2.5.2-DEGISIKLIKLER.md (2.5.1 belgesinin düzeninde; kullanıcının göreceği diliyle): özet, ayrıntılı değişiklikler (bölüm bölüm) + BİLİNEN SINIRLAR (iş listesi B'nin bu sürüme özgü, KULLANICIYI ilgilendiren BİLİNEN SINIR satırları — kullanıcının fark edeceği davranış ve ne yapacağı; test / kâhin / sürücü iç işleri, hız ayrıntısı, iç kodlar ve dosya adları YAZILMAZ). Mahsuptan sonra AZALAN Aralık KDV'si (açık soru S-DKSON-1) hakkında HİÇBİR ŞEY yazma — ana oturum kullanıcının yanıtından sonra ekler; belgenin sonuna DENENEN / DENENMEYEN de ana oturumca teslimde eklenir (boş başlık bırakma). Her iddia iş listesindeki bir satıra (karar / kapsam) ya da kılavuza dayanır; programda doğrulamadığın davranış iddiasını raporun DOĞRULANMADI'sına yaz (gerekiyorsa `git grep` ile ileti / düğme adını kodda bul — adlar ekrandakiyle AYNI yazılır).
4. KILAVUZ (`docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html`): D'deki kılavuz önerilerinin her birinin kılavuzda karşılığı var mı denetle (rapora tablo: öneri satırı → kılavuzdaki cümle / EKLENDİ / GEREKSİZ + neden); eksikleri ilgili bölüme kısa 'nasıl yapılır' cümleleriyle ekle (aynı konuda yenisi eskisinin YERİNE geçer). Devri Yenile bölümündeki 'Bitir'e bastığınızda yenileme durursa …' maddesini ana oturum ekledi — metnine DOKUNMA (yalnız yazım düzeni hatası görürsen rapora yaz). Kılavuz kuralı (CLAUDE.md): yalnız kullanıcıyı ilgilendiren kısa bilgi; sürüm notu, '2.5.2'de …' anlatımı ve teknik bilgi YOK; yazım düzeni.
5. PDF (ders 42): `node docs/kilavuz/pdf-uret.mjs docs/kilavuz DestekOfis-Kullanim-Kilavuzu && cp docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf client/kilavuz/`, sonra `node docs/kilavuz/pdf-denetle.mjs` (tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; `playwright install` YOK; pdfinfo / pdftotext / pdfimages gerekir). Üretilen PDF'in yeri client/kilavuz/ (izlenen dosya); docs/kilavuz altındaki PDF izlenmez.
6. TESTLER: kılavuzu / CHANGELOG'u / sürümü / DEGISIKLIKLER'i okuyan testler (`git grep -ln "Kullanim-Kilavuzu\\|CHANGELOG\\|DEGISIKLIKLER" test/`) + test/yazim-duzeni.test.mjs + test/static.test.mjs + test/ci-kapi-listesi.test.mjs + test/platform-tasinabilirlik.test.mjs + `npm run test:kilavuz-metin` (ekran senaryosu) + pdf-denetle — hepsi yeşil; her koşu `HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR={SP}/{AD}/kanit bash {SP}/yuk-kilit.sh node tools/kanit.mjs kos {AD}-<ad> -- <komut>` ile; kanıt `docs/kanit/2026-12-11/{AD}-*` (ham çıktı), ayrı 'Kanıt:' commit'iyle. Sonuç gerçek çıkış kodu + `# tests/pass/fail` sayısından okunur (ders 2). Tam `npm test` YOK (ana oturum ve CI koşar — CLAUDE.md ÖZ ELEŞTİRİ (3)).

## Kabul
A sürüm her yerde 2.5.2 (sürüm denetimi tablosu: dosya → eski → yeni); B CHANGELOG kısa ve doğru (metni rapora AYNEN); C DEĞİŞİKLİKLER + BİLİNEN SINIRLAR eksiksiz (her madde → kaynak satırı tablosu: iş listesi bölümü + satırın başı); D kılavuz eklemeleri öneri metinleriyle eşleşir, PDF üretildi ve denetlendi (sayfa sayısı, sha256); E ilgili testler yeşil (sayılarla). HEDEF SÜRE ~2 saat; 3 saati aşma.

{KURALLAR_KULLANICI}

{kurallar(AD, kod=False, taban=TABAN_B)}
- Bu görevde İZİNLİ yollar: package.json ve package-lock.json'ın YALNIZ kök sürüm alanları; CHANGELOG.md; docs/2.5.2-DEGISIKLIKLER.md; docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html; client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf; sürüm numarası denetleyen testlerin yalnız sürüm satırları; `{DEVAM}/{AD}-rapor.md`; `docs/kanit/2026-12-11/{AD}-*`. Başka yol gerekiyorsa DUR — raporda 'BAŞ MİMAR KARARI GEREKİYOR'.
- Koşular `TMPDIR={SP}/{AD}/tmp` ile; yük `cat /proc/loadavg` 4'ün üstündeyse tek seferlik bekle. Dosya adında Windows'ta açılmayan karakter olmaz (ders 33). Kullanıcıya görünen adlar yazım düzenine uyar (CLAUDE.md 'Yazım düzeni').

## Rapor (son iletin; Türkçe)
EN BAŞTA üç-beş cümlelik sonuç; değişen dosyalar; sürüm denetimi tablosu; CHANGELOG metni AYNEN; DEĞİŞİKLİKLER'in bölüm listesi + kaynak eşleştirme tablosu; BİLİNEN SINIRLAR listesi (B satırının başıyla); kılavuz öneri tablosu; PDF (sayfa sayısı, sha256) ve testlerin sayıları; KULLANICIYA SORULMALI (varsa); BAŞ MİMAR KARARI GEREKİYOR (varsa); DOĞRULANMADI; commit listesi; yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`).
"""

if __name__ == '__main__':
    yol = ('/tmp/claude-0/s/464153500745/scratchpad/aday-belge-istem-ONIZLEME.txt' if DENEME else ANA + '/' + DEVAM + '/aday-belge-istem.txt')
    open(yol, 'w', encoding='utf-8').write(IST)
    print('yazıldı', yol, len(IST), 'taban', UC[:9])
