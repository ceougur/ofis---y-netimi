# -*- coding: utf-8 -*-
# 2.5.3 DALGA 0 DAR KONTROLLERİ — görev metinleri: dk-a-istem.txt (P0 + P4b; ajan 'dk-a', yedek dalı claude/ajan-253-dk-a) ve dk-b-istem.txt (P3a + P00; 'dk-b').
# Prensip §3 / §9 iskeleti: fark (paket ucu ↔ t253-taban) + kullanıcı kararlarının ve planın AYNEN metni (paket girdilerinin §2, §4, §5, §6 bölümleri — §1 düzeltme ajanının
# ortak kuralları ve §3 çakışma tablosu VERİLMEZ) + baş mimar yorumları ('değerlendir') + ana oturumun ZATEN BİLDİĞİ bulgu (yeniden üretmesin).
# VERİLMEZ (prensip §3): düzeltme ajanlarının görev metni, raporu, kanıtı, yedek dalı; ana oturumun yeniden koşu kanıtı; 2.5.3 iş listesi ve KAYIT (gerekli kararlar aşağıda).
# Ana oturum, 12.12.2026. Önizleme: DENEME=1 python3 -I docs/devir/2.5.3-DEVAM/dk-uret.py (not defterine); gerçek: python3 -I ... (DEVAM klasörüne).
import os, subprocess

ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
DENEME = os.environ.get('DENEME') == '1'
CIKTI = '/tmp/claude-0/s/464153500745/scratchpad' if DENEME else ANA + '/' + DEVAM
KANIT_GUN = '2026-12-12'


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


