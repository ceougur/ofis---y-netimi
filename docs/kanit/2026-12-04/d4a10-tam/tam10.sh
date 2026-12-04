#!/bin/bash
# D4a TUR 10 — İş 12 tam npm test, DÖRT PARÇA (TUR 8 tam8.sh yöntemi: package.json "test" kümesi = test/**/*.test.mjs (find, LC_ALL=C sıralı) dörde bölünür,
# --test-concurrency=1, UTC). Kod: TAM worktree kopyası /dev/shm/d4a10-mut (mutasyondan sonra bu turun ucuna alınır; node_modules bağı ana ağaca). Parça sınırı 2400 sn
# (TUR 8 parçaları 806–1119 sn; ders 55). Kullanım: bash tam10.sh 1 2 3 4
R=/dev/shm/d4a10-mut
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$S/d4a10
cd $R || exit 1
# Kök disk 04.12'de 5 GB'ın altında (başka işlerin yükü) — testlerin geçici dosyaları belleğe: TMPDIR.
export TMPDIR=/dev/shm/d4a10-tmp/tam; mkdir -p $TMPDIR || exit 1
echo "kod $(git -C $R rev-parse --short HEAD) · değişmiş izlenen dosya $(git -C $R status -s --untracked-files=no | wc -l)"
mkdir -p $D/kanit-tam $D/tam
mapfile -t ALL < $D/tam-liste.txt
n=${#ALL[@]}; q=$(( (n + 3) / 4 ))
for k in "$@"; do
  F=("${ALL[@]:$(( (k - 1) * q )):$q}")
  printf '%s\n' "${F[@]}" > $D/tam/tam-parca-$k.txt
  echo "=== parça $k (${#F[@]} dosya) başla $(date -u +%H:%M:%S) yük $(cat /proc/loadavg)"
  TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$D/kanit-tam timeout -k 5 7200 bash $D/betik/yuk-bekle.sh timeout -k 5 2400 node $R/tools/kanit.mjs kos d4a10-tam-p$k -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "${F[@]}" > $D/tam/tam-$k.txt 2>&1
  echo "=== parça $k çıkış $? bitiş $(date -u +%H:%M:%S)"
done
