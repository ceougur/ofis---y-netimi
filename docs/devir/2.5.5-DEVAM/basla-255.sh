#!/bin/bash
# 2.5.5 KOD BAŞLANGICI (DALGA-1.md; D BM-255-BASLAMA). Ana ağaçtan: bash docs/devir/2.5.5-DEVAM/basla-255.sh [--dene]
# --dene: hiçbir şey yazmaz, yalnız koşulları okur. Koşullar tamamsa t255-taban etiketini (2.5.4'ün GitHub'a giden KOD commit'i) kurar, etiket defterine yazar ve gönderir. Ajanları AÇMAZ (onu ana oturum yapar).
cd "$(git rev-parse --show-toplevel)" || exit 1
D=docs/devir/2.5.5-DEVAM; O=/root/destek-ortam; E=docs/devir/2.5.2-DEVAM/ortam/etiket-defteri.txt; DAL=$(git branch --show-current); eksik=0
k() { if [ "$1" = 0 ]; then echo "TAMAM  $2"; else echo "EKSİK  $2"; eksik=$((eksik+1)); fi; }
git fetch -q origin $DAL; UZAK=$(git rev-parse FETCH_HEAD 2>/dev/null)
# KOD commit'i: daldaki son program / test değişikliği (belge commit'leri sayılmaz); t254-son (son aday) onun atası ya da kendisi olmalı ve GitHub'da bulunmalı
C=$(git log -1 --format=%H -- server client test tools package.json .github)
git rev-parse -q --verify refs/tags/t254-son >/dev/null; k $? "t254-son etiketi (son adayın commit'i) kurulu"
[ -n "$UZAK" ] && git merge-base --is-ancestor t254-son "$UZAK" 2>/dev/null; k $? "2.5.4'ün son adayı GitHub'da, $DAL dalında"
git merge-base --is-ancestor t254-son "$C" 2>/dev/null; k $? "kod commit'i ($(git rev-parse --short=9 "$C")) son adayı içeriyor"
for p in kucuk-e gunluk onizle go-ekran go-sunucu tablo-m tablo-b para-1 kucuk-o kb-1 mb-1; do
  [ -s $D/$p-girdi.md ] && [ -s $D/kod-$p-istem.txt ] && git ls-files --error-unmatch $D/$p-girdi.md $D/kod-$p-istem.txt >/dev/null 2>&1; k $? "$p: iş emri ve görev metni depoda"
done
[ -s $D/go-sozlesme.md ] && [ -s $D/zemin-girdi.md ]; k $? "go sözleşmesi ve ZEMİN girdisi depoda"
for p in go tablo para fatura kucuk gunluk; do ls $O/ana-yedek/yedek-ana/255-dalga1/$p/kabul-*.mjs >/dev/null 2>&1; k $? "$p: kabul betiği ana yedekte"; done
[ -z "$(git status --porcelain)" ]; k $? "ağaç temiz"
[ "$(git rev-parse HEAD)" = "$UZAK" ]; k $? "dal GitHub ile aynı"
[ -s $O/yuk-yer.sh ] && [ "$(bash $O/yuk-yer.sh echo tamam 2>/dev/null)" = tamam ]; k $? "koşu sırası (yuk-yer.sh) çalışıyor"
awk '{exit !($1<4)}' /proc/loadavg; k $? "yük $(cut -d' ' -f1 /proc/loadavg) / $(nproc) çekirdek"
b=$(free -g | awk 'NR==2{print $7}'); [ "$b" -ge 2 ]; k $? "bellek boş $b GB"
d=$(df -BG / | awk 'NR==2{print $4+0}'); [ "$d" -ge 16 ]; k $? "disk boş $d GB (altı ajan ağacı açılırken 1,5'ar GB yazılır: en az 16)"
echo "eksik $eksik"; [ "$1" = "--dene" ] && exit $((eksik>0)); [ $eksik = 0 ] || exit 1
git rev-parse -q --verify refs/tags/t255-taban >/dev/null && { echo "t255-taban zaten var: $(git rev-parse --short t255-taban)"; exit 0; }
c=$(git rev-parse --short=9 HEAD); git tag t255-taban "$c" || exit 1
printf '# t255-taban: 2.5.5 kodunun başladığı nokta (2.5.4 son adayı GitHub koşusunda; DALGA-1) — YEREL etiket, %s\nt255-taban %s\n' "$(TZ=Europe/Istanbul date +%d.%m.%Y)" "$c" >> $E || exit 1
bash $O/ana-yedek/yedek-ana/d3/son3/belge-commit.sh "Belge: 2.5.5 kodu başladı (t255-taban $c)" $E 2>&1 | tail -2
echo "HAZIR: t255-taban = $c"
echo "SIRADA (ana oturum): kucuk-e için önce 'node $O/255-dalga1/kucuk/paket-yama.mjs <ağaç>'; hemen açılacaklar: gunluk, kucuk-e, kucuk-o, onizle, tablo-m, go-ekran, kb-1, mb-1; ZEMİN ana oturumda (zemin-girdi.md) → t255-zemin → go-sunucu, para-1; t255-iskelet → tablo-b"
