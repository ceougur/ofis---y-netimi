#!/bin/bash
# 2.5.3 P1f göç düzeltmesi, 2. koşu (G11 + her iade ayrı Mutabakat Günlüğü satırı): yeni kod (p1e-a çalışma ağacı) iki TZ; eski kod (5ac001dee + YENİ test) UTC;
# mutant (p1f-mut-ozet: yeni kod, YALNIZ "tek özet satır + 500 karakter" geri) UTC — G8 ve G11 kırmızı beklenir.
A=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama
Y=/root/destek-ortam/ana-yk/p1e-a; E=/root/destek-ortam/p1f-goc-eski; M=/root/destek-ortam/p1f-mut-ozet
{ git -C $Y log --oneline -1; git -C $Y diff --stat; git -C $E log --oneline -1; git -C $E status -s; git -C $M log --oneline -1; git -C $M status -s; diff <(git -C $Y diff HEAD -- server/routes/invoices.mjs) <(git -C $M diff HEAD -- server/routes/invoices.mjs); } > $A/goc68b-agac.txt 2>&1
for tz in UTC Europe/Istanbul; do n=$(echo $tz | tr '/' '-'); (cd $Y && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 1800 node --test test/p1-goc68-253.test.mjs > $A/goc68b-yeni-$n.txt 2>&1; echo "exit=$?" >> $A/goc68b-yeni-$n.txt) & done
(cd $E && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 1800 node --test test/p1-goc68-253.test.mjs > $A/goc68b-eski-UTC.txt 2>&1; echo "exit=$?" >> $A/goc68b-eski-UTC.txt) &
(cd $M && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 1800 node --test test/p1-goc68-253.test.mjs > $A/goc68b-mutant-UTC.txt 2>&1; echo "exit=$?" >> $A/goc68b-mutant-UTC.txt) &
wait
for f in goc68b-yeni-UTC goc68b-yeni-Europe-Istanbul goc68b-eski-UTC goc68b-mutant-UTC; do echo "== $f $(tail -1 $A/$f.txt)"; grep -E "^# (tests|pass|fail|cancelled|skipped|todo) " $A/$f.txt | tr '\n' ' '; echo; grep -E "^\s+not ok" $A/$f.txt | cut -c1-90; done
