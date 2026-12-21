#!/bin/bash
# 2.5.3 P1e — SEÇENEK A ÖN İZLEMESİ (karar kullanıcıda; HİÇBİR DALA GİRMEZ): p1e-b (2fc7ca35a) + P1e madde 2'nin TEK satırı geri (P1b'nin satırı: kendi kartlı iadede açık 0)
# + N15 / P2o beklentisi kararlara göre (2B-S3 = A, S-D82-1 = A, KS41-1 = B: fazlası carinin avansı, iade belgesi açık 0; bakiye assert'leri AYNEN).
# Koşu: P1e'nin 8 dosyası iki TZ + aynı 8 kâhin senaryosu (UTC). Amaç: önerinin P1e'nin öbür düzeltmelerini bozmadığını karar ÖNCESİ görmek.
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1e-yk/a-onizleme; A=$D/p1e-a
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
yaz "BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg) · disk boş $(df -h / | awk 'NR==2{print $4}')"
[ -d $A ] || { git -C $AN worktree add -q --detach $A 2fc7ca35a && ln -s $AN/node_modules $A/node_modules; } || { yaz "ağaç kurulamadı"; exit 1; }
[ "$(git -C $A rev-parse --short=9 HEAD)" = "2fc7ca35a" ] || { yaz "HEAD beklenen değil"; exit 1; }
python3 -I - "$A" <<'PY' || { echo "$(date -u +%H:%M:%S) DÜZENLEME TUTMADI" >> /root/destek-ortam/ana-yedek/yedek-ana/d3/p1e-yk/a-onizleme/ozet.txt; exit 1; }
import sys
a=sys.argv[1]
def rep(p,old,new):
    s=open(p,encoding='utf-8').read()
    assert s.count(old)==1, (p, s.count(old))
    open(p,'w',encoding='utf-8').write(s.replace(old,new))
q=a+'/server/lib/obligation-queue.mjs'
s=open(q,encoding='utf-8').read()
i=s.index('      // 2.5.3 P1e (madde 2')
j=s.index('      const left = note && !(ownCardReturn(invoice) && (invoice.lockMark === 1 || invoice.lockMark === true)) ? note.left : 0;\n')
j2=j+len('      const left = note && !(ownCardReturn(invoice) && (invoice.lockMark === 1 || invoice.lockMark === true)) ? note.left : 0;\n')
assert i<j and s[i:j].count('\n')==3, s[i:j]
open(q,'w',encoding='utf-8').write(s[:i]+'      const left = note && !ownCardReturn(invoice) ? note.left : 0;\n'+s[j2:])
rep(a+'/test/iade-kapama-k1.test.mjs','[1000, 700], "iade açıkları 1.000 ve 700");','[0, 0], "iade açıkları 0 (ÖN İZLEME: fazlası carinin avansı)");')
rep(a+'/test/izt-izleyen-tur-250.test.mjs','assert.equal((await h.invoice(r)).open, 300);','assert.equal((await h.invoice(r)).open, 0);')
PY
git -C $A diff --stat > $O/fark.txt; git -C $A diff >> $O/fark.txt
yaz "ağaç fark: $(git -C $A diff --stat | tail -1)"
YEDI="test/banka-210-kapi-plan.test.mjs test/p1e-kapi-plan-esdegerlik-253.test.mjs test/banka-210-gg2-hiz.test.mjs test/banka-210-hiz-esdegerlik.test.mjs test/birlesik-tur2-yaris-250.test.mjs test/iade-kapama-k1.test.mjs test/izt-izleyen-tur-250.test.mjs test/p1b-iade-taksit-253.test.mjs"
for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist ); T=$D/tmp-p1ea-$s; mkdir -p $T
  ( cd $A && TZ=$tz TMPDIR=$T KANIT_DIR=$O/kanit bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos "p1e-a-$s" -- node --test $YEDI ) > $O/p1e-a-$s.txt 2>&1
  yaz "p1e-a-$s çıkış $? · $(grep -m1 '\[kanit\]' $O/p1e-a-$s.txt | cut -c1-230)"; rm -rf $T; done
SN=$A/test/bagimsiz/cari/senaryolar
L="$SN/d82-c5c-fazla-odeme-taksitli-fatura-iadesi.json $SN/k40-01-c5c-2b-s3-ornek-ve-geri-odenen-iade.json $SN/k40-02-c5c-c7b-kilitsiz-iade-15-01.json $SN/k40-03-c5c-c7b-kilitsiz-iade-15-02.json $SN/k40-04-c5c-c7b-kilitsiz-iade-15-03.json $SN/k46-01-c5c-y46-1-geri-alma-sonra-ileri-alma-ic-ve-dis-bag.json $SN/k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar.json $SN/k42-04-c5c-ks41-3-odenmis-taksit-kartta-kalir.json"
T=$D/tmp-p1ea-kahin; mkdir -p $T
( cd $A && TZ=UTC TMPDIR=$T bash /root/destek-ortam/yuk-kilit.sh node test/bagimsiz/cari/kos.mjs --mutasyonsuz $L ) > $O/kahin.txt 2>&1
yaz "kâhin 8 senaryo UTC çıkış $?"; grep -E 'tuttu|^  ✗' $O/kahin.txt | cut -c1-230 >> $O/ozet.txt; rm -rf $T
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)"; echo BITTI > $O/bitti
