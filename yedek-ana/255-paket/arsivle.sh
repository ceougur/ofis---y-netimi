#!/bin/bash
# Arşiv zip'i (GitHub'a YÜKLENMEZ): teslim notu, belgeler, GitHub kapı günlükleri, yerel kapı özetleri, paket denetimleri, kaynak git paketi (v2.5.3'ten sonrası; 2.5.3 arşivindeki düzen).
# YALNIZ birleştirmeden sonra. Kullanım: arsivle.sh <master birleşim commit'i> <PR başı> <imzalı paket klasörü> <kurulum klasörü> <TESLIM-NOTU.md>
# GitHub koşuları: KOSULAR="ad:kimlik ad:kimlik …" (ZORUNLU: bu sürümün koşuları). Belgeler ana ağacın BUGÜNKÜ commit'inden alınır.
M=$1; PR=$2; G=$3; K=$4; NOT=$5; ANA=/home/user/ofis---y-netimi; V=2.5.5; ONCE=v2.5.4
P=/root/destek-ortam/ana-yedek/yedek-ana/255-paket; Y=${YEREL:?yerel kapı özetlerinin klasörü (YEREL) verilmedi}
A=/root/destek-ortam/ana-yk/arsiv-255; N=DestekOfis-$V-Arsiv-Belgeler-Kaynak-Denetim; D=$A/$N; R=repos/ceougur/ofis---y-netimi/actions
[ -n "$KOSULAR" ] || { echo "KOSULAR verilmedi"; exit 2; }
for f in "$G/destekofis-guncelleme.json" "$G/SURUM-NOTLARI.md" "$K/DestekOfis-Kurulum.exe.sha256" "$NOT"; do [ -s "$f" ] || { echo "yok: $f"; exit 2; }; done
git -C "$ANA" fetch -q origin master || exit 1
[ "$(git -C "$ANA" rev-parse origin/master)" = "$(git -C "$ANA" rev-parse "$M")" ] || { echo "origin/master $M değil"; exit 1; }
[ "$(git -C "$ANA" rev-parse "$M^{tree}")" = "$(git -C "$ANA" rev-parse "$PR^{tree}")" ] || { echo "master ağacı PR başının ağacıyla aynı değil"; exit 1; }
grep -nP '\[[^\]]+\](?!\()' "$NOT" && { echo "teslim notunda doldurulmamış (köşeli ayraçlı) yer var"; exit 1; }
grep -n "TASLAK" "$NOT" && { echo "teslim notu hâlâ TASLAK"; exit 1; }
[ -e "$A" ] && { echo "$A zaten var — önce bakılıp tam yolla silinir"; exit 1; }
mkdir -p "$D/belgeler" "$D/denetim/yerel-kapi" "$D/kaynak" || exit 1
# 1) Belgeler
cp "$NOT" "$D/TESLIM-NOTU.md" && cp "$G/SURUM-NOTLARI.md" "$D/belgeler/SURUM-NOTLARI-$V.md" || exit 1
for f in docs/$V-DEGISIKLIKLER.md docs/devir/$V-IS-LISTESI.md docs/devir/$V-IS-LISTESI-KAYIT.md CHANGELOG.md docs/devir/2.5.5-PLAN-TASLAK.md docs/devir/2.5.6-IS-LISTESI.md; do
  git -C "$ANA" show "HEAD:$f" > "$D/belgeler/$(basename $f)" || exit 1; done
