#!/bin/bash
# Kullanım: kars1.sh <kod kökü> <program.json> <çıktı fark.json> — tek senaryonun karşılaştırması (kos.mjs'nin satır 85 çağrısı)
KOK="$1"; PRG="$2"; OUT="$3"
AD=$(basename "$PRG" | sed 's/\.program\.json.*//')
K="$KOK/test/bagimsiz/muhasebe/senaryolar"
python3 -I "$KOK/test/bagimsiz/muhasebe-surucu/karsilastir.py" --kok "$KOK" --senaryo "$K/$AD.json" --program "$PRG" --beklenen "$K/beklenen/$AD.json" --cikti "$OUT" --dal A --siniflama "$KOK/test/bagimsiz/muhasebe-surucu/siniflama.json"
