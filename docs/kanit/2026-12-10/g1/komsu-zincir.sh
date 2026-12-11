#!/bin/bash
# komsu-zincir.sh <KOD> <TZ> <onek> <liste-adlari...> — parçaları sırayla koşar
KOD="$1"; Z="$2"; ONEK="$3"; shift 3
for P in "$@"; do bash /root/destek-ortam/g1/bin/komsu.sh "$KOD" "$Z" "$ONEK-$P" /root/destek-ortam/g1/out/komsu/komsu-parca-$P.txt; done
