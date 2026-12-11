#!/bin/bash
# 11.12.2026 — ADAY 3 = f7beac70c (UD #4586 düzeltme turu: ud4586b + c + d + e; S-UD4586-1 = A, -3 = A, -4 = A; BM-UD4586E-K8): ANA OTURUMUN AĞIR ADAY KAPISI
#   (Verimlilik 'ADAY KAPISI SON DALGADA'; S-BITIS-1 = A; ders 41: yapısal çekirdek değişikliği → bu adayda BİR KEZ tam npm test). Taban: kos-aday2.sh (koşulmadı — aday 2
#   ud4586c'de kalmıştı) ← kos-son.sh. S-FARK251-1 = B (kullanıcı 15:20 UTC) — açık bulgu yok; kâhin bakımı KC-40 kullanıcının 14:12 isteğiyle PARALEL (D BM-FARK251-KAPI-2):
#   'kahin' işi KC-40 BİRLEŞTİKTEN sonra, birleşik ağaçla (W= ve 2. argüman o commit) — beklenen sayıları o an bu başlığa eklenir (KC-40 raporu + ana oturum yeniden koşusu).
#   KAHIN (11.12 ~16:00 UTC, KC-40 bitti — fef57a73a = f7beac70c + yalnız kâhin / kanıt / rapor; program kodu BİREBİR): W=/root/destek-ortam/ana-yk/aday3k, 2. argüman fef57a73a.
#     ÖNCEDEN YAZILAN BEKLENEN: kâhin defter 187 / 0 fark (değişmedi); kâhin cari çıkış 0 — yeni k40-01…24 dahil, farklar YALNIZ kâhinin bilinen / etiketli sınıflarında
#     (S-DKUD4586E-1 = B, S-FARK251-1 = B ailesi — KC-40 '1.6 ADAYI' etiketi); etiketsiz her fark ders 6 ile okunur; muhasebe modeli 380 / 380; d79 olumlu denetim
#     aday SKF2 açık 0 / v2.5.1 300; okuyan testler + kaynak tarayıcılar yeşil; sürücü: B2 sayıları beklenir, farklı çıkan her senaryo okunur (UD4586 kart sayıları değiştirdi).
#     YAPIM-ASAMASI: birleşimde --yapim-asamasi-yaz ile AYNI commit'te yeniden üretilir; yayın adayında BOŞ olmalı.
#   Ağaç W (varsayılan /root/destek-ortam/ana-yk/aday3; W= ile değişir) = BEKLENEN (2. argüman, 9 hane). Kanıt commit'e göre klasörlenir (kanit/<BEKLENEN>/).
#   SIRA: dar → tam-1 → tam-2 → e2e → d3 → ekran (her biri ayrı arka plan işi, öncekinin bildirimiyle başlatılır — ders 50 / 55; yük kuralı); hız ayrı (hiz-ud4586.sh + hiz-k8.sh,
#   özel ölçüm kilidi); kahin KC-40'tan sonra.
#   tam-1 / tam-2 : TAM npm test BİR KEZ, UTC, beş parça (tam-1: p00–p02, tam-2: p03–p04; her parça ≤ ~30 dk). ÖNCEDEN YAZILAN BEKLENEN: hepsi YEŞİL (ud4586e son commit'inde
#                   değişen alan + komşu yeşil; son aday 1289379b6'nın CI'si yeşil). Her kırmızının nedeni okunur (ders 38).
#   dar   : t252-ud4586-taban..W EKLENEN ya da DEĞİŞEN test/*.test.mjs (ud4586b/c/d/e testleri + tyk-birlesik8-ekranlar-250) + beklentisi değişen uçtan uca senaryo-d5t3-b5
#           (ders 28), UTC + İST. BEKLENEN: hepsi YEŞİL (f7beac70c'de iki TZ yeşil görüldü — BM-UD4586E-YK; kod birebir).
#   ekran : yuruyus-aday3.mjs (İstanbul): k2, b2 (yuruyus-ud4586 beklenenleri AYNEN), k2-kaldir (ELLE yazılmış 2.5.1 kuralı beklenenleri), k2-yeniden (= k2) + AYNI yürüyüşün k2'si
#           2.5.1'in GERÇEK koduyla (eski-v2.5.1): k2-kaldir'in sayıları ve iade rozeti onunla birebir beklenir; sayfa hatası 0.
#   e2e (d5t2-devirsiz): ESKI = t252-ud4586-taban (son aday 1289379b6'nın kodu); BEKLENEN fark 0 (UD4586 yalnız kilitli dönemdeki işaretli iadede sayı değiştirir).
#   ---- Aşağısı kos-son.sh'tan AYNEN (son kapının iş tanımları; beklenen sayılar aynı — UD4586 kapsayan Mevcut Borç kartına uzanmaz: d79 değişmez) ----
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
D=$Y/yedek-ana/d2/aday3
B=/root/destek-ortam/ana-yk
W=${W:-$B/aday3}
V=$B/v251-k
IS=${1:?iş adı: kahin | dar | e2e | d3 | tam-1 | tam-2 | ekran}
BEKLENEN=${2:?son aday commit kısaltması (9 hane)}
KD=$D/kanit/$BEKLENEN
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { [ -r "$CG/memory.usage_in_bytes" ] && echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8
export TMPDIR=$B/tmp-aday3-$IS
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet-$IS.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/aday3 && git commit -q -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "yedek-ana: aday 3 kapısı (f7beac70c) 11.12 — $1" ) >> "$D/yedek.log" 2>&1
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
      kos a3-kahin-defter-$n "$tz" 1500 npm run test:kahin-defter
      kos a3-kahin-cari-$n "$tz" 3000 npm run test:kahin-cari
      kos a3-muh-model-$n "$tz" 900 python3 -I -B test/bagimsiz/muhasebe/test_model.py
      kos a3-okuyan-$n "$tz" 1800 node --test test/izt-izleyen-tur-250.test.mjs test/supheli-degersiz-s264-250.test.mjs test/supheli-degersiz-siniri-m2-251.test.mjs test/yapim-asamasi-kapisi.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/kanit-araci.test.mjs test/ci-kapi-listesi.test.mjs test/yazim-duzeni.test.mjs
    done
    kos a3-surucu-UTC UTC 3000 npm run test:surucu-muhasebe ;;
  dar)  # UD4586 birleşim dar testi (AKIŞ; ders 9 / 10 / 28): yeni testler + beklentisi değişen uçtan uca senaryo, iki TZ. Komşu taraması (geniş + dar + sıra + arşiv iadesi +
        # ders 60 + tarayıcılar) ud4586c'nin son commit'inde kos-yk.sh 'komsu' ile koşuldu (kod birebir — git diff boş denetlenir).
    mapfile -t TUM < <(git -C "$ANA" diff --name-only --diff-filter=AM t252-ud4586-taban "$TAM" -- 'test/*.test.mjs' 'test/**/*.test.mjs')
    [ ${#TUM[@]} -gt 0 ] || { echo "yeni test dosyası yok — DUR" >> "$OZ"; exit 1; }
    echo "    UD4586 eklenen / değişen testler: ${TUM[*]}" >> "$OZ"
    for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}; kos a3-dar-birim-$n "$tz" 1800 node --test "${TUM[@]}"; done
    for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}
      mkdir -p "$TMPDIR/ekran-d5t3-b5-$n"; kos a3-dar-e2e-senaryo-d5t3-b5-$n "$tz" 1200 env EKRAN_DIR="$TMPDIR/ekran-d5t3-b5-$n" node test/e2e/senaryo-d5t3-b5.mjs
    done ;;
  tam-1|tam-2)
    exec 9>/root/destek-ortam/tam-npm-test.lock
    flock -n 9 || { echo "$(date -u +%H:%M:%S) tam npm test kilidi DOLU — durdu" >> "$OZ"; yedekle "kilit dolu"; exit 1; }
    if [ ! -f "$D/tum-$BEKLENEN-p00" ]; then
      ( cd "$W" && find test -name '*.test.mjs' -not -path '*/node_modules/*' | LC_ALL=C sort ) > "$D/tum-birim-$BEKLENEN.txt"
      NB=$(wc -l < "$D/tum-birim-$BEKLENEN.txt"); PB=$(( (NB + 4) / 5 ))
      split -d -l "$PB" "$D/tum-birim-$BEKLENEN.txt" "$D/tum-$BEKLENEN-p"
      echo "$(date -u +%H:%M:%S) LİSTE: tüm birim $NB dosya (5 parça × ≤$PB)" >> "$OZ"
      yedekle "tam test listesi"
    fi
    case $IS in tam-1) PS="00 01 02";; tam-2) PS="03 04";; esac
    for p in $PS; do kos a3-tam-UTC-p$p UTC 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/tum-$BEKLENEN-p$p"); done ;;
  ekran)
    V251=$(eski_kur v2.5.1) || exit 1
    echo "$(date -u +%H:%M:%S) BAŞLA ekran yürüyüşü aday (hepsi) + v2.5.1 (k2) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
    ETIKET=aday-$BEKLENEN bash $D/kos-yuruyus-aday3.sh "$W" hepsi >> "$OZ" 2>&1; rc=$?
    ETIKET=v251 bash $D/kos-yuruyus-aday3.sh "$V251" k2 >> "$OZ" 2>&1; rc2=$?
    echo "$(date -u +%H:%M:%S) BİTTİ ekran yürüyüşü aday çıkış $rc · v2.5.1 k2 çıkış $rc2" >> "$OZ"
    python3 -I - "$D" "$BEKLENEN" >> "$OZ" <<'PY'