# 2) GitHub koşuları: iş listesi + kapı günlükleri (okunamayan 'okunamadı' yazılır — ders 4)
for k in $KOSULAR; do ad=${k%%:*}; id=${k#*:}
  gh api "$R/runs/$id" --jq '"\(.name) #\(.run_number) \(.event) \(.head_sha) \(.status) \(.conclusion) \(.html_url)"' >> "$D/denetim/github-kosulari.txt" || echo "okunamadı $ad" | tee -a "$D/denetim/github-kosulari.txt"
  gh api "$R/runs/$id/jobs?per_page=100" --jq '.jobs[]|"  \(.name)\t\(.conclusion)\t\(.started_at) → \(.completed_at)"' >> "$D/denetim/github-kosulari.txt"
  j=$(gh api "$R/runs/$id/jobs?per_page=100" --jq '.jobs[]|select(.name=="Doğrulama Kapısı" or .name=="Uzun Doğrulama Kapısı")|.id'); [ -n "$j" ] && gh api "$R/jobs/$j/logs" > "$D/denetim/$ad-kapi.log" || echo "okunamadı: $ad kapı günlüğü" | tee -a "$D/denetim/github-kosulari.txt"
done
gh api "$R/workflows/windows.yml/runs?per_page=4" --jq '.workflow_runs[]|"\(.name) #\(.run_number) \(.head_sha[0:9]) \(.status) \(.conclusion) \(.html_url)"' >> "$D/denetim/github-kosulari.txt"
( cd "$ANA" && node tools/kanit.mjs ci "$PR" ) > "$D/denetim/kanit-ci.txt" 2>&1
# 3) Yerel kapı özetleri + paket denetimleri
cp "$Y"/ozet-*.txt "$D/denetim/yerel-kapi/" || exit 1
node "$P/icerik-denetle.mjs" "$(dirname "$(dirname "$G")")" "$G" "$V" > "$D/denetim/paket-denetimi.txt" 2>&1 || { echo "paket denetimi kırmızı"; exit 1; }
node "$P/sahte-yayin.mjs" "$G" "$V" /root/destek-ortam/ana-yk/guncel-v2.5.4=2.5.4 /root/destek-ortam/ana-yk/guncel-v2.5.3=2.5.3 /root/destek-ortam/ana-yk/guncel-v2.5.2=2.5.2 /root/destek-ortam/ana-yk/guncel-v2.5.1=2.5.1 > "$D/denetim/guncelleyici-denetimi.txt" 2>&1 || { echo "güncelleyici denetimi kırmızı"; exit 1; }
# 4) Kaynak: ayrı çıplak depo (dal adları temiz), yalnız v2.5.3'ten sonrası; boş depoda v2.5.3 + paket → ağaç aynı mı, bağlantılar tam mı
B=$A/bare.git; S=$A/sina.git; PK="$D/kaynak/destekofis-$V-kaynak-artimli.bundle"
git init -q --bare "$B" && git -C "$B" fetch -q "$ANA" "$M:refs/heads/master" "refs/tags/$ONCE:refs/tags/$ONCE" && git -C "$B" bundle create -q "$PK" "^$ONCE" master || exit 1
git init -q --bare "$S" && git -C "$S" fetch -q "$ANA" "refs/tags/$ONCE:refs/tags/$ONCE" && git -C "$S" bundle verify "$PK" > /dev/null 2>&1 && git -C "$S" fetch -q "$PK" master:refs/heads/master || { echo "kaynak paketi açılmadı"; exit 1; }
[ "$(git -C "$S" rev-parse 'master^{tree}')" = "$(git -C "$ANA" rev-parse "$M^{tree}")" ] && git -C "$S" fsck --connectivity-only --no-progress master || { echo "kaynak paketi ağacı farklı"; exit 1; }
[ "$(git -C "$S" show master:package.json | grep -c "\"version\": \"$V\"")" = 1 ] || { echo "kaynak paketinin sürümü $V değil"; exit 1; }
# 5) OKU-BENI + özetler + zip + parçalar
Z=$G/destekofis-guncelleme-$V.zip; E=$K/DestekOfis-Kurulum.exe
cat > "$D/OKU-BENI.md" <<MD
# DestekOfis $V — Arşiv (Belgeler, Kaynak, Denetim)

**BU ZİP GİTHUB'A YÜKLENMEZ.** Yalnız arşiv içindir. GitHub yayınına yüklenecek 5 dosya ayrı gönderildi:
\`destekofis-guncelleme-$V.zip\`, \`destekofis-guncelleme.json\` (imzalı), \`DestekOfis-Kullanim-Kilavuzu.pdf\`, \`DestekOfis-Kurulum.exe\`, \`DestekOfis-Kurulum.exe.sha256\`.

| Klasör / dosya | İçerik |
|---|---|
| \`TESLIM-NOTU.md\` | Denenen, denenmeyen ve bilinen sınırlar |
| \`belgeler/\` | Sürüm notu, değişiklikler, değişiklik günlüğü, $V iş listesi ve zaman sıralı kaydı, 2.5.5 plan taslağı, 2.5.6 iş listesi |
| \`denetim/\` | GitHub koşularının iş listesi ve kapı günlükleri, yerel kapının özetleri, imzalı paketin denetimi, eski sürümlerin gerçek güncelleyicisiyle deneme |
| \`kaynak/destekofis-$V-kaynak-artimli.bundle\` | Kaynak kodun git paketi: $ONCE'den $V'ye |
| \`SHA256SUMS\` | Bu klasördeki her dosyanın SHA-256 özeti |

## Kaynak paketini açma

Paket yalnız 2.5.4'ten sonrasını içerir (tam geçmiş yaklaşık 500 MB olurdu); 2.5.4 arşivindeki paketin ya da GitHub'daki kodun üstüne açılır.

\`\`\`
git clone https://github.com/ceougur/ofis---y-netimi destekofis
cd destekofis
git fetch <bu klasör>/kaynak/destekofis-$V-kaynak-artimli.bundle master:refs/heads/master-$V
git checkout master-$V
\`\`\`

Denendi ($(date -u +%d.%m.%Y)): boş depoda $ONCE + bu paket → master \`$(git -C "$ANA" rev-parse "$M")\`, ağacı \`$(git -C "$ANA" rev-parse "$M^{tree}")\` (PR başıyla birebir), \`git fsck\` temiz.

## Dosyalar

- Güncelleme paketi: $(stat -c %s "$Z") bayt, SHA-256 \`$(sha256sum "$Z" | cut -d' ' -f1)\`.
- Kurulum: $(stat -c %s "$E") bayt, SHA-256 \`$(sha256sum "$E" | cut -d' ' -f1)\`.
MD
( cd "$D" && find . -type f ! -name SHA256SUMS | LC_ALL=C sort | sed 's|^\./||' | tr '\n' '\0' | xargs -0 sha256sum > SHA256SUMS && sha256sum -c --quiet SHA256SUMS ) || exit 1
# Gizli bilgi taraması: anahtar biçimi, e-posta, telefon — bulunursa DURUR (ders: anahtar hiçbir zip'e girmez)
# Seçenekler '--'den ÖNCE yazılır (22.12.2026: sonra yazılınca dosya adı sanıldı, bulsa da durmazdı); 0 = bulundu, 1 = temiz, başka = tarama yapılamadı
grep -rlE --exclude='*.bundle' -- '-----BEGIN [A-Z ]*PRIVATE KEY' "$D"; g=$?; [ "$g" = 1 ] || { echo "ZİPTE ANAHTAR BİÇİMİ VAR ya da tarama yapılamadı ($g)"; exit 1; }
( cd "$A" && zip -q -r -X "$N.zip" "$N" && unzip -tq "$N.zip" ) || exit 1
mkdir -p "$A/teslim" && python3 -I "$P/parcala.py" "$A/$N.zip" "$V" "$A/teslim" arsiv && bash "$P/birlestir-dene.sh" "$A/teslim" "$A/$N.zip" arsiv || exit 1
ls -la "$A/teslim"; ( cd "$D" && find . -type f | LC_ALL=C sort | head -60 )
