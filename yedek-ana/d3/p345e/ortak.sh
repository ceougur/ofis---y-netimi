Y=/root/destek-ortam/ana-yk/p345e; E=/root/destek-ortam/ana-yk/p345e-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p345e; S=$O/ozet.txt
DK1=/root/destek-ortam/ana-yedek/yedek-ana/d3/dkp345b-yu; DK2=/root/destek-ortam/ana-yedek/yedek-ana/d3/dkp345c-yu
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$O/tmp
mkdir -p $O/tmp
DEG="test/devir-p4a-yaslandirma-253.test.mjs"
oz(){ echo "$(date -u +%H:%M:%S) $1 çıkış $2 · $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $3 | tr '\n' ' ')" >> $S; }
tst(){ local ad=$1 d=$2 tz=$3; shift 3; local out=$O/$ad-$(echo $tz|tr / -).out
  (cd $d && TZ=$tz node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "$@" > $out 2>&1); oz "$ad $tz" $? $out; }
komsu(){ cd $Y
  A=$(ls test/*.test.mjs | grep -E "^test/(devir|.*kilit|.*yaslandirma|birlesik-d-ktb-supheli-252|mutabakat|guvenilirlik|banka-210-mutabakat)")
  B=$(grep -rlE "obligation-queue|receivable-aging|doubtful|plan-reader|obligation-input|general-ledger|cash-?flow|nakit|calendar|takvim|installment|taksit|aging|yaslandirma|dueItem|vade" test --include=*.test.mjs | grep -E "^test/[^/]+\.test\.mjs$")
  KOMSU=$(printf '%s\n%s\n' "$A" "$B" | sort -u); }
