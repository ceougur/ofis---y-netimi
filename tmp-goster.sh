#!/bin/bash
# görünüm: tutmayanların kısaltılmış listesi
grep -vE "TUTTU$" "$1" | sed -E 's/Örnek Ticaret/ÖT/g' | awk -v n="${2:-300}" '{print substr($0,1,n)}'
