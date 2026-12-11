#!/bin/bash
# 11.12.2026 — SON ADAY 2.5.2: ANA OTURUMUN SON KAPISI (iş listesi D BM-SON-DUZ-1 'SIRADAKİ', BM-MSUX-R (5); Verimlilik 'ADAY KAPISI SON DALGADA'; S-BITIS-1 = A).
#   Ağaç W = /root/destek-ortam/ana-yk/aday: t252-aday-belge (04bb9be23) + O-1 (merge --no-ff t252-son-o1) + DEĞİŞİKLİKLER §1 cümlesi (+ gerekirse sürücü eşlemesi)
#   = BEKLENEN (2. argüman, 9 hane). Kanıt commit'e göre klasörlenir (kanit/<BEKLENEN>/); başka commit'in kanıtı sayılmaz.
#   Her iş AYRI arka plan işi, dış sınır 2 saat (ders 50 / 55; sıradaki öncekinin bildirimi gelince başlar). TEST BÖLME: her parça ≤ ~30 dk, biter bitmez kanıtı ana
#   yedek dalına; kopmada aynı commit'te TAMAMLANMIŞ (süre sınırına / sinyale takılmamış) kanıtı olan parça yeniden koşulmaz, yalnız yarım kalan. Kırmızı parça
#   yeşil aramak için YENİDEN KOŞULMAZ (ders 20); nedeni okunur (ders 38). Kilit beklemesi süreye sayılmaz (yuk-kilit.sh).
#   kahin : O-1 birleşiminden HEMEN sonra, dar kontrolden ÖNCE (AKIŞ: birleştirmeden önce CI'nin kâhin ↔ program adımları yerelde; sürücü eşlemesi gerekirse burada görülür).
#           B2 TABANI (t252-b2; BM-B2-KAHIN / BM-B2-SURUCU — aynı sayılar beklenir, O-1 / MM-1'in alanı devir ön denetimi ve Devri Yenile):
#             kâhin defter 187 denetim 0 fark; kâhin cari 30.986 / 30.986 (629 bilinen) çıkış 0 — UTC + İST;
#             muhasebe modeli 380 / 380 — UTC + İST;
#             muhasebe sürücüsü BİR KEZ (her koşu bütün senaryoları iki TZ'de koşar): 25.900 test, 24.840 geçti, 328 kırmızı (bilinen P / K / R), 732 atlandı,
#               SINIFLANMADI 48 — farklı çıkan her senaryo tek tek okunur (O-1'in devir ön denetimi dışında fark beklenmez);
#             kâhin klasörünü okuyan testler + kaynak tarayıcılar (ders 58) — UTC + İST;
#           d79 OLUMLU DENETİMİ (BM-BIRLESIK-K-YK 'ayırt edici tek koşu' — KAHIN_PROGRAM_KOKU düzeneğinin v2.5.1'i gerçekten koştuğu): kâhin koşucusu d79 senaryosu,
#             program = aday ağacı ve v2.5.1 (git archive kopyası ana-yk/v251-k), UTC + İST.
#             ÖNCEDEN YAZILAN BEKLENEN: aday → SKF2 açık 0, S gecikmiş 0, kart KS toplam 600 / kalan 600 / ödenen 0, S bakiye 600 (S-KLDK-2 = A);
#             v2.5.1 → SKF2 açık 300 (kilit dalı yok — iade kartı küçültür). İki program SKF2'de AYNI sayıyı verirse düzenek kanıtlanmamış sayılır ve
#             d82'nin v2.5.1 sayısı yeniden okunur (ders 6).
#   e2e   : (YALNIZ dar kontrol TEMİZSE) CI DIŞI arayüz senaryoları (ders 8, 37): 2.5.1 aday kapısının 15'i + ui-ux-217 (önceki koşularda ölçülmüş toplam ~22 dk) +
#           devir senaryoları (~8 dk): d5-devir-252 UTC + İST, d5-devirsiz-dom-252, d5-v251-devir-252 (D5_V251 = v2.5.1'in gerçek kodu), d5t2-devirsiz
#           (ESKI = t252-s7-d c319431b4 — devirsiz ekranın son doğrulanmış tabanı; her fark tek tek okunur: sürüm numarası 2.5.2 BEKLENEN fark), d5t2-v251,
#           d5t3-v251 UTC + İST. ci.yml'nin e2e'leri CI'de koşar (bağımsız koşucu — KANIT KURALI 1), yerelde yinelenmez; test/e2e'deki kalan 21 dosya yardımcı /
#           yarış üretimi / ön yükleme (11.12 04:2x listelendi, okundu). Eski kopyalar git worktree (ders 23 / 54); koşudan önce ve sonra temiz denetlenir.
#   d3    : (YALNIZ dar kontrol TEMİZSE) d3 gerçek veri (görev #17; BM-D3GV-1), tohum 7: --eski v2.5.0 UTC + İstanbul, --eski v2.5.1 İstanbul
#           (önceki koşu ~10 dk; sınır 40 dk). ÖNCEDEN YAZILAN BEKLENEN: v2.5.0 → 2 YEŞİL (S-KD-1 carileri 4 / 4), 1 KIRMIZI yalnız KDV yüzünden, 9 ve 19 KIRMIZI
#           (kdv-mahsup-yapilmamis), kalan YEŞİL, sınıf dışı fark 0; v2.5.1 → 1 ve 2 KIRMIZI tasarım gereği (2.5.1 kartı Kayıt Tarihi'nde yazıyor), 9 / 19 KDV,
#           kalan YEŞİL. O-1'in 'azaldı' cümlesi BEKLENMİYOR; beklenti dışı her kırmızı ya da DURDURUR nedeni ders 6 ile okunur.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/son
B=/root/destek-ortam/ana-yk
W=$B/aday
V=$B/v251-k
IS=${1:?iş adı: kahin | dar | e2e | d3}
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
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/son && git commit -q -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "yedek-ana: son aday kapısı 11.12 — $1" ) >> "$D/yedek.log" 2>&1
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
d79() {  # $1 TZ, $2 aday | v251
  local tz=$1 prog=$2 n=${1//\//_}
  local c=$D/d79/$BEKLENEN/$n-$prog
  if [ -f "$c.bitti" ]; then echo "$(date -u +%H:%M:%S) ATLANDI d79 $n $prog — tamamlanmış çıktı var: $(cat "$c.bitti")" >> "$OZ"; return 0; fi
  mkdir -p "$c" || return 1
  local kok=(); [ "$prog" = v251 ] && kok=(env KAHIN_PROGRAM_KOKU="$V")
  echo "$(date -u +%H:%M:%S) BAŞLA d79 $n $prog yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$W" && TZ=$tz YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 "${kok[@]}" node test/bagimsiz/cari/kos.mjs test/bagimsiz/cari/senaryolar/d79-c5c-s-kldk-2-kilitten-sonra-bagli-iade.json --mutasyonsuz --cikti "$c" ) > "$c.out" 2>&1
  local r=$?
  local deger
  deger=$(python3 -I - "$c" <<'PY'
import json, os, re, sys
anah = re.compile(r'(?:^|:)(fatura:SKF2:acik|cari:S:gecikmis|kart:KS:toplam|kart:KS:kalan|kart:KS:odenen|cari:S:bakiye)$')
bulunan = {}
for kok, _, dosyalar in os.walk(sys.argv[1]):
    for f in sorted(dosyalar):
        if 'program' in f and f.endswith('.json'):
            try:
                v = json.load(open(os.path.join(kok, f), encoding='utf-8'))
            except Exception as e:
                print('OKUNAMADI', f, e); continue
            if isinstance(v, dict):
                for k, x in v.items():
                    if anah.search(k): bulunan[k] = x
print(' '.join(f'{k}={bulunan[k]}' for k in sorted(bulunan)) or 'PROGRAM DEĞERİ BULUNAMADI')
PY
)
  echo "$(date -u +%H:%M:%S) BİTTİ d79 $n $prog çıkış $r; $(grep -m1 -E 'tuttu' "$c.out" | cut -c1-200); $deger" >> "$OZ"
  [ "$deger" = "PROGRAM DEĞERİ BULUNAMADI" ] || echo "çıkış $r; $deger" > "$c.bitti"
  yedekle "d79 $n $prog çıkış $r"
}
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$BEKLENEN" ] || { echo "$(date -u +%H:%M:%S) aday ağacı $BEKLENEN değil — DUR" >> "$OZ"; exit 1; }
temiz "$W" || { echo "$(date -u +%H:%M:%S) aday ağacı temiz değil — DUR" >> "$OZ"; exit 1; }
TAM=$(git -C "$W" rev-parse HEAD)
[ -L "$W/node_modules" ] || [ -d "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI $IS aday $BEKLENEN; yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}'); $(grup)" >> "$OZ"
case $IS in
  kahin)
    [ "$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$V/package.json")" = 2.5.1 ] || { echo "v251-k kopyası 2.5.1 değil — DUR" >> "$OZ"; exit 1; }
    for tz in UTC Europe/Istanbul; do d79 "$tz" aday; d79 "$tz" v251; done
    python3 -I - "$D/d79/$BEKLENEN" >> "$OZ" <<'PY'