UC = {'taban': '2b3282a3a', 'p0': '38e7ed2e3', 'p3a': '8d827cabe', 'p4b': '201e4dc6b', 'p00': 'c4d5bab93', 'd3b': '42982336d'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
for ad in ('p0', 'p3a', 'p4b', 'p00'):
    assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', f't253-{ad}', 't253-d3b'], capture_output=True).returncode == 0, ad
    assert git('rev-parse', f'origin/claude/ajan-253-{ad}').startswith(UC[ad]), f'{ad} yedek dalı ucu değişmiş'

YOLLAR = {
    'p0': {'server/routes/invoices.mjs', 'server/routes/ledger.mjs', 'test/p0-kilit-artimli-253.test.mjs'},
    'p4b': {'server/lib/devir/open-items.mjs', 'server/lib/stock-valuation.mjs', 'server/routes/accounts.mjs', 'server/routes/report-center.mjs',
            'test/donmus-defter-250.test.mjs', 'test/p4b-devirli-raporlar-253.test.mjs'},
    'p3a': {'client/assets/hof-alerts.js', 'client/assets/hof-devir.css', 'client/assets/hof-devir.js', 'server/lib/devir/report.mjs', 'server/routes/devir.mjs',
            'server/routes/overview.mjs', 'test/devir-p3a-rapor-253.test.mjs', 'test/e2e/senaryo-p3a-devir-253.mjs'},
    'p00': {'.github/workflows/ci.yml', 'test/ci-kapi-listesi.test.mjs', 'test/helpers.mjs', 'test/kanit-araci-253.test.mjs', 'test/kanit-araci.test.mjs',
            'test/komsu-listesi-253.test.mjs', 'test/test-gecici-klasor-253.test.mjs', 'tools/kanit.mjs', 'tools/komsu-listesi.mjs'},
}
for ad, beklenen in YOLLAR.items():
    gercek = set(y for y in git('diff', '--name-only', 't253-taban', f't253-{ad}', '--', '.', ':!docs').split('\n') if y)
    assert gercek == beklenen, f'{ad} farkının yolları değişmiş: ' + ', '.join(sorted(gercek ^ beklenen))
_birlesik = set(y for y in git('diff', '--name-only', 't253-taban', 't253-d3b', '--', '.', ':!docs').split('\n') if y)
assert _birlesik == set().union(*YOLLAR.values()), 'birleşik ağacın program farkı paketlerin toplamı değil'


def girdi(ad):
    """Paket girdisinin §2, §4, §5 (ve varsa §6 / ek) bölümleri AYNEN; §1 (düzeltme ajanının ortak kuralları) ve §3 (çakışma tablosu) çıkarılır."""
    t = open(f'{ANA}/{DEVAM}/{ad}-girdi.md', encoding='utf-8').read()
    satir = t.split('\n')
    assert satir[0].startswith('# '), ad
    bolumler, simdiki = [], None
    for s in satir[1:]:
        if s.startswith('## '):
            simdiki = [s]
            bolumler.append(simdiki)
        elif simdiki is not None:
            simdiki.append(s)
    al = [b for b in bolumler if not (b[0].startswith('## 1. ') or b[0].startswith('## 3. '))]
    assert any(b[0].startswith('## 4. ') for b in al) and any(b[0].startswith('## 5. ') for b in al), ad
    metin = '\n'.join('\n'.join(b).rstrip() for b in al).strip()
    assert 'C.0 Her pakette ortak kurallar' not in metin and 'Çakışma tablosu (aynı dosya' not in metin, ad
    return f'### {satir[0][2:]}' + ('\n' + metin).replace('\n## ', '\n#### ').replace('\n### ', '\n##### ')


IS3 = open(f'{ANA}/docs/devir/2.5.3-IS-LISTESI.md', encoding='utf-8').read()


def csat(kod):
    s = [l for l in IS3.split('\n') if l.startswith(f'- {kod} (')]
    assert len(s) == 1, f'C {kod}: {len(s)} satır'
    return s[0]


S_P4B_1 = csat('S-P4B-1')
S_P3A_1 = csat('S-P3A-1')
assert 'ÖNERİ UYGULANDI' in S_P4B_1[:80] and 'ÖNERİ UYGULANDI' in S_P3A_1[:120]

ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60, DEVİR NEDEN DURDU, Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin "
        "kuralların), `docs/devir/DEVIR-PLANI.md` (devrin ne yapması gerektiği — gereken bölümler). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini "
        f"kullan): düzeltme ajanlarının görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev metni ve kendi rapor dosyan HARİÇ; "
        "`docs/devir/2.5.2-DEVAM/**`, `docs/devir/2.5.1-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md` — gereken kararlar aşağıda AYNEN), "
        f"kanıtlar (`docs/kanit/{KANIT_GUN}/` ve öbür günler — farkta da görünürler, AÇMA; kendi klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ), "
        "ana oturumun yeniden koşu ve ölçüm kanıtı (yedek dalı `claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi "
        "klasörün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). "
        "2.5.2 iş listesinin (`docs/2.5.2-IS-LISTESI.md`) B / C / D satırlarına bir kararı aramak için bakabilirsin. Farktaki TEST dosyalarını (yeni ve değişen testler, uçtan uca "
        "senaryolar) OKURSUN — onlar incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret.")


def agac(ad):
    return (f"kendi ağacında (worktree) `git checkout -q --detach t253-d3b` ve `git log --oneline -1` ile doğrula ({UC['d3b']} — BİRLEŞİK SINAMA AĞACI: t253-taban "
            f"({UC['taban']} — v2.5.2'nin kodu + yalnız belge commit'leri) + dört Dalga 0 paketi çakışmasız birleşik: P0 (t253-p0 = {UC['p0']}), P3a (t253-p3a = {UC['p3a']}), "
            f"P4b (t253-p4b = {UC['p4b']}), P00 (t253-p00 = {UC['p00']}); paketlerin program dosyaları AYRIK); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). "
            f"Bulguyu birleşik ağaçta üret; hangi paketin farkından geldiğini yaz (gerekirse paket ucunu ayrı kopyada aç).")


