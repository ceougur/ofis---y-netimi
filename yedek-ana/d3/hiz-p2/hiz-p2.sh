#!/bin/bash
# 2.5.3 P2 + P2b HIZ KABULÜ (13.12.2026, ana oturum; ders 15 / 47 / 52 / 53 (a) / 55). TABAN = 72e090251 (çalışma dalının kodu: Dalga 0 + DZ1 + KB-1/2 + H1 + H1b + küçük tur 1),
# YENİ = 5323a7d62 (TABAN + P2 + KB-2c + P2b). Ölçüm betiği olc-p2.mjs (olc-p4b.mjs'in açılış / devir adımları AYNEN; okumalar KDV yolları). hiz-d3.sh'in düzeni AYNEN.
# Kullanım: bash hiz-p2.sh 'p2:1:taban p2:2:yeni p2:3:yeni p2:4:taban' (ABBA).
#
# ÖNCEDEN YAZILAN BEKLENEN / BÜTÇE (BAŞ MİMAR — koşudan ÖNCE, 13.12.2026; ders 47):
#  - Bütün okumalar (mahsupsuz / mahsuplu / devirli × KDV Özeti tüm / 2026, Vergi Ödemesi, mahsup listesi, ön izleme 2026-12 / 2027-01, Sırayla Mahsup planı): YENİ ≈ TABAN
#    (±%10 ya da küçük okumada ≤ +50 ms). P2 / P2b yürüyüşe açılış artığı (devir açılışındaki dönem etiketli 191) okuması ekledi: defter zaten kuruluyor, ek iş tek geçiş →
#    devirli okumalarda da ±%10 / ≤ +50 ms.
#  - mahsupYazimi (72 ay, her biri ayrı): toplam ve medyan ±%10; döngü en çok ±%10.
#  - Devir adımları (ön izleme 1 / 2, kuru koşu, takas) ve açılışlar: ±%10 (ön denetim K−2 ve açılış artığı yürüyüşü — aynı defter, tek geçiş).
#  - YANIT ÖZETİ (sha) BEKLENEN: mahsupsuz ve mahsuplu okumalar AYNI (bu veride mahsuptan sonra azalış yok, K−2 yok, kalemsiz iade bölmesi farkı yalnız kalemsiz iade varsa);
#    FARKLI çıkarsa alan farkı okunur, nedeni yazılır (P2'nin yeni alanı / iletisi). Devirli okumalar AYNI beklenir; FARKLI ise aynı biçimde okunur.
#  - Kötüleşme iki sırada aynı yönde belirginse birleşmez; ölçülen sayılarla kullanıcıya sorulur (ders 53).
T=${1:?kullanım: hiz-p2.sh <tür:i:ad> ...}
ANA=/home/user/ofis---y-netimi
Y2=/root/destek-ortam/ana-yedek
S=$Y2/yedek-ana/d3/hiz-p2
B=/root/destek-ortam/ana-yk/hiz-p2
N=${HIZ_N:-200}
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=$B/tmp
mkdir -p "$S" "$B/tmp" || exit 1
OUT=$S/hiz.txt
kopya() {  # $1 ref $2 ad → ayrı git worktree (ders 23 / 54); node_modules ana depodan
  local e=$B/kod-$2
  [ -d "$e" ] || git -C "$ANA" worktree add --detach "$e" "$1" >/dev/null 2>&1 || { echo "kopya kurulamadı: $1" >> "$OUT"; return 1; }
  [ "$(git -C "$e" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$1^{commit}")" ] || { echo "kopya yanlış commit: $1" >> "$OUT"; return 1; }
  [ -e "$e/node_modules" ] || ln -s "$ANA/node_modules" "$e/node_modules" || return 1
  [ -z "$(git -C "$e" status --porcelain | grep -v node_modules)" ] || { echo "kopya temiz değil: $1" >> "$OUT"; return 1; }
  echo "$e"
}
TABAN=$(kopya 72e090251 taban) || exit 1
YENI=$(kopya 5323a7d62 yeni) || exit 1
veri() { rm -rf "$B/veri" && mkdir -p "$B/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$B/veri/data" && sync; }
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)"; }
yedekle() {
  ( cd "$Y2" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d3/hiz && git commit -q -m "yedek-ana: 2.5.3 P2+P2b hız — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$S/yedek.log" 2>&1
}
echo "HIZ P2 · taban $(git -C "$TABAN" rev-parse --short=9 HEAD) · yeni $(git -C "$YENI" rev-parse --short=9 HEAD) · N $N · $* · $(date -u +%H:%M:%S) · bellek boş $(free -g | awk 'NR==2{print $7}') GB · disk boş $(df -BG / | awk 'NR==2{print $4}')" >> "$OUT"
exec 9>/root/destek-ortam/olcum.lock; t0=$(date +%s)
flock -x -w 7200 9 || { echo "ÖLÇÜLMEDİ — kilit (7200 sn)" >> "$OUT"; yedekle "kilit alınamadı"; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · $(yuk)" >> "$OUT"
for is in "$@"; do tur=${is%%:*}; r=${is#*:}; i=${r%%:*}; ad=${r#*:}; [ "$ad" = taban ] && R=$TABAN || R=$YENI
  veri || exit 1
  for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
  onc=$(cut -d' ' -f1 /proc/loadavg); gec=$(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')
  echo "=== $tur $i $ad · $(date -u +%H:%M:%S) · başta yük $onc · $gec" >> "$OUT"
  ( cd "$R" && timeout -k 5 2400 node --disable-warning=ExperimentalWarning "$S/olc-p2.mjs" "$R" "$B/veri" "$S/p2-$i-$ad.json" ) > "$S/p2-$i-$ad.log" 2>&1
  echo "çıkış $? · $(tail -1 "$S/$tur-$i-$ad.log" | cut -c1-300) · sonda $(yuk)" >> "$OUT"
  echo "  dış süreçler (işlemci > %5, ölçüm dışı): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-p2/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> "$OUT"
  yedekle "$tur $i $ad"
done
rm -rf "$B/veri"; echo "bitti $(date -u +%H:%M:%S)" >> "$OUT"
yedekle "zincir bitti $*"
