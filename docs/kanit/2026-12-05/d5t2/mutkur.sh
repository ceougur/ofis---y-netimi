#!/bin/bash
# Mutasyon kopyası: /dev/shm/d5t2-m-<ad> = bu ağacın client + server + package.json (gerçek kopya; istemci oradan sunulur) + test/ (yalnız gerekenler: fixtures,
# yardımcılar bağlantı; saf test gerçek dosya — ../client mutasyon kopyasını okur) + node_modules bağlantısı. Kullanım: mutkur.sh <ad>
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a7d92c4a2743f87d9
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
ad=$1
K=/dev/shm/d5t2-m-$ad
[ -e "$K" ] && { echo "zaten var: $K"; exit 1; }
mkdir -p "$K/test" || exit 1
cp -r "$W/client" "$W/server" "$W/package.json" "$K/" || exit 1
ln -s /home/user/ofis---y-netimi/node_modules "$K/node_modules" || exit 1
ln -s "$W/test/fixtures" "$K/test/fixtures" || exit 1
ln -s "$W/test/banka-210-ortak.mjs" "$K/test/banka-210-ortak.mjs" || exit 1
ln -s "$W/test/helpers.mjs" "$K/test/helpers.mjs" || exit 1
cp "$W/test/devir-d5t2-saf.test.mjs" "$K/test/" || exit 1
python3 -I "$S/d5t2/mutasyon.py" "$K" "$ad" || exit 1
echo "kopya hazır: $K"