import os, re, sys
k = sys.argv[1]
def skf2(ad):
    try:
        s = open(os.path.join(k, ad + '.bitti'), encoding='utf-8').read()
    except Exception:
        return None
    m = re.search(r'fatura:SKF2:acik=(\S+)', s)
    return m.group(1) if m else None
def sayi(x):
    try:
        return float(str(x).replace('.', '').replace(',', '.')) if ',' in str(x) else float(x)
    except Exception:
        return None
for n in ('UTC', 'Europe_Istanbul'):
    a, v = skf2(n + '-aday'), skf2(n + '-v251')
    if a is None or v is None or sayi(a) is None or sayi(v) is None:
        print(f'    d79 OLUMLU DENETİM {n}: OKUNAMADI (aday {a}, v2.5.1 {v}) — BELİRSİZ')
    elif sayi(a) == 0 and sayi(v) != 0:
        print(f'    d79 OLUMLU DENETİM {n}: GEÇTİ — aday SKF2 açık {a}, v2.5.1 SKF2 açık {v} (iki program ayrışıyor; düzenek v2.5.1 kodunu koşuyor)')
    else:
        print(f'    d79 OLUMLU DENETİM {n}: BEKLENEN DIŞI — aday SKF2 açık {a}, v2.5.1 {v} (ders 6: yeniden üret, nedeni oku)')
