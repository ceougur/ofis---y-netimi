#!/bin/bash
# 2.5.4 KOD BAŞLANGICI (DALGA-1.md). Ana ağaçtan: bash docs/devir/2.5.4-DEVAM/basla-254.sh [--dene]
# --dene: hiçbir şey yazmaz, yalnız koşulları okur. Koşullar tamamsa t254-taban etiketini kurar, etiket defterine yazar ve gönderir. Ajanları AÇMAZ (onu ana oturum yapar).
cd "$(git rev-parse --show-toplevel)" || exit 1
D=docs/devir/2.5.4-DEVAM; O=/root/destek-ortam; E=docs/devir/2.5.2-DEVAM/ortam/etiket-defteri.txt; eksik=0
k() { if [ "$1" = 0 ]; then echo "TAMAM  $2"; else echo "EKSİK  $2"; eksik=$((eksik+1)); fi; }
y=$(gh api repos/ceougur/ofis---y-netimi/releases/tags/v2.5.3 --jq '[.draft,.prerelease,(.assets|length)]|@csv' 2>/dev/null) || y='yayın bulunamadı'; [ "$y" = "false,false,5" ]; k $? "v2.5.3 yayında, taslak değil, 5 dosya (okunan: ${y:0:60})"
for p in tablo waresim ekran operator devir devirwa kb-1; do
  [ -s $D/$p-girdi.md ] && [ -s $D/kod-$p-istem.txt ] && git ls-files --error-unmatch $D/$p-girdi.md $D/kod-$p-istem.txt >/dev/null 2>&1; k $? "$p: iş emri ve görev metni depoda"
done
for p in tablo waresim ekran operator devir devirwa para; do ls $O/ana-yedek/yedek-ana/254-dalga1/$p/kabul-*.mjs >/dev/null 2>&1; k $? "$p: kabul betiği ana yedekte"; done
[ -z "$(git status --porcelain | grep -v '^?? .claude/agents/destek-ajan.md$')" ]; k $? "ağaç temiz"
git fetch -q origin claude/epic-thompson-w0lc2l && [ "$(git rev-parse HEAD)" = "$(git rev-parse FETCH_HEAD)" ]; k $? "dal GitHub ile aynı"
[ -s $O/yuk-yer.sh ] && [ "$(bash $O/yuk-yer.sh echo tamam 2>/dev/null)" = tamam ]; k $? "koşu sırası (yuk-yer.sh) çalışıyor"
awk '{exit !($1<4)}' /proc/loadavg; k $? "yük $(cut -d' ' -f1 /proc/loadavg) / $(nproc) çekirdek"
b=$(free -g | awk 'NR==2{print $7}'); [ "$b" -ge 2 ]; k $? "bellek boş $b GB"
d=$(df -BG / | awk 'NR==2{print $4+0}'); [ "$d" -ge 16 ]; k $? "disk boş $d GB (7 ajan ağacı açılırken 1,5'ar GB yazılır: en az 16)"
echo "eksik $eksik"; [ "$1" = "--dene" ] && exit $((eksik>0)); [ $eksik = 0 ] || exit 1
git rev-parse -q --verify refs/tags/t254-taban >/dev/null && { echo "t254-taban zaten var: $(git rev-parse --short t254-taban)"; exit 0; }
c=$(git rev-parse --short=9 HEAD); git tag t254-taban "$c" || exit 1
printf '# t254-taban: 2.5.4 kodunun başladığı nokta (2.5.3 yayımlandı; DALGA-1) — YEREL etiket, %s\nt254-taban %s\n' "$(TZ=Europe/Istanbul date +%d.%m.%Y)" "$c" >> $E || exit 1
bash $O/ana-yedek/yedek-ana/d3/son3/belge-commit.sh "Belge: 2.5.4 kodu başladı (t254-taban $c)" $E 2>&1 | tail -2
echo "HAZIR: t254-taban = $c"
