#!/bin/bash
# kos.sh <yeni|eski> <sn> <betik> [arg...]
cd /root/destek-ortam/dk-yenile || exit 1
case $1 in yeni) export AGAC=/home/user/ofis---y-netimi/.claude/worktrees/agent-aacf8792690da987e;; eski) export AGAC=/root/destek-ortam/dk-yenile/eski;; esac
export TMPDIR=/root/destek-ortam/dk-yenile/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
sn=$2; shift 2
exec bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$sn" node --disable-warning=ExperimentalWarning "$@"
