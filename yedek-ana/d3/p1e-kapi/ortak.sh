# 2.5.3 P1 ailesi + P1e birleşim adayı (sınama ağacı p1e-b = P1e + KB-1f + çalışma dalı + yapım listesi) — kapı koşularının ortak tanımları
S=/root/destek-ortam/ana-yk/p1e-b
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1e-kapi; Z=$O/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/p1e-kapi-tmp
mkdir -p $TMPDIR
oz(){ echo "$(date -u +%H:%M:%S) $1 çıkış $2 · $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $3 | tr '\n' ' ')" >> $Z; }
tst(){ local ad=$1 tz=$2; shift 2; local out=$O/$ad-$(echo $tz|tr / -).txt
  (cd $S && TZ=$tz bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "$@" > $out 2>&1); local r=$?; oz "$ad $tz" $r $out; }
komsu(){ cd $S || exit 1
  # ders 10 / 58 / 60: P1 ailesinin değiştirdiği her modülün okuyucuları + adı ilgili testler + ailenin test dosyaları + bütün mutabakat / güvenilirlik + göç / geri yükleme / şema (göç 68) + kaynak tarayanlar
  A=$(ls test/*.test.mjs | grep -E "^test/(devir|.*kilit|.*iade|.*taksit|p1|.*kart|birlesik|izt|tyk|kf-|mutabakat|guvenilirlik|banka-210-mutabakat|.*geri-yukle|.*yedek|.*goc|sema|.*whatsapp)")
  B=$(grep -rlE "obligation-queue|obligation-input|held-replay|keptPlanIds|sale_return|/api/workspace/plans|plan_entries|ownRemaining|lockAware|migrations|whatsapp|mutabakat/|guvenilirlik/" test --include=*.test.mjs | grep -E "^test/[^/]+\.test\.mjs$")
  C=$(git diff --name-only c030d1351..HEAD -- 'test/*.test.mjs')
  T=$(printf '%s\n' test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs)
  KOMSU=$(printf '%s\n%s\n%s\n%s\n' "$A" "$B" "$C" "$T" | grep . | sort -u | while read f; do [ -f "$f" ] && echo "$f"; done); }
