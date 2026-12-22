#!/bin/bash
# d1-test-kos.sh <birlesik|para254|kök yolu> <etiket> [test dosyası…] — D1 kalıcı testini (ya da verilen testleri) bir ağaçta koşar; deneme kopyasında önce test dosyalarını oraya kopyalar.
P=/root/destek-ortam/ana-yk/para254; O=/root/destek-ortam/ana-yk/para254-tmp/d1; ad=$1; et=$2; shift 2
case $ad in birlesik) K=/root/destek-ortam/254-hazirlik/dalga1/para/birlesik ;; para254) K=$P ;; *) K=$ad ;; esac
T=("$@"); [ ${#T[@]} = 0 ] && T=(test/d1-supheli-fatura-devir-254.test.mjs)
if [ "$K" != "$P" ] && [ ! -e "$K/.git" ]; then for f in test/fixtures/para-254-ortak.mjs "${T[@]}"; do cp "$P/$f" "$K/$f" || exit 1; done; fi
mkdir -p "$O/tmp-$et"; cd "$K" || exit 1
export TMPDIR=$O/tmp-$et HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul}
bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "${SURE:-900}" node --test --test-concurrency=1 --test-reporter=tap "${T[@]}" > "$O/$et.out" 2>&1; k=$?
echo "== $et ($K) çıkış $k"; grep -E "^# (tests|pass|fail|cancelled|skipped) " "$O/$et.out" | tr '\n' ' '; echo; grep -E "^\s+(not )?ok " "$O/$et.out" | cut -c1-170
exit $k
