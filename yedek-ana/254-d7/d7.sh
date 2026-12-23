#!/bin/bash
# 2.5.4 D7 (iç işler): yeni araç testleri + dört tarayıcı; dişleri (eski davranış ve mutantlar ayrı ağaçta); beklemesi değişen iki ekran senaryosu.
# Kullanım: d7.sh <aday ağacı> <mutant ağacı (benim, aynı commit'te)>   özet: /root/destek-ortam/254-hazirlik/d1t2/gece/d7.txt
A=$1; M=$2; OZ=/root/destek-ortam/254-hazirlik/d1t2/gece/d7.txt; K=/root/destek-ortam/ana-yk/ek-tmp/kos.sh
export ONCELIK=${ONCELIK:-6} YER_BEKLE=7000 SURE=900
echo "$(date -u +%H:%M) BAŞLADI $(git -C "$A" rev-parse --short HEAD)" > "$OZ"
bash "$K" "$A" d7-araclar test/surum-onbellek-254.test.mjs test/kanit-araci.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs >> "$OZ" 2>&1
boz() { # <ad> <dosya> <test>  (eski → yeni metin stdin: iki bölüm, araları '=====')
  local ad=$1 dosya=$2 test=$3; cp "$M/$dosya" "/tmp/d7-asil-$ad" || return 1
  python3 -I - "$M/$dosya" "$ad" <<'PY' || { echo "MUTANT $ad UYGULANAMADI" >> "$OZ"; return 1; }
import sys,io
p,ad=sys.argv[1:3]; s=io.open(p,encoding='utf-8',newline='').read()
D={
 'eski-yerlestir':("    if (tamam()) return rmSync(temp, { recursive: true, force: true });\n",""),
 'yarim-kalir':("    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });\n","    if (existsSync(dir)) return rmSync(temp, { recursive: true, force: true });\n"),
 'sinir-240':("job.minutes > IS_SURESI_UYARI_DK","job.minutes >= IS_SURESI_UYARI_DK"),
 'okunamayan-0':("Math.floor((end - start) / 60_000) : null;","Math.floor((end - start) / 60_000) : 0;"),
 'suren-is':('Date.parse(job.completed_at || "") : now;','Date.parse(job.completed_at || "") : NaN;'),
}
a,b=D[ad]; assert s.count(a)==1,(ad,s.count(a)); io.open(p,'w',encoding='utf-8',newline='').write(s.replace(a,b))
PY
  bash "$K" "$M" "d7-m-$ad" "$test" > "/tmp/d7-$ad.txt" 2>&1; echo "MUTANT $ad · $(tr '\n' ' ' < "/tmp/d7-$ad.txt" | cut -c1-420)" >> "$OZ"
  cp "/tmp/d7-asil-$ad" "$M/$dosya"; rm -f "/tmp/d7-asil-$ad" "/tmp/d7-$ad.txt"
}
boz eski-yerlestir test/guvenilirlik/surumler.mjs test/surum-onbellek-254.test.mjs
boz yarim-kalir test/guvenilirlik/surumler.mjs test/surum-onbellek-254.test.mjs
boz sinir-240 tools/kanit.mjs test/kanit-araci.test.mjs
boz okunamayan-0 tools/kanit.mjs test/kanit-araci.test.mjs
boz suren-is tools/kanit.mjs test/kanit-araci.test.mjs
git -C "$M" status -s | grep -v node_modules >> "$OZ"
ONCELIK=${ONCELIK:-7} bash /root/destek-ortam/ana-yk/e2e-liste.sh "$A" d7 1 senaryo-210 senaryo-is-akisi-248 >> "$OZ" 2>&1
echo "$(date -u +%H:%M) BİTTİ" >> "$OZ"; cat "$OZ"
