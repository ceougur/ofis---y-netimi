#!/bin/bash
# fark-cari.mjs'i taban ve sende sırayla koşar (yük koşusu: yuk-kilit.sh; aynı anda tek 100 bin kopyası, koşudan sonra TAM yolla silinir).
B=/root/destek-ortam/birlesik-k/hiz
export HUKUK_LICENSE_URL=http://127.0.0.1:9
OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1
export OLCUM_PAROLA
for et in eski yeni; do
  case $et in
    eski) KOD=/root/destek-ortam/birlesik-k/eski ;;
    yeni) KOD=/home/user/ofis---y-netimi/.claude/worktrees/agent-a410c1a592262eeaa ;;
  esac
  V=/root/destek-ortam/birlesik-k/veri-fark-$et
  [ -e $V ] && { echo "$V zaten var"; exit 1; }
  mkdir -p $V/backups && cp -a /root/destek-ortam/temiz-100k/data $V/data || exit 1
  TZ=UTC TMPDIR=/root/destek-ortam/birlesik-k/tmp timeout -k 5 900 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning $B/fark-cari.mjs $KOD "$V" $B/fark-$et.json
  echo "$et çıkış $?"
  rm -rf "$V"
done
