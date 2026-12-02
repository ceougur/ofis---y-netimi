#!/bin/bash
# K-D 3 kanıt koşuları: bash kd3-kos.sh <parça> [...]
#   test <etiket>            — öz test iki saat diliminde (TZ=UTC, TZ=Europe/Istanbul)
#   tek <tz> <etiket>        — öz test tek saat diliminde
#   denetle                  — uret_beklenen.py --denetle iki saat diliminde
#   g3                       — G3 dökümü iki saat diliminde (eski = t251-kd2 kopyası, not defterinde)
#   mut <tz> <a:b> <etiket>  — mutasyon dilimi (kendi süre sınırıyla; SN ortamdan, varsayılan 2400)
#   tam <tz> <a:b> <etiket> [<a:b> <etiket> …] — tam mutasyonun bir arka plan işi (parçalar sırayla)
#   eski                     — yeni senaryolar + testler, ESKİ (K-D 2 sonu) model
# Her koşu tools/kanit.mjs kos ile, ölçüm kilidinin PAYLAŞIMLI tarafında, süre sınırı flock'un İÇİNDE.
AGAC=/home/user/ofis---y-netimi/.claude/worktrees/agent-ac5b3a1c2b902fb4a
ND=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kd3-n
KILIT=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/olcum.lock
cd "$AGAC" || exit 1
export KANIT_DIR="$ND"
k() {  # k <tz> <ad> <sn> <komut…>
  local tz=$1 ad=$2 sn=$3; shift 3
  echo "== $(date -u +%H:%M:%S) $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)"
  TZ=$tz flock -s -w 3600 "$KILIT" timeout -k 5 "$sn" node tools/kanit.mjs kos "$ad" -- "$@" > "$ND/$ad.out" 2>&1
  echo "   çıkış $? · $(grep '^\[kanit\]' "$ND/$ad.out" | tail -1) · $(date -u +%H:%M:%S)"
}
e_of() { [ "$1" = UTC ] && echo utc || echo ist; }
case "$1" in
  test)
    for tz in UTC Europe/Istanbul; do k $tz "kd3-$2-$(e_of $tz)" 1800 python3 -I test/bagimsiz/muhasebe/test_model.py; done ;;
  tek)
    k "$2" "kd3-$3-$(e_of "$2")" 1800 python3 -I test/bagimsiz/muhasebe/test_model.py ;;
  denetle)
    for tz in UTC Europe/Istanbul; do k $tz "kd3-denetle-$(e_of $tz)" 900 python3 -I test/bagimsiz/muhasebe/uret_beklenen.py --denetle; done ;;
  g3)
    for tz in UTC Europe/Istanbul; do
      e=$(e_of $tz)
      k $tz "kd3-g3-$e" 900 python3 -I docs/kanit/2026-11-27/kd3-g3-betik.py "$ND/g3-eski/senaryolar" test/bagimsiz/muhasebe/senaryolar "$ND/kd3-g3-dokum-$e.json"
    done ;;
  tam)
    tz=$2; shift 2
    while [ $# -ge 2 ]; do bash "$0" mut "$tz" "$1" "$2"; shift 2; done ;;
  eski)
    k UTC kd3-eski-model-kirmizi-utc 1800 python3 -I "$ND/eski-kirmizi/test_model.py" ;;
  mut)   # MUTASYON_HIZLI ortamdan geçer
    MUTASYON_ARALIK=$3 k "$2" "kd3-mutasyon$4-$(e_of "$2")" "${SN:-2400}" python3 -I test/bagimsiz/muhasebe/mutasyon.py ;;
esac
