#!/bin/bash
# BKT-3 ekran görüntüleri: taban (önce) ve yeni (sonra), aynı betik.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 LANG=tr_TR.UTF-8
cd "$S" || exit 1
ROOT=/dev/shm/bkt3-k/eski OUT=$S/ekran/once timeout -k 5 600 node "$S/ekran-bkt3.mjs"; echo "önce çıkış $?"
ROOT=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098 OUT=$S/ekran/sonra timeout -k 5 600 node "$S/ekran-bkt3.mjs"; echo "sonra çıkış $?"