def yontem(ad):
    k = f'{SP}/dk-{ad}'
    return (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI "
            f"kopyada DİSKTE (`git worktree add --detach {k}/eski t253-taban` → `ln -s {ANA}/node_modules {k}/eski/node_modules`; t253-taban = v2.5.2'nin kodu; eski sürüm "
            f"verisi gerekirse aynı düzenle `{k}/v251` (etiket v2.5.1) — en çok iki eski kopyayı aynı anda tut, biri bitince `git worktree remove` zorlamasız; ders 23, 54; "
            f"`git archive` KULLANMA — etiketler görünmez); test geçici dosyaları `TMPDIR={k}/tmp`; not defterin BENZERSİZ: `{k}/` (ders 25). BELLEK GRUBU: ana oturumun ve bütün "
            "ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve `/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` "
            "okunur, kullanılabilir bellek 2 GB'ın altında ya da yük 4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, "
            "yeniden koşulur (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra "
            "yeniden koş); 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri "
            "bölerek yapın\"). Tarayıcı `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194` (`playwright install` KOŞMA); ekran denemesinde tarayıcının saati sunucunun sahte saatiyle "
            "aynı güne alınır (ders 14). Tam `npm test` YOK. ANA OTURUMUN / CI'NİN KOŞULARI (CLAUDE.md ÖZ ELEŞTİRİ (3)): farkın yeni ve değişen testleri (iki TZ, eski kod kırmızısı), "
            "tam `npm test`, iki TZ komşu taraması, mutabakat / güvenilirlik, ci.yml'nin uçtan uca senaryoları, kâhin koşucuları, 100 bin satırlık hız ölçümü, gerçek veri ve ekran "
            "yürüyüşü ana oturumda ve CI'de koşuluyor ya da koşulacak — bunları toptan YENİDEN KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek senaryo / "
            "tek test dosyası koş (bulgunun eski kodda durumu için de yalnız o betik). Zamanını farkı okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. HEDEF SÜRE ~2 saat: "
            "3 saati aşma; yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı (ana oturum düzeltme "
            "turunu hazırlamaya başlar). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.")


def kesinti(ad):
    return (f"KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: \"ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin\"; 03.12.2026, AYNEN: \"oertam kopması tam bir baş "
            f"belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi\"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `{DEVAM}/dk-{ad}-rapor.md`, "
            f"betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{ad}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / "
            f"`commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{ad}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok "
            "4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu adı, başlangıç "
            "saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan "
            "bitişini ÖN PLANDA bekle (`timeout 580 tail --pid=<pid> -f /dev/null`, gerekirse art arda), `sleep`li boş döngü kurma. Commit iletisi sonunda TAM olarak şu iki satır "
            "(model adı HİÇBİR yerde yazılmaz):\n  Co-Authored-By: Claude <noreply@anthropic.com>\n  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og")


def rapor(ad):
    return (f"RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{ad}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — ölçü: kullanıcının gördüğü para / "
            "defter / KDV sayısı, veri, devir, kilit sonucu yanlış ya da kaybolabiliyorsa YÜKSEK; yanlış ama dar / kendiliğinden düzelen ya da görünümse ORTA / DÜŞÜK — CLAUDE.md ÖZ "
            "ELEŞTİRİ (1)), paket (P…), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı — t253-taban), en küçük düzeltme önerisi; "
            "para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin "
            "her biri için bir satır (denendi / denenmedi + betik); BAŞ MİMAR YORUMLARI için değerlendirme (uyuyor / uymuyor + neden); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ "
            "SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem "
            "hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Yedek "
            f"dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{ad}`).")


DEVIR_NEDEN = ("DEVİR NEDEN DURDU (kullanıcı 27.11.2026 11:39 UTC, AYNEN: \"devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek "
               "olarak bunuda uygula.\"): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu (kayıt / cari / tutar / tarih), devir neden duruyor, ne yapmalı, "
               "nereye gidilecek; iç kod / İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da.")

# ---------------------------------------------------------------- DAR KONTROL A: P0 + P4b
A = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL A incelemecisisin — 2.5.3 Dalga 0'ın iki paketi: P0 (Dönem Kilidi hızı — kilit değişiminde ve açılışta kartların yeniden kurulması artımlı; B 268 + B 159 iskeleti) ve P4b (devirli dosyada Açık Faturalar, Cari Listesi / cari kartı silme denetimi ve Stok raporları; B 214, 208, 209 — B 215 D-1 ve B 227 bilerek kodlanmadı, aşağıda). Eforun high. Yalnız HATA ararsın; ürün / test dosyasına dokunmazsın. Yanıtın Türkçe.

