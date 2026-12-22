#!/bin/bash
# 22.12.2026 — 2.5.3 SON ADAY 3 KAPISI (S-KS413-1 = A geri alması birleşmiş aday) — ANA OTURUM. d3/son/kos-son.sh'in aynı adımları; FARK: bağımsız parçalar YAN YANA koşar (P, varsayılan 3),
# her parçanın kendi TMPDIR'i var, biten parçanın geçici klasörü silinir (yalnız kendi tam yolu). Denetim sayısı ve içerik azaltılmadı.
# Kullanım: P=3 bash kos-son3.sh <tam | komsu | kahin | e2e | d3 | ekran | hiz> <aday commit 9 hane>   (W= sınanacak ağaç; varsayılan /root/destek-ortam/ana-yk/son3)
# SIRA (ORTAM DENETİMİ: yük > 4 ya da boş bellek < 2 GB ise yeni iş başlatılmaz): tam → komsu → kahin → e2e → d3 → ekran → hiz (hız EN SONA, TEK BAŞINA — ders 15 / 52).
#
# ÖNCEDEN YAZILAN BEKLENEN (22.12.2026 04:20 UTC, koşudan ÖNCE; dayanak: önceki son aday fd221fd96'nın kapısı — D BM-253-KAPI-SON-1…4 — ve bu turun farkı):
#  tam   : UTC, 905 dosya (904 + test/ks413-iade-taksit-253), 8.167 test (8.163 + 4), kırmızı / iptal / atlanan 0. KB-1g kâhine test dosyası eklerse sayı ondan önce burada düzeltilir.
#  komsu : Europe/Istanbul, 621 dosya (620 + ks413), hepsi yeşil (önce 6.137 → 6.141).
#  kahin : cari UTC + İST denetimi yazmadan: 0 fark, 616 bilinen; denetim sayısı KB-1g ile DEĞİŞİR (önce 35.475) → KB-1g'nin beyanıyla karşılaştırılır; YAPIM-ASAMASI.json birleşim commit'inde yeniden yazıldı ve BOŞ;
#          defter UTC + İST 187 / 0; muhasebe modeli UTC + İST 427 / 0; muhasebe sürücüsü önceki son adayla (d3/son/son-surucu-UTC.out) satır satır AYNI (s103 önbellek yarışı ayrıca okunur).
#  e2e   : d3/son listesi AYNEN, hepsi çıkış 0, sayılar önceki koşuyla aynı (toplam 1.607) + S229 yürüyüşü 'BEKLENEN DEĞİL: 0', sayfa hatası yok; d5t2-devirsiz ESKI = t253-g1-brl ve v2.5.2 ile fark yok.
#  d3    : dört koşu 22 / 18 / 4 (kırmızılar 1, 2, 9, 19 beklenen nedenle); 13 'sınıf dışı fark 0' ve 14 yeşil.
#  ekran : (a) p345 yürüyüşü önceki son adayın çıktısıyla satır satır AYNI; (b) Ç5-B günlük akış v2.5.2 ile satır satır AYNI; (c) ks413 yürüyüşü (yedek-ana/d3/ks413-fark/yuruyus-ks413.mjs) v2.5.2 ile AYNI.
#  hiz   : YALNIZ k8 (kilit döngüsü, kart, K8, kapı yazımı) ve p4b (raporlar + devir adımları) — taban t253-taban ↔ yeni, tek geçiş; yas / wa değişen kodu çağırmaz (BAŞ MİMAR KARARI; d3/son'daki ölçümleri geçerli).
#          BULGU: ≥ 1 sn VE ≥ %20 yavaşlama; ayrıca önceki son adaya göre belirgin kötüleşme okunur.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d3/son3
ESKI_KAPI=$Y/yedek-ana/d3/son
B=/root/destek-ortam/ana-yk
W=${W:-$B/son3}
P=${P:-3}
IS=${1:?iş adı: tam | komsu | kahin | e2e | d3 | ekran | hiz}
BEKLENEN=${2:?son aday commit kısaltması (9 hane)}
KD=$D/kanit/$BEKLENEN
OZ=$D/ozet-$IS.txt
GK=/root/destek-ortam/ana-yk/tmp-son3
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
mkdir -p "$KD" "$GK" || exit 1
yaz() { echo "$(date -u +%H:%M:%S) $*" >> "$OZ"; }
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d3/son3 && git commit -q -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep $((2**i)); done' _ "yedek-ana: 2.5.3 son aday 3 kapısı ($BEKLENEN) — $1" ) >> "$D/yedek.log" 2>&1
}
temiz() { [ -z "$(git -C "$1" status --porcelain | grep -v node_modules)" ]; }
eski_kur() {  # git worktree --detach (ders 23 / 54); node_modules bağlantısı ana depodan
  local e=$B/eski-$1
  [ -d "$e" ] || git -C "$ANA" worktree add --detach "$e" "$1" >/dev/null 2>&1 || { yaz "eski kopya kurulamadı: $1"; return 1; }
  [ "$(git -C "$e" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$1^{commit}")" ] || { yaz "eski kopya yanlış commit: $1"; return 1; }
  [ -e "$e/node_modules" ] || ln -s "$ANA/node_modules" "$e/node_modules" || return 1
  temiz "$e" || { yaz "eski kopya temiz değil: $1"; return 1; }
  echo "$e"
}
tamam_mi() {  # aynı commit'te tamamlanmış kanıt varsa hükmünü yazar, çıkış 0
  python3 -I - "$KD" "$1" "$TAM" <<'PY'
import json, os, sys
kd, ad, tam = sys.argv[1:4]
for kok, _, fs in os.walk(kd):
    if ad + '.json' in fs:
        try: d = json.load(open(os.path.join(kok, ad + '.json'), encoding='utf-8'))
        except Exception: continue
        if d.get('commit') == tam and not d.get('zaman_asimi') and not d.get('sinyal') and d.get('hukum') in ('GEÇTİ', 'BAŞARISIZ'):
            print(d.get('hukum')); sys.exit(0)
sys.exit(1)
PY
}
kos() {  # $1 ad, $2 TZ, $3 sınır (sn), kalan: komut — kanıt aracıyla, yük sarıcısıyla, KENDİ geçici klasöründe
  local ad=$1 tz=$2 sn=$3 h t; shift 3
  if h=$(tamam_mi "$ad"); then yaz "ATLANDI $ad — aynı commit'te tamamlanmış kanıtı var ($h)"; return 0; fi
  t=$GK/$ad; mkdir -p "$t" || return 1
  yaz "BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)"
  ( cd "$W" && TMPDIR=$t TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  yaz "BİTTİ $ad çıkış $r; $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-200)"
  rm -rf "$t"
}
yer_bekle() { while [ "$(jobs -rp | wc -l)" -ge "$P" ]; do wait -n; done; }
kanit_ozet() {  # $1 ad öneki: kanıt dosyalarının hükmü + sayıları (ders 2: sayı kanıt dosyasından)
  python3 -I - "$KD" "$1" "$TAM" <<'PY'
import json, os, sys
kd, onek, tam = sys.argv[1:4]
top = {'toplam': 0, 'gecen': 0, 'basarisiz': 0, 'iptal': 0, 'atlanan': 0}
for kok, _, fs in sorted(os.walk(kd)):
    for f in sorted(fs):
        if f.startswith(onek) and f.endswith('.json'):
            d = json.load(open(os.path.join(kok, f), encoding='utf-8')); o = d.get('ozet') or {}
            print(f"    {f[:-5]:52s} {d.get('hukum')} · çıkış {d.get('cikis_kodu')} · {o.get('gecen')}/{o.get('toplam')} · kırmızı {o.get('basarisiz')} · iptal {o.get('iptal')} · atlanan {o.get('atlanan')} · {d.get('sure_sn')} sn{'' if d.get('commit') == tam else ' · BAŞKA COMMIT ' + str(d.get('commit'))[:9]}")
            for t in (d.get('basarisiz_testler') or [])[:12]: print(f"        KIRMIZI: {str(t)[:220]}")
            for k in top:
                if isinstance(o.get(k), int): top[k] += o[k]
print(f"    TOPLAM ({onek}*): {top['gecen']}/{top['toplam']} · kırmızı {top['basarisiz']} · iptal {top['iptal']} · atlanan {top['atlanan']}")
PY
}
if [ ! -d "$W" ]; then git -C "$ANA" worktree add --detach "$W" "$BEKLENEN" >/dev/null 2>&1 || { yaz "aday ağacı kurulamadı ($W ← $BEKLENEN) — DUR"; exit 1; }; fi
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$BEKLENEN" ] || { yaz "aday ağacı $BEKLENEN değil — DUR"; exit 1; }
[ -L "$W/node_modules" ] || [ -d "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
temiz "$W" || { yaz "aday ağacı temiz değil — DUR"; exit 1; }
TAM=$(git -C "$W" rev-parse HEAD)
yaz "BAŞLADI $IS aday $BEKLENEN; P $P; yük $(cat /proc/loadavg); bellek boş $(free -g | awk 'NR==2{print $7}') GB; disk $(df -h / | awk 'NR==2{print $4}')"
case $IS in
  tam)
    exec 9>/root/destek-ortam/tam-npm-test.lock
    flock -n 9 || { yaz "tam npm test kilidi DOLU — durdu"; exit 1; }
    ( cd "$W" && find test -name '*.test.mjs' -not -path '*/node_modules/*' | LC_ALL=C sort ) > "$D/tum-$BEKLENEN.txt"
    N=$(( P * 2 )); split -n r/$N -d "$D/tum-$BEKLENEN.txt" "$D/tum-$BEKLENEN-p"
    yaz "LİSTE: tüm birim $(wc -l < "$D/tum-$BEKLENEN.txt") dosya (BEKLENEN 905), $N parça, aynı anda $P"
    for f in "$D/tum-$BEKLENEN"-p??; do p=${f##*-p}; yer_bekle; kos son3-tam-UTC-p$p UTC 5400 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$f") & done; wait
    { echo "    TAM npm test ÖZETİ (BEKLENEN 8.167 / 8.167, kırmızı 0, iptal 0, atlanan 0):"; kanit_ozet son3-tam-UTC-; } >> "$OZ" ;;
  komsu)
    { cat "$ESKI_KAPI/komsu-fd221fd96.txt"; echo test/ks413-iade-taksit-253.test.mjs; } | LC_ALL=C sort -u > "$D/komsu-$BEKLENEN.txt"
    ( cd "$W" && while read -r f; do [ -f "$f" ] || echo "    KOMŞU LİSTESİNDE OLMAYAN DOSYA: $f"; done < "$D/komsu-$BEKLENEN.txt" ) >> "$OZ"
    N=$(( P * 2 )); split -n r/$N -d "$D/komsu-$BEKLENEN.txt" "$D/komsu-$BEKLENEN-p"
    yaz "KOMŞU LİSTESİ: $(wc -l < "$D/komsu-$BEKLENEN.txt") dosya (BEKLENEN 621), $N parça, aynı anda $P"
    for f in "$D/komsu-$BEKLENEN"-p??; do p=${f##*-p}; yer_bekle; kos son3-komsu-IST-p$p Europe/Istanbul 5400 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$f") & done; wait
    { echo "    KOMŞU ÖZETİ (BEKLENEN hepsi yeşil):"; kanit_ozet son3-komsu-IST-; } >> "$OZ" ;;
  kahin)
    KC="node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs"
    kos son3-kahin-cari-UTC UTC 5400 $KC & yer_bekle; kos son3-kahin-cari-IST Europe/Istanbul 5400 $KC & yer_bekle
    kos son3-surucu-UTC UTC 5400 npm run test:surucu-muhasebe &
    for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}
      yer_bekle; kos son3-kahin-defter-$n "$tz" 1800 npm run test:kahin-defter & yer_bekle; kos son3-muh-model-$n "$tz" 1200 python3 -I -B test/bagimsiz/muhasebe/test_model.py &
    done; wait
    { echo "    KÂHİN ÖZETİ (BEKLENEN: cari 0 fark + 616 bilinen, defter 187, model 427; sürücü kırmızısı önceki son adayla aynı):"; kanit_ozet son3-
      for f in son3-kahin-cari-UTC son3-kahin-cari-IST son3-kahin-defter-UTC son3-kahin-defter-IST son3-muh-model-UTC son3-muh-model-IST; do
        echo "      == $f"; grep -hE 'denetim|bilinen|BİLİNEN|BULGU|fark|yakalan|Ran |FAILED|OK$|^OK|geçti' "$D/$f.out" | grep -v '^\[kanit\]' | tail -4 | cut -c1-220 | sed 's/^/         /'; done
      echo "    yapım listesi: $(python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1],encoding="utf-8")); print(len(d if isinstance(d,list) else (d.get("kayitlar") or [])))' "$W/test/bagimsiz/cari/YAPIM-ASAMASI.json") kayıt (BEKLENEN 0)"; } >> "$OZ"
    python3 -I - "$ESKI_KAPI/son-surucu-UTC.out" "$D/son3-surucu-UTC.out" >> "$OZ" <<'PY'
