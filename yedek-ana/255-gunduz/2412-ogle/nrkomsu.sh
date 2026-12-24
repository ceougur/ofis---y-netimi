#!/bin/bash
# S-255-19'un komşuları (nrk = nr-255'in anlık kopyası): şüpheli, kilit, tek borç sırası, devir geçmişi, mutabakat (ders 60)
A=/root/destek-ortam/ana-yk/ek-tmp/nrk; cd /root/destek-ortam/ana-yk/ek-tmp || exit 1; export TZ=Europe/Istanbul ES=2 ONCELIK=2 YER_BEKLE=7000
L() { (cd "$A" && ls $@ 2>/dev/null | grep '\.test\.mjs$' | sort -u); }
G1="$(L 'test/*supheli*' test/kasa-acilis-once* test/bagli-fazla* 'test/t3hiz*' 'test/doubtful*')"
G2="$(L 'test/kilit*' 'test/tyk*' 'test/integrity*' 'test/mutabakat*' test/devir-gecmis-255* test/devir-goz-255* test/devir-gecmis-rastgele* 'test/*yaslandirma*' test/odeme-hatirlatma* test/yazim-duzeni* test/sema-kapisi* test/obligation*)"
echo "dosya: $(echo $G1 | wc -w) $(echo $G2 | wc -w)"
SURE=2400 bash kos.sh $A nrk1 $G1 & SURE=2400 bash kos.sh $A nrk2 $G2 & DIL=C.UTF-8 SURE=500 bash e2e1.sh $A nr-e1 senaryo-supheli-kuyruk-250 & wait; echo BİTTİ
