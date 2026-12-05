#!/usr/bin/env python3
# 2.5.2 — kapsayıcı yenilenince (05.12.2026 ~15:30 UTC) kesilen D4a TUR 14 ve D4c TUR 4 ajanlarının SÜRDÜRME görev metinleri.
# Kullanıcı 05.12.2026, AYNEN: "önerini uygula, herşeyi kaldığı yerden devam et" (S-ORTAM-1 = A).
# Yöntem: kesilen ajanlara gönderilmiş (okunmuş, depodaki) görev metni AYNEN + başa SÜRDÜRME bölümü; yalnız eski not defteri yolu yenisiyle değişir.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/surdurme-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.2-DEVAM'
ESKI_SP = '/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad'
YENI_SP = '/tmp/claude-0/s/464153500745/scratchpad'

def uc(etiket):
    r = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', etiket], capture_output=True, text=True)
    assert r.returncode == 0, 'etiket yok: ' + etiket
    return r.stdout.strip()

def rapor_suren(etiket, ad):
    r = subprocess.run(['git', '-C', ANA, 'show', f'{etiket}:{DEVAM}/{ad}-rapor.md'], capture_output=True, text=True)
    assert r.returncode == 0, 'rapor taslağı yok: ' + ad
    for satir in r.stdout.split('\n'):
        if satir.startswith('SÜREN KOŞU:'):
            return satir
    return 'SÜREN KOŞU satırı yok'

KALAN = {
    'd4a14': "Taslağın 'SÜREN KOŞU' satırına göre kalanlar: komşu testlerin İSTANBUL parçaları (UTC parçaları ve hız iki TZ kanıtta — yeniden KOŞMA), kâhin zinciri (`npm run test:kahin-cari`, `npm run test:kahin-defter`) iki TZ, ilgili uçtan uca senaryolar iki TZ, kuru birleşim (çalışma dalı + `origin/claude/ajan-252-d4c4`); sonra raporun boş / yer tutucu bölümleri ve SÜREN KOŞU satırının kaldırılması.",
    'd4c4': "Taslağın son commit'ine göre kalanlar ('bütün başlıklar ... yer tutucuları bekliyor'): kâhin cari / sürücü koşuları, komşu testlerin İSTANBUL parçaları (UTC dört parça 5.161 / 5.161 ve hız kanıtta — yeniden KOŞMA), ilgili uçtan uca senaryolar iki TZ, kuru birleşim (çalışma dalı + `origin/claude/ajan-252-d4a14`); sonra raporun yer tutucuları (⟨UÇ⟩ dahil).",
}

def surdurme(ad, etiket, tur):
    u = uc(etiket)
    return f"""## SÜRDÜRME (ÖNCE BUNU OKU — aşağıdaki görev metninin 'Hazırlık' 1. adımının yerine geçer)
Bu görev daha önce başka bir ajana verildi; kapsayıcı 05.12.2026 ~15:30 UTC'de YENİLENDİ, o ajan rapor vermeden kesildi (çalışma ağacı, /dev/shm kopyaları ve eski not defteri SİLİNDİ). Yaptığı her şey yedek dalında: `origin/claude/ajan-252-{ad}` = yerel etiket `{etiket}` = {u}. Sen {tur}'ü KALDIĞI YERDEN sürdürüyorsun (kullanıcı 05.12.2026, AYNEN: "önerini uygula, herşeyi kaldığı yerden devam et").
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {etiket}`; `git log --oneline -1` = {u} doğrula; değilse DUR ve bildir. `ln -s {ANA}/node_modules node_modules`. Yedek dalına gönderim AYNEN `git push origin HEAD:refs/heads/claude/ajan-252-{ad}` (dal senin ucunun atasıdır — ileri gönderim; ZORLAMA yok).
2. ÖNCE oku: `{DEVAM}/{ad}-rapor.md` (taslak; {rapor_suren(etiket, ad)!r}) ve `{DEVAM}/{ad}-tasarim.md`, `git log --oneline t252-d4a14-taban..HEAD`, `docs/kanit/2026-12-05/{ad}-*` (hangi koşunun kanıtı VAR). Kanıtı commit'li olan koşu YENİDEN KOŞULMAZ; kanıtı olmayan ya da yarım kalan parça baştan koşulur (TEST BÖLME kuralı).
3. KALAN: {KALAN[ad]}
4. KAPSAM DARALTIR, GENİŞLETMEZ: taslakta 'DUR — BAŞ MİMAR KARARI GEREKİYOR', 'SONRAKİ DEVİR TURUNA' ya da 'YAPILMADI' yazan iş bu turda KODLANMAZ (rapordaki hâliyle kalır); yeni kod yalnız kalan koşularda yeniden üretilmiş bir kırmızı çıkarsa ve kendi değişikliğinin sonucuysa — o zaman nedeni rapora yazılır.
5. ORTAM (yeni kapsayıcı, 05.12 ~16:00 UTC): 4 çekirdek, yük ~0,2, bellek boş ~15 GB, disk boş ~59 GB; paralel ajan: {'D4c TUR 4 (sürdürme)' if ad == 'd4a14' else 'D4a TUR 14 (sürdürme)'}. Yeni not defteri {YENI_SP} (aşağıdaki metindeki not defteri yolları buna çevrildi): `yuk-kilit.sh` sarıcısı, `olcum.lock`, `pw-1194` tarayıcı bağlantıları orada (deneme açılışı geçti). Ana oturumun 100 binlik ölçüm verisi YOK — hız zaten ölçüldü; yeniden ölçme.
6. Aşağıdaki görev metnindeki 'ORTAM' ve 'ÇALIŞAN PARALEL AJAN' satırlarının sayı ve saatleri eskidir; dosya sınırları (kim neyi YAZAR) AYNEN geçerlidir.

---- ASIL GÖREV METNİ (değiştirilmeden; yalnız not defteri yolu yeni) ----

"""

if __name__ == '__main__':
    for ad, etiket, tur in (('d4a14', 't252-d4a14-yarim', 'D4a TUR 14'), ('d4c4', 't252-d4c4-yarim', 'D4c TUR 4')):
        asil = open(f'{ANA}/{DEVAM}/{ad}-istem.txt', encoding='utf-8').read()
        n = asil.count(ESKI_SP)
        metin = surdurme(ad, etiket, tur) + asil.replace(ESKI_SP, YENI_SP)
        assert ESKI_SP not in metin
        yol = f'{ANA}/{DEVAM}/{ad}s-istem.txt'
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'eski yol değişimi', n)
