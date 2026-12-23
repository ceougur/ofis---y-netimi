#!/bin/bash
# tohumlar-c.sh — parça sırası düzeltmesinden sonra rastgele karşılaştırma: eski tohumlar + sekiz yeni tohum. Özet: cikti-r/ekran-c.ozet, karşılaştırma: cikti-r/kiyas-c.txt
D=/root/destek-ortam/254-hazirlik/d1t2; cd $D || exit 1; export ONCELIK=${ONCELIK:-5} YER_BEKLE=7200
{ EKRAN=2 ALISSIZ=1 OCAK=1 bash rasgele.sh 24 0 115 117 118 119 111 112
  EKRAN=1 ALISSIZ=1 OCAK=1 bash rasgele.sh 24 1 116 120 121 113
  EKRAN=2 ALISSIZ=1 bash rasgele.sh 24 1 114 122 123
  OCAK=1 bash rasgele.sh 24 0 101 102 103 124; } > cikti-r/ekran-c.ozet 2>&1
python3 -I kiyas-r.py 115 117 118 119 111 112 116 120 121 113 114 122 123 101 102 103 124 > cikti-r/kiyas-c.txt 2>&1
grep -c . cikti-r/kiyas-c.txt; grep "DURDU" cikti-r/ekran-c.ozet | cut -c1-200; grep "GERİLEME" cikti-r/kiyas-c.txt | cut -c1-260 | head -30; tail -8 cikti-r/kiyas-c.txt | cut -c1-260
