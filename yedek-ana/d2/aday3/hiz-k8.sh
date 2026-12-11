#!/bin/bash
# 2.5.2 aday kapısı (11.12.2026, ana oturum) — UD4586 d / e'nin YENİ yollarının HIZ KABULÜ (olc-k8.mjs; ders 15 / 47 / 52 / 53 (a)).
# TABAN = t252-ud4586-taban (son doğrulanmış aday 1289379b6'nın kodu; kilit değişince kart yeniden kurulmaz), YENİ = <commit> (ayrı kopyalar — ders 23).
# Kullanım: bash hiz-k8.sh <yeni commit 9 hane> <i:ad> ...   ör. '1:taban 2:yeni 3:yeni 4:taban' (ABBA), N işaretli iade = HIZ_N (varsayılan 200).
# Veri /root/destek-ortam/temiz-100k (OKUNUR); her koşu TAZE kopya, DİSKTE; koşudan sonra TAM yolla silinir. TZ=UTC. Özel ölçüm kilidi (flock -x -w 3600);
# her koşudan önce yük ≤ 1,0 beklenir (en çok 10 dk); başta yük > 2 olan koşu GEÇERSİZ (ders 52); dış süreçlerin işlemci dökümü yazılır.
# ÖNCEDEN YAZILAN BEKLENEN / BÜTÇE (BAŞ MİMAR — koşudan önce; ders 47 'yeni toplu yol hacim bütçesiyle'):
#   iade yazımı, kart görünümü, kart listesi, cari kartı, kilitliyken taksit tahsilatı: YENİ ≈ TABAN (BM-HIZ-D2 'bu civarda' ölçütü ~%10; iki sırada aynı yönde
#   belirgin kötüleşme → kullanıcıya sorulur);
#   kilit değişimi (ileri / kaldır / yeniden koy) N = 200 işaretli iadeyle: YENİDE yeni iş (kartların yeniden kurulması) — BÜTÇE her biri ≤ 2.000 ms medyan ve
#   olay döngüsü en çok ≤ 1.000 ms; açılış: YENİ − TABAN ≤ 1.000 ms (acilisIsaretli). Bütçe aşılırsa hız turu AÇILMAZ, kullanıcıya sorulur (S-BITIS-1 = A).
#   Kurulumda iadelerin hepsi kabul edilmeli ve işaretli sayı N olmalı (ikisi de değilse koşu GEÇERSİZ — ölçülen yol kurulmamıştır).
C=${1:?yeni commit (9 hane)}; shift
[ $# -gt 0 ] || { echo "kullanım: hiz-k8.sh <commit9> 1:taban 2:yeni ..."; exit 2; }
ANA=/home/user/ofis---y-netimi
Y2=/root/destek-ortam/ana-yedek
S=$Y2/yedek-ana/d2/aday3
D=$S/hiz-k8-$C
B=/root/destek-ortam/ana-yk/hiz-k8
P=$S/olc-k8.mjs
N=${HIZ_N:-200}
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=$B/tmp
mkdir -p "$D" "$B/tmp" || exit 1
OUT=$D/hiz.txt
kopya() {  # $1 ref → ayrı git worktree (ders 23 / 54); node_modules ana depodan
  local e=$B/kod-$1
  [ -d "$e" ] || git -C "$ANA" worktree add --detach "$e" "$1" >/dev/null 2>&1 || { echo "kopya kurulamadı: $1" >> "$OUT"; return 1; }
  [ "$(git -C "$e" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$1^{commit}")" ] || { echo "kopya yanlış commit: $1" >> "$OUT"; return 1; }
  [ -e "$e/node_modules" ] || ln -s "$ANA/node_modules" "$e/node_modules" || return 1
  [ -z "$(git -C "$e" status --porcelain | grep -v node_modules)" ] || { echo "kopya temiz değil: $1" >> "$OUT"; return 1; }
  echo "$e"
}
TABAN=$(kopya t252-ud4586-taban) || exit 1
YENI=$(kopya "$C") || exit 1
veri() { rm -rf "$B/veri" && mkdir -p "$B/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$B/veri/data" && sync; }
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)"; }
yedekle() {
  ( cd "$Y2" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "yedek-ana/d2/aday3/hiz-k8-$2" && git commit -q -m "yedek-ana: aday3 hız K8 $2 — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "$1" "$C" ) >> "$D/yedek.log" 2>&1
}
echo "HIZ K8 · yeni $C · taban $(git -C "$TABAN" rev-parse --short=9 HEAD) · N $N · $* · $(date -u +%H:%M:%S) · bellek boş $(free -g | awk 'NR==2{print $7}') GB" >> "$OUT"
exec 9>/root/destek-ortam/olcum.lock; t0=$(date +%s)
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit (3600 sn)" >> "$OUT"; yedekle "kilit alınamadı"; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · $(yuk)" >> "$OUT"
for is in "$@"; do i=${is%%:*}; ad=${is#*:}; [ "$ad" = taban ] && R=$TABAN || R=$YENI
  veri || exit 1
  for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
  onc=$(cut -d' ' -f1 /proc/loadavg); gec=$(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')
  echo "=== $i $ad · $(date -u +%H:%M:%S) · başta yük $onc · $gec" >> "$OUT"
  ( cd "$R" && timeout -k 5 1800 node --disable-warning=ExperimentalWarning "$P" "$R" "$B/veri" "$D/k8-$i-$ad.json" "$N" ) > "$D/k8-$i-$ad.log" 2>&1
  echo "çıkış $? · $(tail -1 "$D/k8-$i-$ad.log" | cut -c1-300) · sonda $(yuk)" >> "$OUT"
  echo "  dış süreçler (işlemci > %5, ölçüm dışı): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-k8/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> "$OUT"
done
rm -rf "$B/veri"; echo "bitti $(date -u +%H:%M:%S)" >> "$OUT"
yedekle "ölçüm $*"
