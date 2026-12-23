#!/bin/bash
# seri.sh <tohum> <adet> <kilit>
cd /root/destek-ortam/dk-ikikart; Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-aa3e24e4603aa0d5a
export TMPDIR=$PWD/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1
r() { KOD=$1 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 295 node b/dk.mjs kos $2 $3 $4 $5 $6; echo "çıkış $?"; }
r $Y devirsiz $1 $2 $3 tmp/siz-${PROFIL}$1.json; r $PWD/eski devirli $1 $2 $3 tmp/eski-${PROFIL}$1.json; r $Y devirli $1 $2 $3 tmp/yeni-${PROFIL}$1.json
node b/dk.mjs kars tmp/siz-${PROFIL}$1.json tmp/eski-${PROFIL}$1.json tmp/yeni-${PROFIL}$1.json