PY
    for tz in UTC Europe/Istanbul; do
      n=${tz/Europe\/Istanbul/IST}
      kos son-kahin-defter-$n "$tz" 1500 npm run test:kahin-defter
      kos son-kahin-cari-$n "$tz" 3000 npm run test:kahin-cari
      kos son-muh-model-$n "$tz" 900 python3 -I -B test/bagimsiz/muhasebe/test_model.py
      kos son-okuyan-$n "$tz" 1800 node --test test/izt-izleyen-tur-250.test.mjs test/supheli-degersiz-s264-250.test.mjs test/supheli-degersiz-siniri-m2-251.test.mjs test/yapim-asamasi-kapisi.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/kanit-araci.test.mjs test/ci-kapi-listesi.test.mjs test/yazim-duzeni.test.mjs
    done
    kos son-surucu-UTC UTC 3000 npm run test:surucu-muhasebe ;;
  dar)  # 11.12 ~05:05 UTC eklendi — MM-1 × O-1 BİRLEŞİK AĞAÇ (son aday) ana oturum birleşim sınaması (AKIŞ; ders 9 / 10 / 58): iki farkın yeni + değişen birim testleri ve
        # O-1'in 45 dosyalık komşu listesi (kaynak tarayıcılar dahil) UTC + İST; ci.yml'deki ilgili uçtan uca senaryolar İST'de (CI UTC'de koşar; d5-devir-252 'e2e' işinde iki TZ).
        # ÖNCEDEN YAZILAN BEKLENEN: birim + komşu hepsi YEŞİL iki TZ (O-1 ağacında 16 / 16 + 488 / 488, MM-1 ağacında yeni + değişen testler yeşildi; birleşim çakışmasız);
        # sekiz uçtan uca senaryo İST'de YEŞİL. Hız kabul ölçümü YOK: değişen yollar Yenile'nin durma kolu (BM-SON-MM1-R 'gerekmez') ve ön denetimin saf işlevi (ay × mahsup; okuyucu / SQL değişmedi).
    mapfile -t TUM < <( { grep -E '^test/.+\.test\.mjs$' "$W/docs/kanit/2026-12-11/son-o1-test/is4-test-listesi.txt"; printf '%s\n' test/devir-son-o1-kdv-azalis-252.test.mjs test/son-mm1-ileti.test.mjs test/son-mm1-yenile-durma.test.mjs test/devir-ktapos2.test.mjs; } | awk '!g[$0]++')
    echo "    birim + komşu: ${#TUM[@]} dosya" >> "$OZ"
    for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}; kos son-dar-birim-$n "$tz" 1800 node --test "${TUM[@]}"; done
    for e in senaryo-son-mm1 senaryo-d5t2-yenile senaryo-kdv-mahsup-sonrasi-251 senaryo-bkt1-bildirim-252 senaryo-ui251-gorunum senaryo-kdv-devreden-251 senaryo-kdv-zincir-251 senaryo-defter-243; do
      mkdir -p "$TMPDIR/ekran-$e-IST"; kos son-dar-e2e-$e-IST Europe/Istanbul 1200 env EKRAN_DIR="$TMPDIR/ekran-$e-IST" node test/e2e/$e.mjs
    done ;;
  e2e)
    V251=$(eski_kur v2.5.1) || exit 1
    S7D=$(eski_kur t252-s7-d) || exit 1
    for e in senaryo-210 senaryo-211 senaryo-212 senaryo-213 senaryo-214 senaryo-215 senaryo-216 senaryo-217 senaryo-218 senaryo-is-akisi-248 senaryo-raporlar \
             senaryo-tablodan-aktar senaryo-tarih-248 senaryo-taslak senaryo-whatsapp ui-ux-217 senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252; do
      kos son-e2e-$e-UTC UTC 1200 env EKRAN_DIR="$TMPDIR/ekran-$e-UTC" D5_DOM_OUT="$TMPDIR/dom-$e-UTC" node test/e2e/$e.mjs
    done
    kos son-e2e-senaryo-d5-v251-devir-252-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5-v251-UTC" node test/e2e/senaryo-d5-v251-devir-252.mjs
    kos son-e2e-senaryo-d5t2-devirsiz-UTC UTC 1200 env ESKI="$S7D" CIKTI="$D/d5t2-devirsiz-fark-$BEKLENEN.json" node test/e2e/senaryo-d5t2-devirsiz.mjs
    kos son-e2e-senaryo-d5t2-v251-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t2-v251-UTC" node test/e2e/senaryo-d5t2-v251.mjs
    kos son-e2e-senaryo-d5t3-v251-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-UTC" node test/e2e/senaryo-d5t3-v251.mjs
    kos son-e2e-senaryo-d5-devir-252-IST Europe/Istanbul 1200 env EKRAN_DIR="$TMPDIR/ekran-d5-devir-IST" node test/e2e/senaryo-d5-devir-252.mjs
    kos son-e2e-senaryo-d5t3-v251-IST Europe/Istanbul 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-IST" node test/e2e/senaryo-d5t3-v251.mjs
    for k in "$W" "$S7D" "$V251"; do temiz "$k" || echo "$(date -u +%H:%M:%S) KOŞUDAN SONRA TEMİZ DEĞİL: $k — $(git -C "$k" status --porcelain | grep -v node_modules | head -5 | tr '\n' ' ')" >> "$OZ"; done ;;
  d3)
    for c in "v2.5.0 UTC" "v2.5.0 Europe/Istanbul" "v2.5.1 Europe/Istanbul"; do
      set -- $c; ESKIS=$1; TZV=$2; AD=$(echo "$TZV" | tr '/' '-')
      TAP=$D/d3-$ESKIS-$AD-t7-$BEKLENEN.tap
      if [ -f "$TAP" ] && grep -q -E '^# duration_ms ' "$TAP"; then echo "$(date -u +%H:%M:%S) ATLANDI d3 $ESKIS $TZV — tamamlanmış çıktı var" >> "$OZ"; continue; fi
      E=$(eski_kur "$ESKIS") || exit 1
      echo "$(date -u +%H:%M:%S) BAŞLA d3 eski $ESKIS ($(git -C "$E" rev-parse --short=9 HEAD)) TZ $TZV tohum 7 yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
      ( cd "$W" && TZ=$TZV YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 2400 node test/devir-d3-gercek-veri.mjs --eski "$E" --tohum 7 ) > "$TAP" 2>&1
      r=$?
      echo "$(date -u +%H:%M:%S) BİTTİ d3 $ESKIS $TZV çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$TAP" | tr '\n' ' ')" >> "$OZ"
      grep -E '^\s*(# )?not ok' "$TAP" | cut -c1-260 | sed 's/^/    /' >> "$OZ"
      grep -E 'S-KD-1 iletisi|BEKLENEN FARK|devirsiz eşdeğer|DURDURUR|azald|veri klasörü' "$TAP" | cut -c1-300 | sed 's/^/    /' >> "$OZ"
      temiz "$E" || echo "    eski kopya koşudan sonra temiz değil: $E" >> "$OZ"
      yedekle "d3 $ESKIS $TZV çıkış $r"
    done ;;
  *) echo "bilinmeyen iş $IS" >> "$OZ"; exit 1 ;;
esac
temiz "$W" || echo "$(date -u +%H:%M:%S) ADAY AĞACI KOŞUDAN SONRA TEMİZ DEĞİL: $(git -C "$W" status --porcelain | grep -v node_modules | head -5 | tr '\n' ' ')" >> "$OZ"
echo "$(date -u +%H:%M:%S) $IS BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "$IS bitti"
