#!/bin/bash
# 21.12.2026 — 2.5.3 SON ADAY KAPISI (plan E.2 'Birleşim adayında BİR KEZ'; Verimlilik 'ADAY KAPISI SON DALGADA'; ders 41) — ANA OTURUM.
# YAZILDI, KOŞULMADI: MS / UX son aday incelemesi sürerken hazırlandı (D BM-253-MSUX-0, BAŞ MİMAR YORUMU (b): kapı MS / UX bulguları kapanınca başlar). MS / UX düzeltme
#   turu kodu değiştirirse BEKLENEN o commit olur; aşağıdaki beklenenler YALNIZ o turun farkına göre yeniden okunur, gerekirse koşudan ÖNCE bu başlıkta güncellenir.
# GÜNCELLEME (21.12.2026 21:05 UTC, koşudan ÖNCE): aday artık MS / UX düzeltme turu birleşmiş çalışma dalı commit'i (fd221fd96 = t253-son-aday2; kod = t253-msux-aday3 = 4e22e27ad; D BM-253-MSUX-DUZ3).
#   Turun farkının beklenene etkisi: yeni birim dosyası test/msux-oturum-kilidi-253.test.mjs (tur 3'ten sonra 13 test) → 904 dosya, 8.163 test (tur 2'nin ağacı 5726afedd: 8.161 / 8.161 yeşil — 21.12 23:09 UTC); komşu listesi aynı kuralla 620 dosya (yeni dosya listede);
#   yeni uçtan uca senaryo-msux-253 ci.yml'de (CI'de koşar). Devirsiz dosyada ve düzeltme oturumu dışında davranış değişmedi → kâhin / sürücü / d3 / d5t2-devirsiz / hız beklenenleri AYNEN.
#   Ekran (a) yürüyüşünde 'Kapatılacak Fatura' seçeneğinin Kalan'ı okunuyorsa devirli değer devirsizle AYNI olmalı (önce büyüktü). MS / UX turunun kendi komşu kümesi (223 dosya) iki TZ'de
#   ayrıca koştu (yedek-ana/d3/msux/komsu-UTC.out, komsu-IST.out) — kapıda yinelenmez.
# Taban betikler: 2.5.2 d2/aday3/kos-aday3.sh (yardımcılar AYNEN), 2.5.3 d3/g1b/g1b-kahin.sh (yapım farkı), d3/p345f/ortak.sh (komşu kümesi), d3/g1b/hiz/hiz-g1b.sh (hız),
#   d3/p345f/yuruyus-p345.mjs ve docs/devir/sonraki-surum/not-defteri/ana-kabul-betik/yuruyus.mjs (ekran).
# Ağaç W (varsayılan /root/destek-ortam/ana-yk/son; W= ile değişir) = BEKLENEN (2. argüman, 9 hane); yoksa git worktree --detach ile kurulur (ders 23 / 54). Kanıt kanit/<BEKLENEN>/.
# SIRA (her iş AYRI arka plan işi, öncekinin bildirimiyle başlatılır — ders 50 / 55; ORTAM DENETİMİ: yük > 4 ya da boş bellek < 2 GB ise yeni iş başlatılmaz):
#   tam-1 → tam-2 → komsu → kahin → e2e → d3 → ekran → hiz. Komşu / kâhin / d3 bir tam parçasıyla aynı anda koşabilir (yük sarıcısı paylaşılan kilit; 2.5.2 emsali);
#   hız EN SONA ve TEK BAŞINA (özel ölçüm kilidi — ders 15 / 52). Her iş aynı commit'te tamamlanmış kanıtı olan adımı ATLAR (yarıda kalan iş yeniden başlatılabilir).
#
# ÖNCEDEN YAZILAN BEKLENEN (BAŞ MİMAR — koşudan ÖNCE, 21.12.2026 ~19:40 UTC; kaynaklar parantez içinde):
#  tam-1 / tam-2: TAM npm test BİR KEZ, UTC, beş parça (904 dosya → ≤ 181'lik parçalar; tam-1 p00–p02, tam-2 p03–p04; parça sınırı 2700 sn — G1b tam testi 4.725 sn / 5 ≈ 16 dk).
#     BEKLENEN: toplam 8.163 test, 8.163 geçti (8.150 + MS / UX turunun 13 testi), 0 kırmızı, 0 iptal, 0 atlanan (G1b tam testi 816a18861: 8.150 / 8.148; iki kırmızı G1c ve G1d'de kapandı — D BM-253-G1-TAM, G1C, G1D;
#     816a18861..c0f543b20 arasında test() / it() / describe() satırı eklenmedi, silinmedi; MS / UX turu yalnız yeni dosyayı ekledi). Sayı farkı ve her kırmızı nedeniyle okunur (ders 38).
#  komsu: 620 dosya (ders 10 / 58 / 60): p345f komşu kümesi A (devir / kilit / yaşlandırma / mutabakat / güvenilirlik adları) ∪ B (borç sırası, yaşlandırma, nakit, takvim, taksit,
#     vade okuyanlar) ∪ G1b komşu listesi ∪ şema / geri yükleme / yedek / göç adlı testler ∪ kaynak tarayıcılar ∪ kâhin klasörünü okuyanlar ∪ G1c / G1d testleri; Europe/Istanbul;
#     dört parça. BEKLENEN: hepsi YEŞİL.
#  kahin: kâhin cari UTC --yapim-asamasi-yaz → YAPIM-ASAMASI.json DEĞİŞMEZ (G1b'de boşaldı; yayın adayında liste BOŞ); bu kip denetim özeti YAZMAZ (22.12 düzeltmesi: başlık burada 35.475 bekliyordu, kanıt aracı
#     BELİRSİZ yazdı) → UTC denetimi ayrıca YAZMADAN koşulur: 35.475 / 35.475 denetim, 616 bilinen, çıkış 0;
#     kâhin cari Europe/Istanbul (yazmadan) aynı sayılar; kâhin defter UTC + İST 187 denetim, 0 fark; muhasebe modeli UTC + İST 0 kırmızı (CI #1177'de 403 / 403);
#     muhasebe sürücüsü BİR KEZ (koşu iki TZ'yi kendisi koşar): P2e tabanı beklenir (29.302 test, 28.337 geçti, 227 kırmızı, 738 atlanan — d3/p2e-yk/surucu.out); P345 / P1 / G1
#     aileleri sonradan girdi → senaryo senaryo öz denetim satırı karşılaştırılır, farklı çıkan HER senaryo tek tek okunur (ders 6). d79 OLUMLU DENETİMİ KOŞULMAZ (BAŞ MİMAR
#     KARARI: KAHIN_PROGRAM_KOKU düzeneği v2.5.2'den beri değişmedi — kos.mjs'in düzenek satırları ve surucu.mjs aynı; 2.5.2'de kanıtlandı, BM-BIRLESIK-K-YK). Kâhin klasörünü
#     okuyan testler ve kaynak tarayıcılar ayrıca koşulmaz: tam (UTC) ve komsu (İST) içinde.
#  e2e: CI DIŞI arayüz senaryoları (ders 8 / 37): 16 genel (210…218, is-akisi-248, raporlar, tablodan-aktar, tarih-248, taslak, whatsapp, ui-ux-217) + devir (d5-devir-252 UTC + İST,
#     d5-devirsiz-dom-252, d5-v251-devir-252 D5_V251 = v2.5.1, d5t2-v251, d5t3-v251 UTC + İST) + yuruyus-s229-250 (ROOT / OUT; hüküm: çıkış 0 + 'BEKLENEN DEĞİL: 0' + 'sayfa
#     hatası: yok' — kanıt aracı biçim yüzünden BELİRSİZ yazar) + d5t2-devirsiz İKİ KEZ: ESKI = t253-g1-brl (kodu son adayla aynı, yalnız sürüm numarası 2.5.2 → BEKLENEN fark
#     YALNIZ sürüm numarası) ve ESKI = v2.5.2 (yayındaki sürüm; her fark 2.5.3 kararına eşlenir — eşlenmeyen fark ders 6). Sürüm farkı d5t2-devirsiz'i iki koşuda da kırmızı
#     yapar (beklenen) — farklar okunur. ci.yml'nin e2e'leri CI'de koşar (yeni son adayın push'unun CI'si; önceki aday c0f543b20'nin CI'si #1193, b2af2c3a0), yerelde yinelenmez (2.5.2 emsali;
#     KANIT KURALI 1). test/e2e'deki kalan 22 dosya yardımcı / yarış üretimi / ön yükleme / araç (21.12 okundu). BEKLENEN: kalan hepsi çıkış 0; sayılar G1c koşusuyla aynı
#     (D BM-253-G1C-E2E: ui-ux-217 407, senaryo-217 65, senaryo-211 59, senaryo-raporlar 87, senaryo-210 57, senaryo-214 48, senaryo-taslak 31).
#  d3: gerçek veri (plan E.2; ders 17; BM-K4A-2), tohum 7: --eski v2.5.1 UTC + İST, --eski v2.5.2 UTC + İST. BEKLENEN her koşuda 22 denetim, 18 yeşil, 4 kırmızı: 1 (DURDURUR
#     listesinde KDV mahsubu kdv-mahsup-yapilmamis), 2 (tasarım gereği: 2.5.1 / 2.5.2 kartı Kayıt Tarihi'nde yazıyor), 9 ve 19 (kdv-mahsup-yapilmamis); 13 'devirsiz eşdeğer …
#     sınıf dışı fark 0' ve 14 S-T2-1 YEŞİL (2.5.2 aday kapısının v2.5.1 İST sonucuyla aynı). DURDURUR cümleleri okunur (DEVİR NEDEN DURDU). Beklenti dışı her kırmızı / neden
#     ders 6 ile okunur (P2 ailesi KDV ön denetim cümlelerini değiştirdi — neden kodu aynı beklenir, cümle okunur).
#  ekran: (a) yuruyus-p345.mjs (İST): üç cari, devirli ↔ devirsiz — BEKLENEN 3 aynı (Alacak Yaşlandırma, Taksit Kartları raporu, sayfa hatası 0), 7 farklı YALNIZ iki kabul
#     sınıfında (BM-253-P345F-HIZ-EKRAN: devirli ödeme geçmişinde '01.01.2027 Açılış (devir) Kasa Dışı' satırı; Cari Kartı / Cari Listesi brüt Borç / Alacak — bakiye aynı);
#     p345f koşusuyla (yuruyus-p345-yeni.out) satır satır fark dökülür — G1 kart görünümünü değiştirdi, her fark okunur. (b) Ç5-B günlük iş akışı yürüyüşü (yuruyus.mjs; kurulum
#     API'den, kart tahsilatı + taksit ekleme EKRANDAN) son aday ve v2.5.2 ile, İST — satır satır fark; her fark 2.5.3 kararına eşlenir; sayfa hatası yok. Ekran görüntülerine
#     ana oturum BAKAR (test sayısı yerini tutmaz).
#  hiz: TEK GEÇİŞ (HIZ İLKESİ; D BM-253-SORU-HIZ-MS); TABAN = t253-taban (program kodu v2.5.2 ile BİREBİR — git diff v2.5.2 t253-taban -- server client launcher packaging boş),
#     YENİ = son aday; türler k8 (kilit döngüsü + kart + K8 + kapı yazımı), p4b (devirsiz / devirli raporlar + devir adımları), yas (Alacak Yaşlandırma), wa (WhatsApp alıcıları).
#     BULGU: YENİ, TABAN'dan ≥ 1 sn VE ≥ %20 yavaşsa — 2.5.3'ün TOPLAM etkisi (v2.5.2 → son aday). Aile kapılarında kabul edilenler (Dalga 0 BM-253-SORU-3, S-P1F-HIZ-1 = A,
#     G1 BM-253-G1-HIZ) toplamda ölçütü aşarsa yine BULGU sayılır ve kullanıcıya sorulur (ders 53 (a)). Tabanda olmayan uç (ör. kalıcı Devir Raporu — P3a) 'tabanda yok' yazılır,
#     mutlak süresiyle okunur. Yanıt özetleri v2.5.2 ↔ 2.5.3 kararlarıyla farklıdır (aile kapılarında okundu) — dökülür, hız hükmüne girmez.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d3/son
B=/root/destek-ortam/ana-yk
W=${W:-$B/son}
IS=${1:?iş adı: tam-1 | tam-2 | komsu | kahin | e2e | d3 | ekran | hiz}
BEKLENEN=${2:?son aday commit kısaltması (9 hane)}
KD=$D/kanit/$BEKLENEN
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { [ -r "$CG/memory.usage_in_bytes" ] && echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8
export TMPDIR=$B/tmp-son-$IS
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet-$IS.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d3/son && git commit -q -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep $((2**i)); done' _ "yedek-ana: 2.5.3 son aday kapısı ($BEKLENEN) — $1" ) >> "$D/yedek.log" 2>&1
}
temiz() { [ -z "$(git -C "$1" status --porcelain | grep -v node_modules)" ]; }
eski_kur() {  # git worktree --detach (ders 23 / 54); node_modules bağlantısı ana depodan
  local e=$B/eski-$1
  [ -d "$e" ] || git -C "$ANA" worktree add --detach "$e" "$1" >/dev/null 2>&1 || { echo "eski kopya kurulamadı: $1" >> "$OZ"; return 1; }
  [ "$(git -C "$e" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$1^{commit}")" ] || { echo "eski kopya yanlış commit: $1" >> "$OZ"; return 1; }
  [ -e "$e/node_modules" ] || ln -s "$ANA/node_modules" "$e/node_modules" || return 1
  temiz "$e" || { echo "eski kopya temiz değil: $1" >> "$OZ"; return 1; }
  echo "$e"
}
tamam_mi() {  # aynı commit'te tamamlanmış kanıt (süre sınırına / sinyale takılmamış) varsa hükmünü yazar, çıkış 0
  python3 -I - "$KD" "$1" "$TAM" <<'PY'
import json, os, sys
kd, ad, tam = sys.argv[1:4]
for kok, _, fs in os.walk(kd):
    if ad + '.json' in fs:
        try:
            d = json.load(open(os.path.join(kok, ad + '.json'), encoding='utf-8'))
        except Exception:
            continue
        if d.get('commit') == tam and not d.get('zaman_asimi') and not d.get('sinyal') and d.get('hukum') in ('GEÇTİ', 'BAŞARISIZ'):
            print(d.get('hukum')); sys.exit(0)
sys.exit(1)
PY
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  local h
  if h=$(tamam_mi "$ad"); then echo "$(date -u +%H:%M:%S) ATLANDI $ad — aynı commit'te tamamlanmış kanıtı var ($h)" >> "$OZ"; return 0; fi
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  ( cd "$W" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-240); $(grup)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
kanit_ozet() {  # $1 ad öneki: kanıt dosyalarının hükmü + sayıları (ders 2: sayı kanıt dosyasından)
  python3 -I - "$KD" "$1" "$TAM" <<'PY'
import json, os, sys
kd, onek, tam = sys.argv[1:4]
top = {'toplam': 0, 'gecen': 0, 'basarisiz': 0, 'iptal': 0, 'atlanan': 0}
for kok, _, fs in sorted(os.walk(kd)):
    for f in sorted(fs):
        if f.startswith(onek) and f.endswith('.json'):
            d = json.load(open(os.path.join(kok, f), encoding='utf-8'))
            o = d.get('ozet') or {}
            print(f"    {f[:-5]:52s} {d.get('hukum')} · çıkış {d.get('cikis_kodu')} · {o.get('gecen')}/{o.get('toplam')} · kırmızı {o.get('basarisiz')} · iptal {o.get('iptal')} · atlanan {o.get('atlanan')} · {d.get('sure_sn')} sn{'' if d.get('commit') == tam else ' · BAŞKA COMMIT ' + str(d.get('commit'))[:9]}")
            for t in (d.get('basarisiz_testler') or [])[:12]:
                print(f"        KIRMIZI: {str(t)[:220]}")
            for k in top:
                if isinstance(o.get(k), int): top[k] += o[k]
print(f"    TOPLAM ({onek}*): {top['gecen']}/{top['toplam']} · kırmızı {top['basarisiz']} · iptal {top['iptal']} · atlanan {top['atlanan']}")
PY
}
if [ ! -d "$W" ]; then
  git -C "$ANA" worktree add --detach "$W" "$BEKLENEN" >/dev/null 2>&1 || { echo "$(date -u +%H:%M:%S) aday ağacı kurulamadı ($W ← $BEKLENEN) — DUR" >> "$OZ"; exit 1; }
fi
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$BEKLENEN" ] || { echo "$(date -u +%H:%M:%S) aday ağacı $BEKLENEN değil — DUR" >> "$OZ"; exit 1; }
[ -L "$W/node_modules" ] || [ -d "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
temiz "$W" || { echo "$(date -u +%H:%M:%S) aday ağacı temiz değil — DUR" >> "$OZ"; exit 1; }
TAM=$(git -C "$W" rev-parse HEAD)
echo "$(date -u +%H:%M:%S) BAŞLADI $IS aday $BEKLENEN; yük $(cat /proc/loadavg); bellek boş $(free -g | awk 'NR==2{print $7}') GB; disk $(df -h / | awk 'NR==2{print $4}'); $(grup)" >> "$OZ"
case $IS in
  tam-1|tam-2)
    exec 9>/root/destek-ortam/tam-npm-test.lock
    flock -n 9 || { echo "$(date -u +%H:%M:%S) tam npm test kilidi DOLU — durdu" >> "$OZ"; yedekle "kilit dolu"; exit 1; }
    if [ ! -f "$D/tum-$BEKLENEN-p00" ]; then
      ( cd "$W" && find test -name '*.test.mjs' -not -path '*/node_modules/*' | LC_ALL=C sort ) > "$D/tum-birim-$BEKLENEN.txt"
      NB=$(wc -l < "$D/tum-birim-$BEKLENEN.txt"); PB=$(( (NB + 4) / 5 ))
      split -d -l "$PB" "$D/tum-birim-$BEKLENEN.txt" "$D/tum-$BEKLENEN-p"
      echo "$(date -u +%H:%M:%S) LİSTE: tüm birim $NB dosya (5 parça × ≤$PB; BEKLENEN 904)" >> "$OZ"
      yedekle "tam test listesi"
    fi
    case $IS in tam-1) PS="00 01 02";; tam-2) PS="03 04";; esac
    for p in $PS; do kos son-tam-UTC-p$p UTC 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/tum-$BEKLENEN-p$p"); done
    [ "$IS" = tam-2 ] && { echo "    TAM npm test ÖZETİ (BEKLENEN 8.163 / 8.163, kırmızı 0, iptal 0, atlanan 0):" >> "$OZ"; kanit_ozet son-tam-UTC- >> "$OZ"; } ;;
  komsu)  # ders 10 / 58 / 60: komşu kümesi (p345f ortak.sh A ∪ B + G1b listesi + şema / geri yükleme / göç + tarayıcılar + okuyanlar + G1c / G1d), Europe/Istanbul, dört parça
    if [ ! -f "$D/komsu-$BEKLENEN-p00" ]; then
      ( cd "$W" && {
        ls test/*.test.mjs | grep -E "^test/(devir|.*kilit|.*yaslandirma|birlesik-d-ktb-supheli-252|mutabakat|guvenilirlik|banka-210-mutabakat)"
        grep -rlE "obligation-queue|receivable-aging|doubtful|plan-reader|obligation-input|general-ledger|cash-?flow|nakit|calendar|takvim|installment|taksit|aging|yaslandirma|dueItem|vade" test --include=*.test.mjs | grep -E "^test/[^/]+\.test\.mjs$"
        cat "$Y/yedek-ana/d3/g1b/komsu-listesi.txt"
        find test -name '*.test.mjs' -not -path '*/node_modules/*' | grep -iE 'sema|schema|restore|geri-?yukle|yedek|backup|migrat|goc'
        printf '%s\n' test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs \
          test/izt-izleyen-tur-250.test.mjs test/supheli-degersiz-s264-250.test.mjs test/supheli-degersiz-siniri-m2-251.test.mjs test/yapim-asamasi-kapisi.test.mjs \
          test/p0-kilit-artimli-253.test.mjs test/tyk-tur2b1-250.test.mjs
      } | sed 's#^\./##' | LC_ALL=C sort -u ) > "$D/komsu-$BEKLENEN.txt"
      ( cd "$W" && while read -r f; do [ -f "$f" ] || echo "    KOMŞU LİSTESİNDE OLMAYAN DOSYA: $f"; done < "$D/komsu-$BEKLENEN.txt" ) >> "$OZ"
      NK=$(wc -l < "$D/komsu-$BEKLENEN.txt"); PK=$(( (NK + 3) / 4 ))
      split -d -l "$PK" "$D/komsu-$BEKLENEN.txt" "$D/komsu-$BEKLENEN-p"
      echo "$(date -u +%H:%M:%S) KOMŞU LİSTESİ: $NK dosya (BEKLENEN 620; 4 parça × ≤$PK)" >> "$OZ"
      yedekle "komşu listesi"
    fi
    for p in 00 01 02 03; do kos son-komsu-IST-p$p Europe/Istanbul 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/komsu-$BEKLENEN-p$p"); done
    echo "    KOMŞU ÖZETİ (BEKLENEN hepsi yeşil):" >> "$OZ"; kanit_ozet son-komsu-IST- >> "$OZ" ;;
  kahin)
    git -C "$W" show HEAD:test/bagimsiz/cari/YAPIM-ASAMASI.json > "$D/yapim-eski-$BEKLENEN.json"
    kos son-kahin-cari-UTC UTC 2700 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz
    kos son-kahin-cari-UTC-denetim UTC 2700 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs
    cp "$W/test/bagimsiz/cari/YAPIM-ASAMASI.json" "$D/yapim-yeni-$BEKLENEN.json"
    if [ -n "$(git -C "$W" status --porcelain -- test/bagimsiz/cari/YAPIM-ASAMASI.json)" ]; then
      echo "    YAPIM LİSTESİ DEĞİŞTİ — yayın adayında BOŞ kalmalıydı (fark aşağıda; ders 6). Dosya ağaçta eski hâline döndürüldü (kanıt kopyası: yapim-yeni-$BEKLENEN.json)" >> "$OZ"
      python3 -I - "$D/yapim-eski-$BEKLENEN.json" "$D/yapim-yeni-$BEKLENEN.json" >> "$OZ" <<'PY'
import json, sys
def keys(p):
    d = json.load(open(p, encoding='utf-8'))
    items = d if isinstance(d, list) else (d.get('kayitlar') or [])
    return {json.dumps(it, sort_keys=True, ensure_ascii=False) for it in items}
e, y = keys(sys.argv[1]), keys(sys.argv[2])
print(f'    yapım: eski {len(e)} kayıt, yeni {len(y)} kayıt; YENİ {len(y - e)}, KAPANAN {len(e - y)}')
for k in sorted(y - e): print('      + ' + k[:400])
for k in sorted(e - y): print('      - ' + k[:400])
PY
      git -C "$W" checkout -- test/bagimsiz/cari/YAPIM-ASAMASI.json
    else
      echo "    yapım listesi DEĞİŞMEDİ (beklenen: boş kaldı — $(python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1],encoding="utf-8")); print(len(d if isinstance(d,list) else (d.get("kayitlar") or [])))' "$D/yapim-yeni-$BEKLENEN.json") kayıt)" >> "$OZ"
    fi
    kos son-kahin-cari-IST Europe/Istanbul 2700 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs
    for tz in UTC Europe/Istanbul; do
      n=${tz/Europe\/Istanbul/IST}
      kos son-kahin-defter-$n "$tz" 1500 npm run test:kahin-defter
      kos son-muh-model-$n "$tz" 900 python3 -I -B test/bagimsiz/muhasebe/test_model.py
    done
    kos son-surucu-UTC UTC 3000 npm run test:surucu-muhasebe
    { echo "    KÂHİN SATIRLARI (BEKLENEN cari 35.475 / 35.475 + 616 bilinen, defter 187 / 0 fark, model 0 kırmızı):"
      for f in son-kahin-cari-UTC son-kahin-cari-IST son-kahin-defter-UTC son-kahin-defter-IST son-muh-model-UTC son-muh-model-IST; do
        echo "      == $f: $(grep -E '^\[kanit\]' "$D/$f.out" | tail -1 | cut -c1-200)"
        grep -hE 'denetim|bilinen|BİLİNEN|BULGU|fark|yakalan|Ran |FAILED|OK$|^OK|geçti' "$D/$f.out" | grep -v '^\[kanit\]' | tail -4 | cut -c1-220 | sed 's/^/         /'
      done; } >> "$OZ"
    python3 -I - "$Y/yedek-ana/d3/p2e-yk/surucu.out" "$D/son-surucu-UTC.out" >> "$OZ" <<'PY'
import re, sys
r = re.compile(r'^\s+(\S+) \[(UTC|Europe/Istanbul)\] öz denetim (.*?)\s+\(\d+ sn \+ \d+ sn\)\s*$')
def oku(p):
    s, top = {}, {}
    try:
        L = open(p, encoding='utf-8', errors='replace').read().split('\n')
    except Exception as e:
        return None, {'hata': str(e)}
    for l in L:
        m = r.match(l)
        if m: s[(m.group(1), m.group(2))] = m.group(3)
        m2 = re.match(r'^# (tests|pass|fail|cancelled|skipped) (\d+)', l)
        if m2: top[m2.group(1)] = int(m2.group(2))
    return s, top
t, tt = oku(sys.argv[1]); y, yt = oku(sys.argv[2])
print(f'    SÜRÜCÜ: P2e tabanı {tt} · son aday {yt}')
if t is None or y is None:
    print('    SÜRÜCÜ KARŞILAŞTIRMASI OKUNAMADI — BELİRSİZ'); sys.exit(0)
fark = [k for k in sorted(set(t) | set(y)) if t.get(k) != y.get(k)]
print(f'    öz denetim satırı: taban {len(t)}, son aday {len(y)}; FARKLI {len(fark)} (her biri okunur — ders 6)')
for k in fark[:80]:
    print(f'      {k[0]} [{k[1]}]\n        P2e : {t.get(k, "YOK")}\n        son : {y.get(k, "YOK")}')
PY
    ;;
  e2e)
    V251=$(eski_kur v2.5.1) || exit 1
    V252=$(eski_kur v2.5.2) || exit 1
    G1B=$(eski_kur t253-g1-brl) || exit 1
    for e in senaryo-210 senaryo-211 senaryo-212 senaryo-213 senaryo-214 senaryo-215 senaryo-216 senaryo-217 senaryo-218 senaryo-is-akisi-248 senaryo-raporlar \
             senaryo-tablodan-aktar senaryo-tarih-248 senaryo-taslak senaryo-whatsapp ui-ux-217 senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252; do
      kos son-e2e-$e-UTC UTC 1200 env EKRAN_DIR="$TMPDIR/ekran-$e-UTC" D5_DOM_OUT="$TMPDIR/dom-$e-UTC" node test/e2e/$e.mjs
    done
    kos son-e2e-senaryo-d5-v251-devir-252-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5-v251-UTC" node test/e2e/senaryo-d5-v251-devir-252.mjs
    kos son-e2e-senaryo-d5t2-devirsiz-g1brl-UTC UTC 1200 env ESKI="$G1B" CIKTI="$D/d5t2-devirsiz-g1brl-$BEKLENEN.json" node test/e2e/senaryo-d5t2-devirsiz.mjs
    kos son-e2e-senaryo-d5t2-devirsiz-v252-UTC UTC 1200 env ESKI="$V252" CIKTI="$D/d5t2-devirsiz-v252-$BEKLENEN.json" node test/e2e/senaryo-d5t2-devirsiz.mjs
    kos son-e2e-senaryo-d5t2-v251-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t2-v251-UTC" node test/e2e/senaryo-d5t2-v251.mjs
    kos son-e2e-senaryo-d5t3-v251-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-UTC" node test/e2e/senaryo-d5t3-v251.mjs
    kos son-e2e-senaryo-d5-devir-252-IST Europe/Istanbul 1200 env EKRAN_DIR="$TMPDIR/ekran-d5-devir-IST" node test/e2e/senaryo-d5-devir-252.mjs
    kos son-e2e-senaryo-d5t3-v251-IST Europe/Istanbul 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-IST" node test/e2e/senaryo-d5t3-v251.mjs
    mkdir -p "$D/s229-$BEKLENEN"
    kos son-e2e-yuruyus-s229-250-IST Europe/Istanbul 1500 env ROOT="$W" OUT="$D/s229-$BEKLENEN" node test/e2e/yuruyus-s229-250.mjs
    { echo "    UÇTAN UCA ÖZETİ (BEKLENEN: d5t2-devirsiz dışında hepsi çıkış 0; G1c sayıları):"; kanit_ozet son-e2e-
      echo "    yuruyus-s229: $(grep -cE 'BEKLENEN DEĞİL: 0' "$D/son-e2e-yuruyus-s229-250-IST.out") × 'BEKLENEN DEĞİL: 0' · $(grep -E 'BEKLENEN DEĞİL:|sayfa hatası' "$D/son-e2e-yuruyus-s229-250-IST.out" | tail -2 | tr '\n' ' ' | cut -c1-200)"
      for k in g1brl v252; do echo "    d5t2-devirsiz ESKI=$k farkları (okunur):"; grep -E 'ilk fark|FARK|fark|istek' "$D/son-e2e-senaryo-d5t2-devirsiz-$k-UTC.out" | grep -v '^\[kanit\]' | head -40 | cut -c1-300 | sed 's/^/      /'; done; } >> "$OZ"
    for k in "$W" "$V251" "$V252" "$G1B"; do temiz "$k" || echo "$(date -u +%H:%M:%S) KOŞUDAN SONRA TEMİZ DEĞİL: $k — $(git -C "$k" status --porcelain | grep -v node_modules | head -5 | tr '\n' ' ')" >> "$OZ"; done ;;
  d3)
    for c in "v2.5.1 UTC" "v2.5.1 Europe/Istanbul" "v2.5.2 UTC" "v2.5.2 Europe/Istanbul"; do
      set -- $c; ESKIS=$1; TZV=$2; AD=$(echo "$TZV" | tr '/' '-')
      TAP=$D/d3-$ESKIS-$AD-t7-$BEKLENEN.tap
      if [ -f "$TAP" ] && grep -q -E '^# duration_ms ' "$TAP"; then echo "$(date -u +%H:%M:%S) ATLANDI d3 $ESKIS $TZV — tamamlanmış çıktı var" >> "$OZ"; continue; fi
      E=$(eski_kur "$ESKIS") || exit 1
      echo "$(date -u +%H:%M:%S) BAŞLA d3 eski $ESKIS ($(git -C "$E" rev-parse --short=9 HEAD)) TZ $TZV tohum 7 yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
      ( cd "$W" && TZ=$TZV YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 2400 node test/devir-d3-gercek-veri.mjs --eski "$E" --tohum 7 ) > "$TAP" 2>&1
      r=$?
      echo "$(date -u +%H:%M:%S) BİTTİ d3 $ESKIS $TZV çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$TAP" | tr '\n' ' ')" >> "$OZ"
      python3 -I - "$TAP" >> "$OZ" <<'PY'
import re, sys
L = open(sys.argv[1], encoding='utf-8', errors='replace').read().split('\n')
kir = {int(m.group(1)): l for l in L for m in [re.match(r'^\s*not ok (\d+) - ', l)] if m}
ok = {int(m.group(1)): l for l in L for m in [re.match(r'^\s*ok (\d+) - ', l)] if m}
toplam = len(kir) + len(ok)
bek = {1, 2, 9, 19}
neden = {1: 'kdv-mahsup-yapilmamis', 9: 'kdv-mahsup-yapilmamis', 19: 'kdv-mahsup-yapilmamis'}
uyar = []
if toplam != 22: uyar.append(f'denetim sayısı {toplam} (BEKLENEN 22)')
if set(kir) != bek: uyar.append(f'kırmızılar {sorted(kir)} (BEKLENEN {sorted(bek)})')
for n, s in neden.items():
    if n in kir and s not in kir[n]: uyar.append(f'{n} kırmızısının nedeninde {s} yok')
for n in (13, 14):
    if n not in ok: uyar.append(f'{n} YEŞİL değil')
if 13 in ok and 'sınıf dışı fark 0' not in ok[13]: uyar.append('13: sınıf dışı fark 0 değil')
print('    d3 HÜKÜM: ' + ('BEKLENENLE BİREBİR (22 / 18 / 4; kırmızılar 1, 2, 9, 19 beklenen nedenle)' if not uyar else 'BEKLENEN DIŞI — ' + '; '.join(uyar) + ' (ders 6)'))
for n in sorted(kir): print('      ' + kir[n].strip()[:280])
for n in (13, 14):
    if n in ok: print('      ' + ok[n].strip()[:280])
PY
      grep -E 'S-KD-1 iletisi|BEKLENEN FARK|DURDURUR|azald|veri klasörü|cümle' "$TAP" | grep -vE '^\s*(not )?ok ' | cut -c1-300 | sed 's/^/    /' | head -20 >> "$OZ"
      temiz "$E" || echo "    eski kopya koşudan sonra temiz değil: $E" >> "$OZ"
      yedekle "d3 $ESKIS $TZV çıkış $r"
    done ;;
  ekran)
    V252=$(eski_kur v2.5.2) || exit 1
    P345=$Y/yedek-ana/d3/p345f
    C5B=$ANA/docs/devir/sonraki-surum/not-defteri/ana-kabul-betik/yuruyus.mjs
    yuru() {  # $1 ad, $2 kod kökü, $3 betik — İstanbul saatinde (gerçek kurulum — ders 14), yük sarıcısıyla (ders 52); geçici veri belleğe
      local ad=$1 kok=$2 betik=$3 out=$D/ekran-$1-$BEKLENEN tmpd=/dev/shm/son-ekran-$1-$$
      if [ -f "$out/bitti" ]; then echo "$(date -u +%H:%M:%S) ATLANDI ekran $ad — tamamlanmış çıktı var" >> "$OZ"; return 0; fi
      mkdir -p "$out" "$tmpd" || return 1
      echo "$(date -u +%H:%M:%S) BAŞLA ekran $ad · kod $(git -C "$kok" rev-parse --short=9 HEAD) · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
      YUK_KILIT_BEKLE=3600 timeout -k 5 1800 bash /root/destek-ortam/yuk-kilit.sh env TZ=Europe/Istanbul TMPDIR="$tmpd" ROOT="$kok" OUT="$out" node "$betik" > "$out/kosu.out" 2>&1
      local r=$?
      rm -rf "$tmpd"
      echo "$(date -u +%H:%M:%S) BİTTİ ekran $ad çıkış $r · $(grep -E 'YÜRÜYÜŞ ÖZET|sayfa hatası|HATA' "$out/kosu.out" | tail -2 | tr '\n' ' ' | cut -c1-220) · görüntü $(ls "$out" | grep -c '\.png$')" >> "$OZ"
      [ $r -eq 0 ] && ! grep -q '^HATA' "$out/kosu.out" && echo "çıkış $r" > "$out/bitti"
      yedekle "ekran $ad çıkış $r"
    }
    yuru p345 "$W" "$P345/yuruyus-p345.mjs"
    yuru c5b "$W" "$C5B"
    yuru c5b-v252 "$V252" "$C5B"
    { echo "    (a) p345 son aday ↔ p345f koşusu (yuruyus-p345-yeni.out) — öğe başlıkları (BEKLENEN: = yaşlandırma, = taksit-kartları, = sayfaHatasi; ≠ diğer yedisi):"
      grep -E '^(=|≠) |YÜRÜYÜŞ ÖZET' "$D/ekran-p345-$BEKLENEN/kosu.out" | sed 's/^/      /'
      echo "    (a) satır farkı (p345f → son aday; her fark okunur):"
      diff "$P345/yuruyus-p345-yeni.out" "$D/ekran-p345-$BEKLENEN/kosu.out" | head -120 | cut -c1-260 | sed 's/^/      /'
      echo "    (b) Ç5-B günlük iş akışı: v2.5.2 → son aday satır farkı (her fark 2.5.3 kararına eşlenir):"
      diff "$D/ekran-c5b-v252-$BEKLENEN/kosu.out" "$D/ekran-c5b-$BEKLENEN/kosu.out" | head -160 | cut -c1-260 | sed 's/^/      /'; } >> "$OZ"
    temiz "$V252" || echo "    v2.5.2 kopyası koşudan sonra temiz değil" >> "$OZ" ;;
  hiz)  # TEK GEÇİŞ; TABAN t253-taban (program = v2.5.2), YENİ = W; ölçüm betikleri hiz-p1 / p1f AYNEN; yöntem hiz-g1b.sh ile AYNI
    H=$Y/yedek-ana/d3/hiz-p1
    WA=$Y/yedek-ana/d3/p1f/hiz/olc-wa.mjs
    HB=$B/hiz-son; N=${HIZ_N:-200}; S=$D/hiz
    mkdir -p "$S" "$HB/tmp" || exit 1
    export TZ=UTC TMPDIR=$HB/tmp
    TABAN=$(eski_kur t253-taban) || exit 1
    veri() { rm -rf "$HB/veri" && mkdir -p "$HB/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$HB/veri/data" && rm -f "$HB"/veri/data/*.sqlite-shm && sync; }
    echo "HIZ SON ADAY TEK GEÇİŞ · taban $(git -C "$TABAN" rev-parse --short=9 HEAD) (t253-taban; program = v2.5.2) · yeni $BEKLENEN · N $N · $(date -u +%H:%M:%S)" >> "$OZ"
    exec 8>/root/destek-ortam/olcum.lock; t0=$(date +%s)
    flock -x -w 3600 8 || { echo "ÖLÇÜLMEDİ — kilit (3600 sn)" >> "$OZ"; yedekle "hız kilidi alınamadı"; exit 3; }
    echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
    for is in k8:taban k8:yeni p4b:taban p4b:yeni yas:taban yas:yeni wa:taban wa:yeni; do tur=${is%%:*}; ad=${is#*:}; [ "$ad" = taban ] && R=$TABAN || R=$W
      if [ -s "$S/$tur-$ad.json" ]; then echo "ATLANDI $tur $ad — ölçüm dosyası var" >> "$OZ"; continue; fi
      veri || exit 1
      for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
      onc=$(cut -d' ' -f1 /proc/loadavg); gec=$(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')
      echo "=== $tur $ad · $(date -u +%H:%M:%S) · başta yük $onc · $gec" >> "$OZ"
      case "$tur" in
        k8) ( cd "$R" && timeout -k 5 2400 node --disable-warning=ExperimentalWarning "$H/olc-k8p1.mjs" "$R" "$HB/veri" "$S/k8-$ad.json" "$N" ) > "$S/k8-$ad.out" 2>&1 ;;
        yas) ( cd "$R" && timeout -k 5 1200 node --disable-warning=ExperimentalWarning "$H/olc-yas.mjs" "$R" "$HB/veri" "$S/yas-$ad.json" ) > "$S/yas-$ad.out" 2>&1 ;;
        wa) ( cd "$R" && timeout -k 5 1200 node --disable-warning=ExperimentalWarning "$WA" "$R" "$HB/veri" "$S/wa-$ad.json" ) > "$S/wa-$ad.out" 2>&1 ;;
        p4b) ( cd "$R" && timeout -k 5 1800 node --disable-warning=ExperimentalWarning "$H/olc-p345.mjs" "$R" "$HB/veri" "$S/p4b-$ad.json" ) > "$S/p4b-$ad.out" 2>&1 ;;
      esac
      echo "çıkış $? · $(tail -1 "$S/$tur-$ad.out" | cut -c1-300) · sonda yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
      echo "  dış süreçler (işlemci > %5, ölçüm dışı): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-(k8p1|p345|yas|wa)/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> "$OZ"
      yedekle "hız $tur $ad"
    done
    flock -u 8
    rm -rf "$HB/veri"
    python3 -I - "$S" >> "$OZ" <<'PY'
import json, os, sys
S = sys.argv[1]
def med(v):
    if isinstance(v, dict):
        if isinstance(v.get('medyan'), (int, float)): return v['medyan']
        m = v.get('ms')
        if isinstance(m, (int, float)): return m
        if isinstance(m, list) and m: return sorted(m)[len(m) // 2]
    return None
bulgu = 0
for tur in ('k8', 'p4b', 'yas', 'wa'):
    try:
        t = json.load(open(os.path.join(S, f'{tur}-taban.json'), encoding='utf-8')); y = json.load(open(os.path.join(S, f'{tur}-yeni.json'), encoding='utf-8'))
    except Exception as e:
        print(f'=== {tur}: OKUNAMADI ({e}) — BELİRSİZ'); continue
    print(f'=== {tur}: geçerli taban {t.get("gecerli")} yeni {y.get("gecerli")} · yük taban {t.get("yukBasta")} / yeni {y.get("yukBasta")}')
    to, yo = t.get('olcum') or {}, y.get('olcum') or {}
    for k in list(to) + [k for k in yo if k not in to]:
        tv, yv = to.get(k), yo.get(k)
        if tv is None or yv is None:
            print(f'  {k:34s} {"TABANDA YOK" if tv is None else "YENİDE YOK"} · {med(yv if tv is None else tv)} ms'); continue
        a, b = med(tv), med(yv)
        ts, ys = (tv.get('status') if isinstance(tv, dict) else None), (yv.get('status') if isinstance(yv, dict) else None)
        isaret = ''
        if ts not in (None, 200) and ys == 200:
            sure = f'tabanda yok (durum {ts}) · yeni {b} ms'
        elif a is not None and b is not None:
            fark = b - a; yuzde = (fark / a * 100) if a else 0
            if fark >= 1000 and yuzde >= 20:
                isaret = ' ← BULGU (≥ 1 sn ve ≥ %20; kullanıcıya sorulur — ders 53 (a))'; bulgu += 1
            sure = f'{a:>10.1f} → {b:>10.1f} ms ({fark:+.1f} ms, {yuzde:+.1f}%)'
        else:
            sure = f'{a} → {b}'
        yf = [al for al in ('durum', 'status', 'ozet', 'satir', 'state', 'kirmizi', 'durdurur', 'nedenler') if isinstance(tv, dict) and isinstance(yv, dict) and (al in tv or al in yv) and tv.get(al) != yv.get(al)]
        print(f'  {k:34s} {sure}{isaret}{" · yanıt farkı: " + ",".join(yf) if yf else ""}')
print(f'HIZ BULGU sayısı: {bulgu}')
PY
    yedekle "hız özeti"
    temiz "$TABAN" || echo "    taban kopyası koşudan sonra temiz değil" >> "$OZ" ;;
  *) echo "bilinmeyen iş $IS" >> "$OZ"; exit 1 ;;
esac
temiz "$W" || echo "$(date -u +%H:%M:%S) ADAY AĞACI KOŞUDAN SONRA TEMİZ DEĞİL: $(git -C "$W" status --porcelain | grep -v node_modules | head -5 | tr '\n' ' ')" >> "$OZ"
echo "$(date -u +%H:%M:%S) $IS BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "$IS bitti"