import glob, json, os, sys
d, bek = sys.argv[1:3]
def son(ek):
    l = sorted(glob.glob(os.path.join(d, f'ekran-*-{ek}', 'sonuc.json')), key=os.path.getmtime)
    return json.load(open(l[-1], encoding='utf-8')) if l else None
a, v = son('aday-' + bek), son('v251')
if not a or not v:
    print('    k2-kaldir ↔ v2.5.1 k2: OKUNAMADI (aday %s, v2.5.1 %s) — BELİRSİZ' % (bool(a), bool(v))); sys.exit(0)
def oz(sonuc, ad):
    return {k['ad'].split(': ', 1)[1]: k['gorulen'] for k in sonuc['karsilastirma'] if k['ad'].startswith(ad + ': ')}
ka, kv = oz(a, 'k2-kaldir'), oz(v, 'k2')
for anahtar in sorted(set(ka) | set(kv)):
    print('    %s k2-kaldir ↔ v2.5.1 k2 · %s · aday %s · v2.5.1 %s' % ('AYNI ' if ka.get(anahtar) == kv.get(anahtar) else 'FARKLI', anahtar, json.dumps(ka.get(anahtar), ensure_ascii=False), json.dumps(kv.get(anahtar), ensure_ascii=False)))
PY
    yedekle "ekran" ;;
  e2e)
    V251=$(eski_kur v2.5.1) || exit 1
    S7D=$(eski_kur t252-ud4586-taban) || exit 1  # d5t2-devirsiz ESKI = son doğrulanmış taban (son aday 1289379b6 kodu)
    for e in senaryo-210 senaryo-211 senaryo-212 senaryo-213 senaryo-214 senaryo-215 senaryo-216 senaryo-217 senaryo-218 senaryo-is-akisi-248 senaryo-raporlar \
             senaryo-tablodan-aktar senaryo-tarih-248 senaryo-taslak senaryo-whatsapp ui-ux-217 senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252; do
      kos a3-e2e-$e-UTC UTC 1200 env EKRAN_DIR="$TMPDIR/ekran-$e-UTC" D5_DOM_OUT="$TMPDIR/dom-$e-UTC" node test/e2e/$e.mjs
    done
    kos a3-e2e-senaryo-d5-v251-devir-252-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5-v251-UTC" node test/e2e/senaryo-d5-v251-devir-252.mjs
    kos a3-e2e-senaryo-d5t2-devirsiz-UTC UTC 1200 env ESKI="$S7D" CIKTI="$D/d5t2-devirsiz-fark-$BEKLENEN.json" node test/e2e/senaryo-d5t2-devirsiz.mjs
    kos a3-e2e-senaryo-d5t2-v251-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t2-v251-UTC" node test/e2e/senaryo-d5t2-v251.mjs
    kos a3-e2e-senaryo-d5t3-v251-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-UTC" node test/e2e/senaryo-d5t3-v251.mjs
    kos a3-e2e-senaryo-d5-devir-252-IST Europe/Istanbul 1200 env EKRAN_DIR="$TMPDIR/ekran-d5-devir-IST" node test/e2e/senaryo-d5-devir-252.mjs
    kos a3-e2e-senaryo-d5t3-v251-IST Europe/Istanbul 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-IST" node test/e2e/senaryo-d5t3-v251.mjs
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