{ONCE}

KAPSAM (DURMA KURALI — yalnız bu iki fark ve onların komşuları): depo {ANA}; {agac('a')} P0 FARKI: `git diff t253-taban..t253-p0 -- . ':!docs'` (`server/routes/invoices.mjs` — kartların kilide göre yeniden kurulması artımlı, kalıcı işaret var olan ayar tablosunda (göç yok); `server/routes/ledger.mjs` — kilit yazımından sonraki çağrı; yeni test `test/p0-kilit-artimli-253.test.mjs`). P4b FARKI: `git diff t253-taban..t253-p4b -- . ':!docs'` (`server/lib/devir/open-items.mjs`, `server/lib/stock-valuation.mjs`, `server/routes/accounts.mjs`, `server/routes/report-center.mjs`; yeni test `test/p4b-devirli-raporlar-253.test.mjs`, beklentisi değişen `test/donmus-defter-250.test.mjs`). P3a ve P00'ın farkı AYRI bir dar kontrolde (B) — onları inceleme. ÖNEMLİ: bu kod güncellemeyle BÜTÜN müşterilere gider; müşterilerin çoğunda devir YOK (devirsiz dosyada P4b'nin hiçbir sayısı değişmemeli), dönem kilidi ise herkeste kullanılıyor.

KULLANICI KARARLARI VE PLAN (AYNEN — paketlerin girdisinden: planın paket bölümü, 2.5.2 iş listesindeki maddeler ve ilgili soru / karar kayıtları):

{girdi('p0')}

{girdi('p4b')}

