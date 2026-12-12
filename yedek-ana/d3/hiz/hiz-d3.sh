#!/bin/bash
# 2.5.3 Dalga 0 HIZ KABULÜ (12.12.2026, ana oturum; ders 15 / 47 / 52 / 53 (a) / 55). TABAN = t253-taban (2b3282a3a = v2.5.2 kodu), YENİ = t253-d3b (42982336d = P0 + P3a + P4b + P00).
# Ölçüm betikleri: olc-k8.mjs (2.5.2 aday 3'ün K8 betiği AYNEN; P0'ın yolları: açılış, kilit ileri / kaldır / yeniden koy, iade yazımı, kart / cari okumaları, kilitli taksit tahsilatı)
# ve olc-p4b.mjs (P4b + P3a'nın değişen okumaları, devirsiz ve programın kendi yoluyla devredilmiş 100 bin satırlık dosyada).
# Kullanım: bash hiz-d3.sh <tür:i:ad> ...   ör. 'k8:1:taban k8:2:yeni k8:3:yeni k8:4:taban p4b:1:yeni p4b:2:taban p4b:3:taban p4b:4:yeni' (ABBA); HIZ_N = K8'in işaretli iade sayısı (200).
# Veri /root/destek-ortam/temiz-100k (OKUNUR); her koşu TAZE kopya, DİSKTE; koşudan sonra TAM yolla silinir. TZ=UTC. Özel ölçüm kilidi zincir boyunca BİR KEZ (flock -x -w 7200);
# her koşudan önce 1 dk yük ≤ 1,0 beklenir (en çok 10 dk); başta yük > 2 olan koşu GEÇERSİZ (ders 52); dış süreçlerin işlemci dökümü yazılır.
#
# ÖNCEDEN YAZILAN BEKLENEN / BÜTÇE (BAŞ MİMAR — koşudan ÖNCE, 12.12.2026 ~05:50 UTC; ders 47; plan P0 'hız tabanı BM-HIZ-K8-1'):
#  P0 (olc-k8, N=200; BM-HIZ-K8-1'in 2.5.2 ÖNCESİ tabanı: açılış 14.142 / 16.182 ms, kilit ileri 5.010, kaldır 327, yeniden koy 5.007, K8 tahsilat 770; 2.5.2'nin kendisi:
#    açılış 58.996 / 43.861, ileri 26.880, kaldır 29.733, yeniden koy 33.807, K8 875):
#    - acilisIsaretli (kilit ve iadeler değişmeden yeniden açılış): YENİ ≤ 16.182 × 1,10 ms; TABAN ~44 sn beklenir.
#    - kilitIleri (05.01 → 06.01; kural içi küme DEĞİŞMEZ): YENİ ≤ 5.010 × 1,10 ms ve olay döngüsü en çok ≤ 1.000 ms.
#    - kilitKaldir / kilitYenidenKoy: plan beklentisi 0,3–5 sn → BÜTÇE ≤ 5.000 ms medyan. NOT (koddan, ölçülmeden): kilit kalkınca / yeniden konunca işaretli iadelerin hepsinin
#      'kural içi' durumu değişir → artımlı yol da çoğunu yeniden kurabilir; bütçe aşılırsa hız turu AÇILMAZ, ölçülen sayılarla kullanıcıya sorulur.
#    - acilisBos (2.5.2 dosyasının 2.5.3'te İLK açılışı — işaret yok → bir kez tam kurma): YENİ ≈ TABAN (bir kerelik bedel; rapora yazılır, bütçe yok).
#    - iadeYaz, kartGorunumu, kartListesi, cariKarti, kilitliTaksitTahsilati, kartGorunumuAcilisSonrasi: YENİ ≈ TABAN (±%10; iki sırada aynı yönde belirgin kötüleşme → sorulur).
#  P4b / P3a (olc-p4b): bütün okumalar YENİ ≈ TABAN (±%10 ya da küçük okumada ≤ +50 ms) — YENİ İŞ olanlarda bütçe: devirli-acikFaturalar ≤ TABAN + 300 ms (arşiv yılı başına bir açılış),
#    devirli-cariKartiHareketsiz* ≤ TABAN + 300 ms (arşivde hareket sayımı); devir adımları (ön izleme, kuru koşu, takas) ve açılışlar ±%10.
#    YANIT ÖZETİ (sha) BEKLENEN: devirsiz okumaların HEPSİ aynı; devirli-acikFaturalar FARKLI (Fatura Tutarı özgün), devirli-stokOzetBuYil FARKLI (Dönem Başı), devirli-stokDegerleme FARKLI
#    (ayrıntı sütunları), devirli-nakitAkisi FARKLI olabilir (devir kaleminin etiketi — vadesi aralıktaysa), devirli-cariKartiHareketsiz* FARKLI olabilir (arşivde hareketi varsa Sil nedeni),
#    devirli-kaliciDevirRaporu FARKLI (Hareketler bölümünde Türkçe tablo adı); öbür devirli okumalar (stokOzet2026, stokOzetTum, gelirTablosu, bilanco, cariListesi, cariKartiBuyuk) AYNI.
# GÜNCELLEME 12.12.2026 ~08:40 UTC (koşudan ÖNCE; ana oturum): YENİ = t253-d3e (5ec8fb376 = d3b + DZ1 + KB-1 + H1 + KB-2 + CI listesi). Kâhin dışı kod farkı d3b'ye göre DZ1 (devir raporunun
#  saklanması) ve H1 (Banka Diğer İşlem formunun hesap kutusu). BEKLENEN / BÜTÇE AYNEN; DZ1 için devir adımları (ön izleme, kuru koşu, takas) ±%10 ve devirli-kaliciDevirRaporu FARKLI (yukarıdaki gibi).
#  H1'in tek değişen isteği (formun ayar okuması) bu betiklerde yok — DENENMEYEN (tek küçük ayar okuması).
T=${1:?kullanım: hiz-d3.sh <tür:i:ad> ...}
ANA=/home/user/ofis---y-netimi
Y2=/root/destek-ortam/ana-yedek
S=$Y2/yedek-ana/d3/hiz
B=/root/destek-ortam/ana-yk/hiz-d3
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
TABAN=$(kopya t253-taban taban) || exit 1
YENI=$(kopya t253-d3e d3e) || exit 1
veri() { rm -rf "$B/veri" && mkdir -p "$B/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$B/veri/data" && sync; }
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)"; }
yedekle() {
  ( cd "$Y2" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d3/hiz && git commit -q -m "yedek-ana: 2.5.3 Dalga 0 hız — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$S/yedek.log" 2>&1
}
echo "HIZ D3 · taban $(git -C "$TABAN" rev-parse --short=9 HEAD) · yeni $(git -C "$YENI" rev-parse --short=9 HEAD) · N $N · $* · $(date -u +%H:%M:%S) · bellek boş $(free -g | awk 'NR==2{print $7}') GB · disk boş $(df -BG / | awk 'NR==2{print $4}')" >> "$OUT"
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
  else
    ( cd "$R" && timeout -k 5 1800 node --disable-warning=ExperimentalWarning "$S/olc-p4b.mjs" "$R" "$B/veri" "$S/p4b-$i-$ad.json" ) > "$S/p4b-$i-$ad.log" 2>&1
  fi
  echo "çıkış $? · $(tail -1 "$S/$tur-$i-$ad.log" | cut -c1-300) · sonda $(yuk)" >> "$OUT"
  echo "  dış süreçler (işlemci > %5, ölçüm dışı): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-(k8|p4b)/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> "$OUT"
  yedekle "$tur $i $ad"
done
rm -rf "$B/veri"; echo "bitti $(date -u +%H:%M:%S)" >> "$OUT"
yedekle "zincir bitti $*"
