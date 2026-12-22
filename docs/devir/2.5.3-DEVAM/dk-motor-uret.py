#!/usr/bin/env python3
# 2.5.3 — DAR KONTROL dk-motor: mutabakat motorunun kapsayan Mevcut Borç kartı sınıfı (Uzun Doğrulama #6003 tohum 2 / 3). Görev metni + karar metinleri üreticisi (ana oturum, 22.12.2026).
# Karar metinleri belgelerden AYNEN çekilir (elle özet yok). Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dk-motor-uret.py
import subprocess

ANA = '/home/user/ofis---y-netimi'
DEV = ANA + '/docs/devir/2.5.3-DEVAM'
TABAN, ADAY = '2e0391cf5', 'b7ca1a90a'


def git(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout


assert git('rev-parse', '--short=9', ADAY + '^').strip() == TABAN
DOSYALAR = git('diff', '--name-only', TABAN, ADAY).strip().split('\n')
assert set(DOSYALAR) == {'test/mutabakat/kos.mjs', 'test/mutabakat/motor.mjs', 'test/p1-motor-k8-253.test.mjs'}, DOSYALAR


def oku(p):
    return open(p, encoding='utf-8').read()


def parca(p, bas, son):
    m = oku(p)
    a = m.index(bas)
    return m[a:m.index(son, a)].rstrip()


KB1B, KB1C = DEV + '/kb1b-kararlar.md', DEV + '/kb1c-kararlar.md'
S118 = [l for l in oku(ANA + '/docs/2.5.0-IS-LISTESI.md').split('\n') if 'S118 (PARA KURALI' in l]
assert len(S118) == 1
S118_CEVAP = [l for l in oku(ANA + '/docs/2.5.0-IS-LISTESI-KAYIT.md').split('\n') if 'S118 = B, S119 = C' in l]
assert S118_CEVAP

GIRDI = f"""# DAR KONTROL dk-motor — KARAR METİNLERİ (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

Fark: {TABAN} → {ADAY} (üç TEST dosyası; program kodu değişmedi). Karar metinleri aşağıda AYNEN; içlerindeki örnekler ölçüttür. Seçilmeyen şıkkın cümlesi kural DEĞİLDİR.

## 1. S118 = B — tahsilat sınırı kural olarak kartın KENDİ kalanından (2.5.0)
{S118[0].strip()}

Yanıt satırı: {S118_CEVAP[0].strip()}

## 2. KS41-2 = B — istisna: faturayı içine alan Mevcut Borç kartı + kilit varken yazılan iade
{parca(KB1B, '**KS41-2 —', 'KÂHİNE DÜŞEN:')}

## 3. KS42-1 = A — aynı sınıfta kart seçilmeden alınan paranın payı
{parca(KB1C, '1. **KS42-1 —', 'KÂHİNE DÜŞEN:')}

## 4. ÖLÇÜLEN İKİ KIRMIZI (Uzun Doğrulama #6003; commit {TABAN}; eski motorla)
- Tohum 3, işlem 2749 (GitHub günlüğü ve yerel iz aynı): Mevcut Borç kartı (kayıt 03.10.2026, toplam 6.734, karttan ödenen 5.530,17) — kendi kalanı 1.203,83, görünen Kalan 0, kart penceresinin tahsilat
  sınırı 1.203,83. Program 1.263,92'yi 'plan-overpay' ile reddetti; motor 'plan-paid' bekliyordu. Kilit varken yazılmış iki iade var: 05.10'da 20.674,11 (19.09 tarihli, kesilirken çekle TAMAMI ödenmiş
  fatura) ve 22.10'da 1.054,00 (29.08 tarihli, 31.08'de — kart açılmadan önce — kapanmış fatura). İki iade belgesinde de kartın kapsam kaydı yok.
- Tohum 2, işlem 3223 (GitHub günlüğü): Mevcut Borç kartına (toplam 7.431,68) 3.636,44 tahsilatı program KABUL etti; motor 'plan-overpay' bekliyordu.
"""

ISTEM = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin. Konu YALNIZ bir TEST MODELİ farkı: rastgele işlem koşusunun (mutabakat motoru) 'kapsayan Mevcut Borç kartı' sınıfı daraltıldı. Farkı ana oturum yazdı. İddiası: program doğru, motorun eski sınıfı gereğinden genişti; yeni sınıf karar metinlerine uyuyor, yeni yalancı kırmızı üretmez ve gerçek bir program hatasını gizlemez. İşin bu iddiayı çürütmeye çalışmak; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (dersler 1–61 — özellikle 3, 5, 6, 7, 13, 38, 40, 59; 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 (senin kuralların), karar metinleri `/home/user/ofis---y-netimi/docs/devir/2.5.3-DEVAM/dk-motor-girdi.md` (TAMAMI, bu mutlak yoldan). OKUMA (bağımsızlık): `docs/devir/2.5.3-DEVAM/` altında bu görev metni, girdi ve kendi raporun DIŞINDAKİ dosyalar; 2.5.3 iş listesi ve KAYIT; `docs/devir/2.5.4-PLAN-TASLAK.md`; `test/bagimsiz/**`; öbür ajan / ana oturum yedek dalları; `/root/destek-ortam/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); commit iletilerinin gövdesi. Farktaki test ve yorumları okursun; gerekçelerini kanıt sayma.

KAPSAM (DURMA KURALI): depo /home/user/ofis---y-netimi; kendi ağacında `git checkout -q --detach {ADAY}`, `git log --oneline -1` ile doğrula; `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK). FARK: `git diff {TABAN}..{ADAY}` (üç dosya: `test/mutabakat/motor.mjs`, `test/mutabakat/kos.mjs`, `test/p1-motor-k8-253.test.mjs`). Program kodu bu farkta YOK; programda önceden var olan davranış bu kontrolün konusu değil (yalnız karar metnine AYKIRI bir sayı görürsen yaz).

NE ARA (raporda her biri için bir satır: denendi / denenmedi + betik):
(a) KESİN DIŞARIDA DENENLER GERÇEKTEN DIŞARIDA MI — en önemli madde: `heldCoverCandidate`'in elediği her sınıf (kesilirken tamamı ödenmiş fatura `rest 0`; kendi taksit kartı olan fatura; karttan sonraki günün faturası; kart açılmadan önce yazılmış iade `planSeqAt < order`; kilitsiz / iptal iade) için, motorun YAPTIĞI işlemlerle (`WEIGHTS` ve işlem dalları: fatura iptali, çek geri alma, kart silme + geri yükleme, hareket düzeltme, kilit ileri alma …) programın o kartı yine de sınıfa alacağı bir sıra var mı? Varsa motor yalancı kırmızı verir. GERÇEK programda (API) dene; programın sınıfı kart penceresinde `totals.collectLeft < totals.ownRemaining` olarak görünür.
(b) ADAYDA SINIR PENCEREDEN OKUNUYOR: hangi yanlış program kodu motoru artık geçerdi (sınırı yanlış yerde görünen Kalan'a ya da yanlış yerde kendi kalanına çeken kod)? O hatayı başka bir KALICI test yakalıyor mu — adını ver, en az iki yanlış yolu AYRI kopyada mutantla sına (commit'siz).
(c) `heldCoverRoom` üçüncü bir sayıyı uyuşmazlık sayıyor: motorun kart toplamı ile programınki arasında bugün hoş görülen bir ayrışma (motorda `slack` / `over`) bu denetimde YENİ yalancı kırmızı üretebilir mi? Koddan ve bir kurguyla.
(d) YENİ TESTLER (`test/p1-motor-k8-253.test.mjs`): beklenen sayılar karar metinlerinden mi; kurgular ayırt edici mi (ders 59); 'hangi yanlış kod bu testi geçerdi'.
(e) ESKİ SÜRÜM: motor eski sürüm koduna karşı da koşuyor (`k8: false`, pencerede sınır alanı olmayan kod) — davranış aynı kalıyor mu.
ANA OTURUM KOŞUYOR — YENİDEN KOŞMA: tohumlu 5.000 işlemlik koşular (on tohum + 10.000 işlem GitHub'da), motoru kullanan testlerin iki saat dilimi, tam `npm test`, kâhin.

YÖNTEM: bulgu GERÇEK programda betikle üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; `test/guvenilirlik/surumler.mjs` `bootVersion` ile API; sahte saat — ders 13). Mutant / kopya AYRI klasörde: not defterin `/root/destek-ortam/dk-motor/` (TMPDIR de orada; /dev/shm KULLANILMAZ). İki saat dilimi yalnız bulgu iddia ediyorsan. Makine YÜKLÜ (4 çekirdekte üç uzun koşu): yalnız TEK dosyalık kısa testler ve dar betikler, birer birer; `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`; önce `free -g` (2 GB'ın altı ise bekle). HEDEF SÜRE ~30 dk, 45 dakikayı aşma; yetişmeyeni DENENMEYEN'e yaz. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). İşin bitince kendi kopyalarını tam yolla kaldır.
KESİNTİYE KARŞI: rapor taslağın `docs/devir/2.5.3-DEVAM/dk-motor-rapor.md`, betiklerin `docs/kanit/2026-12-22/dk-motor/` altında; her bölüm / bulgu bitince yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-motor` (ağ hatasında artan beklemeyle en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Kendi arka plan işin sürerken rapor vermeden BİTİRME. Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda rapor dosyan): EN BAŞTA iki cümlelik sonuç ve AÇIK HÜKÜM: 'YALANCI KIRMIZI ya da GİZLENEN PROGRAM HATASI bulgusu VAR / YOK'; her bulgu için önem (YÜKSEK: motor gerçek bir para hatasını kaçırır ve başka kalıcı test de tutmaz, ya da yeni sınıf motorun kendi işlemleriyle yalancı kırmızı verir; ORTA: test dişi eksik; DÜŞÜK), dosya:satır, betik + çıktı (sayılarla), kök neden, en küçük düzeltme önerisi; (a)–(e) için birer satır; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı: programı ya da kullanıcıyı etkilemeyen husus tur AÇMAZ). Para kuralı kuşkusu çıkarsa 'KULLANICIYA SORULMALI' (kuralı sen koyma — ders 43). Yedek dalının son commit'i.
"""

open(DEV + '/dk-motor-girdi.md', 'w', encoding='utf-8').write(GIRDI)
open(DEV + '/dk-motor-istem.txt', 'w', encoding='utf-8').write(ISTEM)
print('yazıldı', len(GIRDI), len(ISTEM))