2.5.3'TE VERİLEN KARAR (AYNEN — 2.5.3 iş listesi C):
{S_P4B_1}

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterildi, değiştirebilir):
- (P0-a) Kalıcı işaret için göç yerine var olan ayar tablosunda bir anahtar (göçsüz; düzeltme görev metninin izin verdiği yol) KABUL — ortak ayar alanı olduğu için şema kapısı ve geri yükleme testleri komşu sayıldı (ana oturum koşacak).
- (P0-b) Aynı caride 'kirli kart yayılımı' TUTULDU (bir kartı değişen caride aynı carinin öbür kartları da yeniden kurulur): kanıtsız daraltma yapılmadı, 2.5.2'nin sıralı kurma etkisi korunuyor; bedeli birkaç fazla kart; para eşdeğer olmalı.
- (P4b-a) B 215 D-1 (devir planının iade eşlemesi — aynı anahtarlı iki iade) bu pakette KODLANMADI → P4a'ya (devir satırının yapısını değiştiren paket). Bu farkta arama.
- (P4b-b) B 227 / S-P4B-1 = A uygulandı (kod değişikliği yok): 'Yalnız Bakiyeleri Aktar' ile devredilmiş dosyada Cari Listesi'nin Borç / Alacak sütunları devirsizden farklı, Bakiye aynı — seçeneğin tanımı.
- (P4b-c) BİLİNEN SINIR ADAYI olarak kayıtlı (yeniden bulgu sayma, yalnız sınırın DIŞINA taşan bir durum görürsen yaz): (i) iki ardışık devirde (K₁, K₂) K₁'den gelip K₂'de yeniden devredilen kalem Açık Faturalar'da özgün belgeye bağlanmaz — Fatura Tutarı devredilen tutar; (ii) devirli dosyada Stok Hareket Özeti'nin dönem başı K+1'den önce seçilirse devir açılışı Giriş'te kalır.

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) P0 EŞDEĞERLİK (çekirdek): artımlı yeniden kurma, HER sırada ve HER kayıt türünde, kartların tamamını baştan kuran yolla AYNI sonucu veriyor mu — kart durumu (kapalı / açık / kısmi), kalan, gecikmiş, cari bakiyesi, Açık Faturalar, takvim / Vade Takip, Mevcut Borç. Rastgele sıralı betik (tohumlu, iki TZ): kilit ileri al / geri al / kaldır / yeniden koy; kilitten önce ve sonra tahsilat, ödeme, iade (faturaya bağlı / bağsız), POS tahsilatı ve iadesi, çek / senet, Mahsup Et, fatura iptali ve silme, taksit planı değişikliği, cari değiştirme, bağ ekle / kaldır; her adımdan sonra artımlı sonuç ↔ işaret silinip baştan kurma sonucu. Fark çıkan HER durumu en küçük örneğe indir.
(b) P0 İŞARETİN BAYATLAMASI: kalıcı işaret gerçek durumdan ayrışabilir mi — yedekten geri yükleme (işaretsiz eski yedek; işaretli ama başka kilitli yedek), Şirket Verisini Sıfırla, iki şirket (işaret şirket başına mı), Yıl Sonu Devri / Devri Geri Al / Devri Yenile (kilidi kart kurmadan yazan yollar: arada program açılmadan kilit eski güne dönerse işaret 'güncel' görünür mü — kart eski zincirle kalır mı), eski sürüm verisiyle ilk açılış (v2.5.2 ve v2.5.1'in GERÇEK koduyla üretilmiş dosya), yarıda kesilme (kilit yazıldı, kartlar kurulmadan süreç öldü — yeniden açılışta düzeliyor mu; işaret kartlardan ÖNCE mi yazılıyor).
(c) P0 AÇILIŞ: açılışta kilit değişmediyse hiçbir kart yeniden kurulmuyor mu; kilit değiştiyse (ör. başka bir yoldan, yedekten) kuruluyor mu; açılış onarımlarıyla (open repairs) sıra.
(d) P0 AYNI ANDA: iki kullanıcı kilidi aynı anda değiştirir; biri kilit değiştirirken öbürü tahsilat / iade girer — işaret ve kartlar tutarlı mı.
(e) P0 HIZ (yalnız kod okuması — ölçüm ana oturumda): yeni yolda öğe başına ağır okuma (ders 47) ya da kilitten bağımsız tam tarama kaldı mı.
(f) P4b AÇIK FATURALAR (B 214): devirli dosyada 'Fatura Tutarı' özgün tutar — arşivden okuma: Devri Yenile sonrası, Devri Geri Al sonrası (arşiv kalkınca rapor düşüyor mu), arşiv dosyası yok / okunamıyor / kilitli, iki şirket, yetkisiz kullanıcı; TOPLAM satırı = satırlar (ders 11); ekran = PDF = Excel; her süzgeç seçeneği; devirsiz dosyada hiçbir şey değişmedi mi (eski kodla aynı betik).
(g) P4b CARİ SİLME (B 209): devredilen yılda yalnız iptal faturası olan cari silinmiyor (mevcut devir iletisi) — cari kartı Sil, Cari Listesi'nden toplu silme ve öbür silme yolları (`git grep`); ret iletisi Türkçe ve doğru; devirsiz dosyada hareketsiz cari hâlâ silinebiliyor mu; yeni yılda hareketsiz ama arşivde hareketli cari; arşiv yılı başına okuma doğru yılı mı okuyor.
(h) P4b STOK (B 208): Stok Hareket Özeti'nde devir açılışı Dönem Başı'nda — dönem başı = K+1'in ilk günü / ortası / K+1'den sonrası; birden çok ürün ve birim; eksi stok; Stok Değerleme ile tutarlılık; devirsiz dosyada değişmedi mi.
(i) DEVİRLİ = DEVİRSİZ (kullanıcı kararı BM-UD4586-DVR-1 = A — 2.5.2 iş listesinde): aynı işlemler devirli ve devirsiz dosyada yapılınca P4b'nin raporlarındaki sayılar (Kalan, Bakiye, toplamlar) aynı mı; fark yalnız kararla açıklanan sütunlarda mı.
(j) TESTLER: yeni testler eski kodda (t253-taban) BEKLENEN NEDENLE kırmızı mı (ders 7, 38 — yalnız 'işlev yok' kırmızısı yetmez; eski kopyaya yalnız yeni test girer, ders 51); beklentisi değişen `test/donmus-defter-250.test.mjs` GEVŞEDİ mi; ders 59 — kabul verisi yanlış yolları ayırt ediyor mu ('hangi yanlış kod bu testi geçerdi?' — kendin yanıtla, gerekirse tek mutantla göster).
(k) KOMŞULAR (ders 10, 60): değişen yardımcıları kullanan HER çağıran `git grep` ile (kartların yeniden kurulması, açık kalem okuması, stok değerleme, cari silme denetimi); P0 para çekirdeğine dokunuyor — mutabakat ve güvenilirlik testleri ana oturumun kapısında koşulur, sen yalnız bir kuşkunu sınayan tek dosyayı koş.
NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir, sil + aynı adla yeniden aç, gün / ay / yıl dönümü ve saat dilimi (ders 13, 22).
{yontem('a')}
{kesinti('a')}
{rapor('a')}
"""

# ---------------------------------------------------------------- DAR KONTROL B: P3a + P00
B = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL B incelemecisisin — 2.5.3 Dalga 0'ın iki paketi: P3a (devir ekranı ve Devir Raporu — görünüm paketi, SAYI DEĞİŞMEZ: B 211, 222, 223, 224, 225, 226 kısmen, 233, 207 (1), 220, 221) ve P00 (belge yolları, kanıt aracı ve test altyapısı: B 234, 265, 195, 218, 182, 190, 139 — CI'nin hangi commit'te koştuğu, kanıt aracının 'yeşil' hükmü, testlerin geçici klasörleri). Eforun high. Yalnız HATA ararsın; ürün / test dosyasına dokunmazsın. Yanıtın Türkçe.

{ONCE}

KAPSAM (DURMA KURALI — yalnız bu iki fark ve onların komşuları): depo {ANA}; {agac('b')} P3a FARKI: `git diff t253-taban..t253-p3a -- . ':!docs'` (`client/assets/hof-devir.js`, `client/assets/hof-devir.css`, `client/assets/hof-alerts.js`, `server/lib/devir/report.mjs`, `server/routes/devir.mjs`, `server/routes/overview.mjs`; yeni test `test/devir-p3a-rapor-253.test.mjs` ve uçtan uca `test/e2e/senaryo-p3a-devir-253.mjs` — CI listesine henüz EKLENMEDİ). P00 FARKI: `git diff t253-taban..t253-p00 -- . ':!docs'` (`tools/kanit.mjs`, `tools/komsu-listesi.mjs`, `.github/workflows/ci.yml`, `test/helpers.mjs`, `test/ci-kapi-listesi.test.mjs`, `test/kanit-araci.test.mjs`; yeni testler `test/kanit-araci-253.test.mjs`, `test/komsu-listesi-253.test.mjs`, `test/test-gecici-klasor-253.test.mjs`). P0 ve P4b'nin farkı AYRI bir dar kontrolde (A) — onları inceleme. ÖNEMLİ: P3a güncellemeyle BÜTÜN müşterilere gider (devir ekranı 2.5.0'dan beri var; çoğu müşteride devir yapılmadı); P00 doğrulama düzeninin kendisidir — onun bir hatası bundan sonraki her 'yeşil' hükmünü yanlış yapabilir (kod değiştiren commit'te CI'nin koşmaması, kırmızı / atlanmış testin 'geçti' sayılması, başka testin geçici klasörünün silinmesi).

KULLANICI KARARLARI VE PLAN (AYNEN — paketlerin girdisinden: planın paket bölümü, 2.5.2 iş listesindeki maddeler ve ilgili soru / karar kayıtları):

{girdi('p3a')}

{girdi('p00')}

2.5.3'TE VERİLEN KARAR (AYNEN — 2.5.3 iş listesi C):
{S_P3A_1}

{DEVIR_NEDEN}

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterildi, değiştirebilir):
- (P3a-a) B 221: 'Muhasebe rolü Devir Raporu'nu okur' rol adıyla değil Finans Raporları yetkisiyle uygulandı (Muhasebe'de varsayılan açık; yönetici kişiden yetkiyi kaldırırsa rapor da kapanır; Finans Raporları verilmiş başka rolde de açılır) — 2.4.3 kararıyla (Muhasebe rolü Finans Raporları'nı görür) tutarlı sayıldı.
- (P3a-b) Bu pakette BİLEREK yapılmayanlar (bulgu sayma): B 231 ('Devir · evrak No' → 'Evrak No' — metin defter rotasında) ve B 226'nın kalanı (yeni yıl verisine yazılan 'Devir — Borç Toplamı / …' açıklamasının ekstrede adı) → P3b; B 212 (3)'ün '(kalan)' eki → G1.
- (P00-a) Yalnız belge commit'inde ata arama üst sınırı 500 (her adım bir git + bir GitHub sorgusu); sınıra varan sonuç BELİRSİZ yazılmalı (ders 4) — değerlendir.
- (P00-b) Yeni ortam değişkeni HOF_TEST_KLASOR_BIRAK (basarisiz / hep) — başarısız testin (ya da her testin) geçici klasörünü bırakır.

ZATEN BİLİNEN (ana oturum yeniden üretti; yeniden bulgu sayma — yalnız aynı kökten BAŞKA bir belirti görürsen yaz): P3A-YU-1 — devir ekranında denetim bitince ekran önce eski önizlemeyle çiziliyor (durma raporu hâlâ içinde), önizleme sonra eşzamansız tazeleniyor; 'Denetim Tamam' görünürken eski 'Devir Denetimi Tutmadı' nedeni bir an ekranda kalıyor; yeni uçtan uca senaryo bu yüzden zamanlamaya bağlı düşüyor. Düzeltme turuna alındı.

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) P3a İLETİLER (DEVİR NEDEN DURDU — dört alan): durma raporu ve son denetim nedeni ekranda VE Devir Raporu'nda — ön denetimin BÜTÜN neden üreticileri (`git grep`) için cümle Türkçe mi, iç kod / İngilizce / tablo adı sızıyor mu; Türkçe tablo adı eşlemesinde listede olmayan tablo ne yazıyor; birden çok neden birlikte; 2.5.2 ile devredilmiş (durma raporu alanı olmayan) dosyada rapor açılıyor mu.
(b) P3a YETKİ (B 221): Devir Raporu ve ilgili uçlar — yönetici, Muhasebe, yetkisi kaldırılmış Muhasebe, Finans Raporları verilmiş başka rol, yetkisiz kullanıcı; arşiv dosyasında; Standart / Pro; yeni açılan uç başka bir veriyi (cari, kişi) yetkisize sızdırıyor mu.
(c) P3a SAAT VE BEKLEYEN BAŞLATMA (B 224, 225): Geri Al penceresi ve sihirbazdaki zamanlar TZ=UTC ve TZ=Europe/Istanbul süreçte (ders 13, 22) — gün dönümünde (23:30 UTC = ertesi gün İstanbul) tarih doğru mu; bekleyen yeniden başlatma bandı ne zaman görünüyor / kalkıyor (iki şirket — biri bekliyorken öbürü).
(d) P3a ARŞİV GÖRÜNÜMÜ (B 233, 207 (1), 211, 222, 223, 226 kısmi): arşivde hatırlatma bandı gizli; arşivde gizlenen ya da ad değiştiren her öğe canlı dosyada aynen mi (devirsiz dosyada hiçbir görünüm değişmemeli); ad değişiklikleri yazım düzenine uyuyor mu (her sözcüğün ilk harfi büyük — CLAUDE.md Yazım düzeni); yeni / değişen düğme ve kutular komşusuyla aynı görünüyor mu (ders 57 — ekran görüntüsü).
(e) P3a SAYI DEĞİŞMEZ: devir ön izleme / devir / Devir Raporu sayıları eski kodla (t253-taban) aynı betikte BİREBİR mi.
(f) P00 BELGE YOLLARI (B 234): yeni genel iş listesi deseni ve belge yolları listesi — kod ya da testin okuduğu bir dosya desene düşüp CI'yi KOŞTURMAMA riski var mı (`git grep` ile testlerin okuduğu belgeler; ci.yml `paths-ignore` ↔ araçtaki liste birebir mi; Windows yol ayırıcı); yalnız belge commit'inde hüküm: ata zincirinde kod commit'i varsa, ata koşusu kırmızı / sürüyor / yoksa, birleştirme commit'inde, sınıra varınca — 'YEŞİL' yanlışlıkla çıkabiliyor mu (kurgu depo ve sahte GitHub yanıtıyla).
(g) P00 SAYIM (B 265, 182, 190): atlanan describe grubu / atlanan test / iptal / todo / tests = 0 — TAP ve spec (Windows) biçiminde 'geçti' sayılıyor mu; Linux ve Windows aynı sayıyı mı görüyor (kapının 'AYNI sayıda test' kuralı); kanıt aracının çıkış kodu.
(h) P00 GEÇİCİ KLASÖR (B 195): süreç sonu silme YALNIZ testin kendi geçici klasörünü mü siliyor (TMPDIR başka bir yere işaret ederken, iki test süreci aynı anda — `node --test` dosyaları ayrı süreçlerde koşar —, alt süreçler, sunucu süreci hâlâ dosyayı kullanırken); HOF_TEST_KLASOR_BIRAK; silme hatası testi kırmızı yapıyor mu / asıl hatayı eziyor mu (ders 21); Windows'ta kilitli dosya (yalnız kod okuması — CI Windows'ta görülecek, ders 48).
(i) P00 KOMŞU LİSTESİ (B 218): üretilen komşu listesi gerçek bir test dosyasını DIŞARIDA bırakıyor mu (ders 10 riski — kaçan komşu); kaynak tarayan testler (ders 58) listede mi.
(j) P00 CI LİSTESİ DENETİMLERİ ve B 139 (GIT_DIR): yeni üç denetim yanlış alarm / kaçırma veriyor mu — birleşik ağaçta P3a'nın CI listesinde olmayan yeni uçtan uca dosyasıyla nasıl davranıyor (beklenen: listede yoksa nedeniyle kırmızı ya da CI dışı listede); testlere GIT_DIR / GIT_WORK_TREE sızabilen yol kaldı mı (ders 54).
(k) TESTLER: yeni testler eski kodda (t253-taban) BEKLENEN NEDENLE kırmızı mı (ders 7, 38; eski kopyaya yalnız yeni test, ders 51); ders 59 — kabul verisi yanlış yolları ayırt ediyor mu ('hangi yanlış kod bu testi geçerdi?'); `test/helpers.mjs` değişikliği yüzlerce test dosyasını etkiliyor — bir kuşkun varsa yalnız onu sınayan birkaç dosyayı koş (tam koşu ana oturumda).
NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir, gün / ay / yıl dönümü ve saat dilimi.
{yontem('b')}
{kesinti('b')}
{rapor('b')}
"""

YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for ad, metin in (('a', A), ('b', B)):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'{ad}: yasak söz {s}'
    # 2.5.3 düzeltme ajanlarının dosyaları anılmaz (2.5.2 iş listesinden AYNEN alıntıdaki 2.5.2 dosya adları kalır — OKUMA listesinde yasaklı)
    for r in ('p0-rapor.md', 'p4b-rapor.md', 'p3a-rapor.md', 'p00-rapor.md', '2.5.3-DEVAM/p0', '2.5.3-DEVAM/p3a', '2.5.3-DEVAM/p4b', '2.5.3-DEVAM/kb'):
        assert r not in metin, f'{ad}: düzeltme ajanının dosya adı ({r})'
    for yasak in ('ANA YANIT', 'BM-253-P4B-R', 'BM-253-D0-R'):
        assert yasak not in metin, f'{ad}: {yasak}'
    yol = f'{CIKTI}/dk-{ad}-istem.txt'
    open(yol, 'w', encoding='utf-8').write(metin)
    print(yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
