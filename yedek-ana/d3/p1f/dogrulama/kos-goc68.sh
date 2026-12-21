#!/bin/bash
# 2.5.3 P1f göç düzeltmesi: test/p1-goc68-253 yeni kodda (p1e-a çalışma ağacı) iki TZ + eski kodda (5ac001dee — B2 geri, göç düzeltmesi yok; YENİ test) UTC.
A=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama
Y=/root/destek-ortam/ana-yk/p1e-a; E=/root/destek-ortam/p1f-goc-eski
git -C $Y log --oneline -1 > $A/goc68-agac.txt; git -C $Y diff --stat >> $A/goc68-agac.txt; git -C $E log --oneline -1 >> $A/goc68-agac.txt
for tz in UTC Europe/Istanbul; do n=$(echo $tz | tr '/' '-'); (cd $Y && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 1500 node --test test/p1-goc68-253.test.mjs > $A/goc68-yeni-$n.txt 2>&1; echo "exit=$?" >> $A/goc68-yeni-$n.txt); done
(cd $E && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 1500 node --test test/p1-goc68-253.test.mjs > $A/goc68-eski-UTC.txt 2>&1; echo "exit=$?" >> $A/goc68-eski-UTC.txt)