import re, sys
r = re.compile(r'^\s+(\S+) \[(UTC|Europe/Istanbul)\] öz denetim (.*?)\s+\(\d+ sn \+ \d+ sn\)\s*$')
def oku(p):
    s, top = {}, {}
    for l in open(p, encoding='utf-8', errors='replace').read().split('\n'):
        m = r.match(l)
        if m: s[(m.group(1), m.group(2))] = m.group(3)
        m2 = re.match(r'^# (tests|pass|fail|cancelled|skipped) (\d+)', l)
        if m2: top[m2.group(1)] = int(m2.group(2))
    return s, top
t, tt = oku(sys.argv[1]); y, yt = oku(sys.argv[2])
fark = [k for k in sorted(set(t) | set(y)) if t.get(k) != y.get(k)]
print(f'    SÜRÜCÜ: önceki son aday {tt} · bu aday {yt}; öz denetim satırı {len(t)} ↔ {len(y)}; FARKLI {len(fark)} (BEKLENEN 0; her biri okunur — ders 6)')
for k in fark[:60]: print(f'      {k[0]} [{k[1]}]\n        önce: {t.get(k, "YOK")}\n        şimdi: {y.get(k, "YOK")}')
PY
    ;;
  e2e)  # P aynı anda; aynı senaryonun iki saat dilimi ayrı evrede (senaryonun kendi çıktı klasörü ortak)
    V251=$(eski_kur v2.5.1) || exit 1; V252=$(eski_kur v2.5.2) || exit 1; G1B=$(eski_kur t253-g1-brl) || exit 1
    E=$GK/e2e-cikti; mkdir -p "$E" "$D/s229-$BEKLENEN" || exit 1
    for e in ui-ux-217 senaryo-is-akisi-248 senaryo-whatsapp senaryo-210 senaryo-211 senaryo-212 senaryo-213 senaryo-214 senaryo-215 senaryo-216 senaryo-217 senaryo-218 senaryo-raporlar \
             senaryo-tablodan-aktar senaryo-tarih-248 senaryo-taslak senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252; do
      yer_bekle; kos son3-e2e-$e-UTC UTC 1800 env EKRAN_DIR="$E/ekran-$e-UTC" D5_DOM_OUT="$E/dom-$e-UTC" node test/e2e/$e.mjs &
    done
    yer_bekle; kos son3-e2e-senaryo-d5-v251-devir-252-UTC UTC 1800 env D5_V251="$V251" EKRAN_DIR="$E/ekran-d5-v251-UTC" node test/e2e/senaryo-d5-v251-devir-252.mjs &
    yer_bekle; kos son3-e2e-senaryo-d5t2-devirsiz-g1brl-UTC UTC 1800 env ESKI="$G1B" CIKTI="$D/d5t2-devirsiz-g1brl-$BEKLENEN.json" node test/e2e/senaryo-d5t2-devirsiz.mjs &
    yer_bekle; kos son3-e2e-senaryo-d5t2-v251-UTC UTC 1800 env D5_V251="$V251" EKRAN_DIR="$E/ekran-d5t2-v251-UTC" node test/e2e/senaryo-d5t2-v251.mjs &
    yer_bekle; kos son3-e2e-senaryo-d5t3-v251-UTC UTC 1800 env D5_V251="$V251" EKRAN_DIR="$E/ekran-d5t3-v251-UTC" node test/e2e/senaryo-d5t3-v251.mjs &
    wait
    kos son3-e2e-senaryo-d5-devir-252-IST Europe/Istanbul 1800 env EKRAN_DIR="$E/ekran-d5-devir-IST" node test/e2e/senaryo-d5-devir-252.mjs &
    yer_bekle; kos son3-e2e-senaryo-d5t3-v251-IST Europe/Istanbul 1800 env D5_V251="$V251" EKRAN_DIR="$E/ekran-d5t3-v251-IST" node test/e2e/senaryo-d5t3-v251.mjs &
    yer_bekle; kos son3-e2e-senaryo-d5t2-devirsiz-v252-UTC UTC 1800 env ESKI="$V252" CIKTI="$D/d5t2-devirsiz-v252-$BEKLENEN.json" node test/e2e/senaryo-d5t2-devirsiz.mjs &
    yer_bekle; kos son3-e2e-yuruyus-s229-250-IST Europe/Istanbul 1800 env ROOT="$W" OUT="$D/s229-$BEKLENEN" node test/e2e/yuruyus-s229-250.mjs &
    wait
    { echo "    UÇTAN UCA ÖZETİ (BEKLENEN toplam 1.607 / 1.607; S229 kanıt aracında BELİRSİZ yazar, hükmü aşağıda):"; kanit_ozet son3-e2e-
      echo "    yuruyus-s229: $(grep -cE 'BEKLENEN DEĞİL: 0' "$D/son3-e2e-yuruyus-s229-250-IST.out") × 'BEKLENEN DEĞİL: 0' · $(grep -E 'BEKLENEN DEĞİL:|sayfa hatası' "$D/son3-e2e-yuruyus-s229-250-IST.out" | tail -2 | tr '\n' ' ' | cut -c1-200)"
      for k in g1brl v252; do echo "    d5t2-devirsiz ESKI=$k farkları (okunur):"; grep -E 'ilk fark|FARK|fark|istek' "$D/son3-e2e-senaryo-d5t2-devirsiz-$k-UTC.out" | grep -v '^\[kanit\]' | head -20 | cut -c1-300 | sed 's/^/      /'; done; } >> "$OZ"
    rm -rf "$E"
    for k in "$W" "$V251" "$V252" "$G1B"; do temiz "$k" || yaz "KOŞUDAN SONRA TEMİZ DEĞİL: $k — $(git -C "$k" status --porcelain | grep -v node_modules | head -5 | tr '\n' ' ')"; done ;;
  d3)  # en çok 2 aynı anda (bellek)
    d3kos() { local s=$1 tz=$2 ad e t tap r
      ad=$(echo "$tz" | tr '/' '-'); tap=$D/d3-$s-$ad-t7-$BEKLENEN.tap; t=$GK/d3-$s-$ad
      if [ -f "$tap" ] && grep -q -E '^# duration_ms ' "$tap"; then yaz "ATLANDI d3 $s $tz — tamamlanmış çıktı var"; return 0; fi
      e=$(eski_kur "$s") || return 1; mkdir -p "$t"
      yaz "BAŞLA d3 eski $s ($(git -C "$e" rev-parse --short=9 HEAD)) TZ $tz tohum 7"
      ( cd "$W" && TMPDIR=$t TZ=$tz YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 3600 node test/devir-d3-gercek-veri.mjs --eski "$e" --tohum 7 ) > "$tap" 2>&1; r=$?
      { echo "$(date -u +%H:%M:%S) BİTTİ d3 $s $tz çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$tap" | tr '\n' ' ')"
        python3 -I - "$tap" <<'PY'
import re, sys
L = open(sys.argv[1], encoding='utf-8', errors='replace').read().split('\n')
kir = {int(m.group(1)): l for l in L for m in [re.match(r'^\s*not ok (\d+) - ', l)] if m}
ok = {int(m.group(1)): l for l in L for m in [re.match(r'^\s*ok (\d+) - ', l)] if m}
bek = {1, 2, 9, 19}; neden = {1: 'kdv-mahsup-yapilmamis', 9: 'kdv-mahsup-yapilmamis', 19: 'kdv-mahsup-yapilmamis'}; uyar = []
if len(kir) + len(ok) != 22: uyar.append(f'denetim sayısı {len(kir) + len(ok)} (BEKLENEN 22)')
if set(kir) != bek: uyar.append(f'kırmızılar {sorted(kir)} (BEKLENEN {sorted(bek)})')
for n, s in neden.items():
    if n in kir and s not in kir[n]: uyar.append(f'{n} kırmızısının nedeninde {s} yok')
for n in (13, 14):
    if n not in ok: uyar.append(f'{n} YEŞİL değil')
if 13 in ok and 'sınıf dışı fark 0' not in ok[13]: uyar.append('13: sınıf dışı fark 0 değil')
print('    d3 HÜKÜM: ' + ('BEKLENENLE BİREBİR (22 / 18 / 4; kırmızılar 1, 2, 9, 19 beklenen nedenle)' if not uyar else 'BEKLENEN DIŞI — ' + '; '.join(uyar) + ' (ders 6)'))
for n in sorted(kir): print('      ' + kir[n].strip()[:240])
for n in (13, 14):
    if n in ok: print('      ' + ok[n].strip()[:240])
PY
        temiz "$e" || echo "    eski kopya koşudan sonra temiz değil: $e"; } >> "$OZ"
      rm -rf "$t"; }
    [ "$P" -gt 2 ] && P=2
    for c in "v2.5.1 UTC" "v2.5.2 Europe/Istanbul" "v2.5.1 Europe/Istanbul" "v2.5.2 UTC"; do set -- $c; eski_kur "$1" > /dev/null || exit 1; yer_bekle; d3kos "$1" "$2" & done; wait ;;
  ekran)
    V252=$(eski_kur v2.5.2) || exit 1
    P345=$Y/yedek-ana/d3/p345f/yuruyus-p345.mjs; C5B=$ANA/docs/devir/sonraki-surum/not-defteri/ana-kabul-betik/yuruyus.mjs; K413=$Y/yedek-ana/d3/ks413-fark/yuruyus-ks413.mjs
    yuru() { local ad=$1 kok=$2 betik=$3 out=$D/ekran-$1-$BEKLENEN t=/dev/shm/son3-ekran-$1-$$ r
      if [ -f "$out/bitti" ]; then yaz "ATLANDI ekran $ad — tamamlanmış çıktı var"; return 0; fi
      mkdir -p "$out" "$t" || return 1
      yaz "BAŞLA ekran $ad · kod $(git -C "$kok" rev-parse --short=9 HEAD)"
      YUK_KILIT_BEKLE=3600 timeout -k 5 1800 bash /root/destek-ortam/yuk-kilit.sh env TZ=Europe/Istanbul TMPDIR="$t" ROOT="$kok" OUT="$out" node "$betik" > "$out/kosu.out" 2>&1; r=$?
      rm -rf "$t"
      yaz "BİTTİ ekran $ad çıkış $r · $(grep -E 'YÜRÜYÜŞ ÖZET|sayfa hatası|HATA' "$out/kosu.out" | tail -2 | tr '\n' ' ' | cut -c1-220) · görüntü $(ls "$out" | grep -c '\.png$')"
      [ $r -eq 0 ] && ! grep -q '^HATA' "$out/kosu.out" && echo "çıkış $r" > "$out/bitti"; }
    for c in "p345 $W $P345" "c5b $W $C5B" "c5b-v252 $V252 $C5B" "ks413 $W $K413" "ks413-v252 $V252 $K413"; do set -- $c; yer_bekle; yuru "$1" "$2" "$3" & done; wait
    { echo "    (a) p345: önceki son aday → bu aday satır farkı (BEKLENEN boş):"; diff "$ESKI_KAPI/ekran-p345-fd221fd96/kosu.out" "$D/ekran-p345-$BEKLENEN/kosu.out" | head -80 | cut -c1-260 | sed 's/^/      /'
      echo "    (b) Ç5-B: v2.5.2 → bu aday satır farkı (BEKLENEN boş):"; diff "$D/ekran-c5b-v252-$BEKLENEN/kosu.out" "$D/ekran-c5b-$BEKLENEN/kosu.out" | head -80 | cut -c1-260 | sed 's/^/      /'
      echo "    (c) ks413: v2.5.2 → bu aday satır farkı (BEKLENEN boş ya da yalnız başka 2.5.3 kararının metni — her satır okunur):"; diff "$D/ekran-ks413-v252-$BEKLENEN/kosu.out" "$D/ekran-ks413-$BEKLENEN/kosu.out" | head -80 | cut -c1-260 | sed 's/^/      /'; } >> "$OZ"
    temiz "$V252" || yaz "v2.5.2 kopyası koşudan sonra temiz değil" ;;
  hiz)
    H=$Y/yedek-ana/d3/hiz-p1; HB=$B/hiz-son3; N=${HIZ_N:-200}; S=$D/hiz; mkdir -p "$S" "$HB/tmp" || exit 1
    export TZ=UTC TMPDIR=$HB/tmp
    TABAN=$(eski_kur t253-taban) || exit 1
    veri() { rm -rf "$HB/veri" && mkdir -p "$HB/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$HB/veri/data" && rm -f "$HB"/veri/data/*.sqlite-shm && sync; }
    exec 8>/root/destek-ortam/olcum.lock
    flock -x -w 3600 8 || { yaz "ÖLÇÜLMEDİ — kilit (3600 sn)"; exit 3; }
    for is in k8:taban k8:yeni p4b:taban p4b:yeni; do tur=${is%%:*}; ad=${is#*:}; [ "$ad" = taban ] && R=$TABAN || R=$W
      if [ -s "$S/$tur-$ad.json" ]; then yaz "ATLANDI $tur $ad — ölçüm dosyası var"; continue; fi
      veri || exit 1
      for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
      onc=$(cut -d' ' -f1 /proc/loadavg)
      yaz "=== $tur $ad · başta yük $onc · $(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')"
      case "$tur" in
        k8) ( cd "$R" && timeout -k 5 2400 node --disable-warning=ExperimentalWarning "$H/olc-k8p1.mjs" "$R" "$HB/veri" "$S/k8-$ad.json" "$N" ) > "$S/k8-$ad.out" 2>&1 ;;
        p4b) ( cd "$R" && timeout -k 5 1800 node --disable-warning=ExperimentalWarning "$H/olc-p345.mjs" "$R" "$HB/veri" "$S/p4b-$ad.json" ) > "$S/p4b-$ad.out" 2>&1 ;;
      esac
      yaz "çıkış $? · $(tail -1 "$S/$tur-$ad.out" | cut -c1-200) · sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
    done
    flock -u 8; rm -rf "$HB/veri"
    python3 -I - "$S" "$ESKI_KAPI/hiz" >> "$OZ" <<'PY'
import json, os, sys
S, E = sys.argv[1:3]
def med(v):
    if isinstance(v, dict):
        if isinstance(v.get('medyan'), (int, float)): return v['medyan']
        m = v.get('ms')
        if isinstance(m, (int, float)): return m
        if isinstance(m, list) and m: return sorted(m)[len(m) // 2]
    return None
def oku(p):
    try: return json.load(open(p, encoding='utf-8')).get('olcum') or {}
    except Exception as e: print('    OKUNAMADI', p, e); return {}
bulgu = 0
for tur in ('k8', 'p4b'):
    t, y, o = oku(f'{S}/{tur}-taban.json'), oku(f'{S}/{tur}-yeni.json'), oku(f'{E}/{tur}-yeni.json')
    print(f'=== {tur} (taban → bu aday; sonda önceki son aday)')
    for k in list(t) + [k for k in y if k not in t]:
        a, b, c = med(t.get(k)), med(y.get(k)), med(o.get(k))
        if a is None or b is None: print(f'  {k:34s} taban {a} · yeni {b} · önceki {c}'); continue
        f = b - a; yz = f / a * 100 if a else 0; im = ''
        if f >= 1000 and yz >= 20: im = ' ← BULGU (≥ 1 sn ve ≥ %20)'; bulgu += 1
        print(f'  {k:34s} {a:>10.1f} → {b:>10.1f} ms ({f:+.1f} ms, {yz:+.1f}%) · önceki {c}{im}')
print(f'HIZ BULGU sayısı: {bulgu}')
PY
    temiz "$TABAN" || yaz "taban kopyası koşudan sonra temiz değil" ;;
  *) yaz "bilinmeyen iş $IS"; exit 1 ;;
esac
temiz "$W" || yaz "ADAY AĞACI KOŞUDAN SONRA TEMİZ DEĞİL: $(git -C "$W" status --porcelain | grep -v node_modules | head -5 | tr '\n' ' ')"
yaz "$IS BİTTİ; yük $(cat /proc/loadavg)"
yedekle "$IS bitti"
