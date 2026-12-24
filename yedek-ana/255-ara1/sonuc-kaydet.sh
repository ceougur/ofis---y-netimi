#!/bin/bash
# sonuc-kaydet.sh <kayıt adı> <metin dosyası>: gelen test sonucunu 2.5.5 iş listesinin sonuna yazar, commit eder ve gönderir (sessiz bekleme; metin dosyadan, kabuk açmaz — ders 56)
set -u; AD=$1; M=$2; T=$(date -u +%H:%M); L=/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md
AD="$AD" M="$M" T="$T" L="$L" python3 -I - <<'PY' || exit 1
import os
m=" ".join(open(os.environ["M"],encoding="utf-8").read().split()); L=os.environ["L"]; t=open(L,encoding="utf-8").read().rstrip("\n")
open(L,"w",encoding="utf-8").write(t+f"\n- BM-255-{os.environ['AD']} ({os.environ['T']} UTC 24.12.2026): {m}\n")
PY
cd /home/user/ofis---y-netimi && bash /root/destek-ortam/ana-yedek/yedek-ana/d3/son3/belge-commit.sh "2.5.5: test sonucu kaydı ($AD)" docs/devir/2.5.5-IS-LISTESI.md | tail -2
