#!/bin/bash
# 2.5.3 P345 AİLESİ HIZ KABULÜ (17.12.2026, ana oturum; ders 15 / 47 / 52 / 53 (a) / 55). TABAN = t253-p2-brl (4b225c04b; P2 ailesi, hızı BM-253-P2-HIZ ile kabul), YENİ = t253-p345f (ef3c373cc = taban + P4a + P3b + P5 + P345b…f).
# Değişen yollar (git diff --stat taban..yeni -- server client): obligation-queue / obligation-input / receivable-aging (Alacak Yaşlandırma, Gecikmiş, Nakit Akış, takvim, Taksit Kartları, cari kartı / listesi),
# period (Dönem Kilidi), devir plan / apply / preflight / report / kurallar / iletiler, general-ledger / ledger-snapshots / ledger-vouchers, routes accounts / ledger / overview / stock.
# Ölçüm betikleri: olc-k8.mjs (hiz/ AYNEN: açılış, kilit ileri / kaldır / yeniden koy, iade yazımı, kart / cari okumaları, kilitli taksit tahsilatı) ve olc-p345.mjs (olc-p4b.mjs + Alacak Yaşlandırma + takvim;
# devirsiz ve programın kendi yoluyla devredilmiş 100 bin satırlık dosyada; devir adımları dahil). Yöntem hiz-d3.sh ile AYNI (TAZE temiz-100k kopyası, özel kilit, yük ≤ 1 beklemesi, başta yük > 2 GEÇERSİZ).
#
# ÖNCEDEN YAZILAN BEKLENEN / BÜTÇE (BAŞ MİMAR — koşudan ÖNCE, 17.12.2026 ~21:30 UTC; ders 47):
#  K8: bütün ölçümler YENİ ≈ TABAN (±%10; iki sırada aynı yönde belirgin kötüleşme → kullanıcıya sorulur). kilitKaldir / kilitYenidenKoy / acilisIsaretli 2.5.3 Dalga 0'da kullanıcı kararıyla KABUL (BM-253-SORU-3) — burada yalnız TABAN'a göre kötüleşme aranır.
#  P345: devirsiz okumalar YENİ ≈ TABAN (±%10 ya da ≤ +50 ms) ve yanıt özeti AYNI (ortak ilke: devirsiz davranış değişmez); devirli okumalar ve devir adımları ±%10 ya da ≤ +300 ms (şüpheli parça / devir payı hesabı YENİ İŞ);
#   devirli yanıt özetleri FARKLI OLABİLİR (alacakYaslandirma, takvim, nakitAkisi, cariListesi, cariKarti*, kaliciDevirRaporu — P4a / P345 düzeltmeleri devirli dağılımı değiştirdi); öbürleri AYNI.
T=${1:?kullanım: hiz-d3.sh <tür:i:ad> ...}
ANA=/home/user/ofis---y-netimi
Y2=/root/destek-ortam/ana-yedek
S=$Y2/yedek-ana/d3/hiz-p345
B=/root/destek-ortam/ana-yk/hiz-p345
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
TABAN=$(kopya t253-p2-brl taban) || exit 1
YENI=$(kopya t253-p345f p345f) || exit 1
veri() { rm -rf "$B/veri" && mkdir -p "$B/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$B/veri/data" && sync; }
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)"; }
yedekle() {
  ( cd "$Y2" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d3/hiz && git commit -q -m "yedek-ana: 2.5.3 P345 hız — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$S/yedek.log" 2>&1
}
echo "HIZ P345 · taban $(git -C "$TABAN" rev-parse --short=9 HEAD) · yeni $(git -C "$YENI" rev-parse --short=9 HEAD) · N $N · $* · $(date -u +%H:%M:%S) · bellek boş $(free -g | awk 'NR==2{print $7}') GB · disk boş $(df -BG / | awk 'NR==2{print $4}')" >> "$OUT"
exec 9>/root/destek-ortam/olcum.lock; t0=$(date +%s)
flock -x -w 7200 9 || { echo "ÖLÇÜLMEDİ — kilit (7200 sn)" >> "$OUT"; yedekle "kilit alınamadı"; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · $(yuk)" >> "$OUT"
for is in "$@"; do tur=${is%%:*}; r=${is#*:}; i=${r%%:*}; ad=${r#*:}; [ "$ad" = taban ] && R=$TABAN || R=$YENI
  veri || exit 1
  for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
  onc=$(cut -d' ' -f1 /proc/loadavg); gec=$(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')
  echo "=== $tur $i $ad · $(date -u +%H:%M:%S) · başta yük $onc · $gec" >> "$OUT"
  if [ "$tur" = k8 ]; then
    ( cd "$R" && timeout -k 5 2400 node --disable-warning=ExperimentalWarning "$S/olc-k8.mjs" "$R" "$B/veri" "$S/k8-$i-$ad.json" "$N" ) > "$S/k8-$i-$ad.log" 2>&1
  elif [ "$tur" = yas ]; then
    ( cd "$R" && timeout -k 5 1200 node --disable-warning=ExperimentalWarning "$S/olc-yas.mjs" "$R" "$B/veri" "$S/yas-$i-$ad.json" ) > "$S/yas-$i-$ad.log" 2>&1
  else
    ( cd "$R" && timeout -k 5 1800 node --disable-warning=ExperimentalWarning "$S/olc-p345.mjs" "$R" "$B/veri" "$S/p4b-$i-$ad.json" ) > "$S/p4b-$i-$ad.log" 2>&1
  fi
  echo "çıkış $? · $(tail -1 "$S/$tur-$i-$ad.log" | cut -c1-300) · sonda $(yuk)" >> "$OUT"
  echo "  dış süreçler (işlemci > %5, ölçüm dışı): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-(k8|p345)/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> "$OUT"
  yedekle "$tur $i $ad"
done
rm -rf "$B/veri"; echo "bitti $(date -u +%H:%M:%S)" >> "$OUT"
yedekle "zincir bitti $*"
