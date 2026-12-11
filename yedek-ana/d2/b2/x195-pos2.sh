#!/bin/bash
# x195: s195a / s195b (KC-39, S-KTAPOS-2 = A — bankaya geçmemiş KAYIT POS'unun yeni yıla taşınması) senaryolarının
# GEÇİCİ kopyası; tek fark: P2 (kayıt POS 600 TL, 01.12.2026, valör 20.01.2027) POS1 yerine POS2'den.
# Neden: program aynı POS'a aynı tarihe tek oran (valör) kaydı kabul eder (pos-rate-exists); senaryo aynı gün POS1'den
# iki farklı valörlü işlem kurduğu için sürücü ikinci oranı yazamadı (uyarı "aynı gün ikinci oran yazılamaz"), P2 programda
# 19 günde bankaya geçti → yol programda hiç denenmedi. Bu koşu yalnız o yolu kâhin ↔ program karşılaştırır.
# Kâhinin klasörüne YAZILMAZ: sürücü + kâhin ayrı kökte (git archive t252-b2), program kökü B2 (--program).
# Kullanım: bash x195-pos2.sh   (ana oturum; çıktı /root/destek-ortam/ana-yk/x195-kok/cikti)
cd /root/destek-ortam/ana-yk || exit 1
K=/root/destek-ortam/ana-yk/x195-kok
[ -e "$K" ] && { echo "x195-kok zaten var: $K"; exit 1; }
mkdir -p "$K" || exit 1
git -C /root/destek-ortam/ana-yk/b2 archive t252-b2 test/bagimsiz/muhasebe test/bagimsiz/muhasebe-surucu package.json | tar -x -C "$K" || exit 1
python3 -I - "$K" <<'EOF' || exit 1
import json, os, sys
K = sys.argv[1]
KH = os.path.join(K, "test", "bagimsiz", "muhasebe")
sys.path.insert(0, KH)
import uret_beklenen as UB
SEN = os.path.join(KH, "senaryolar")
for eski, yeni in (("s195a-b19-kayit-stok-pos-devirli", "x195a-pos2-devirli"), ("s195b-b19-kayit-stok-pos-devirsiz", "x195b-pos2-devirsiz")):
    s = json.load(open(os.path.join(SEN, eski + ".json"), encoding="utf-8"))
    n = 0
    for o in s["olaylar"]:
        if o.get("id") == "P2":
            assert o["pos"] == "POS1" and o["tarih"] == "2026-12-01" and o["valor"] == "2027-01-20", o
            o["pos"] = "POS2"; n += 1
    assert n == 1, n
    assert "POS2" not in s["poslar"], s["poslar"]
    s["poslar"]["POS2"] = {"ad": "Ziraat POS 2", "banka": s["poslar"]["POS1"]["banka"]}
    s["ad"] = yeni
    s["aciklama"] = "GEÇİCİ (ana oturum, x195): " + s.get("aciklama", "") + " — P2 POS2'den (aynı gün tek oran)."
    json.dump(s, open(os.path.join(SEN, yeni + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    b = UB.beklenen(s)
    json.dump(b, open(os.path.join(SEN, "beklenen", yeni + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("yazıldı", yeni)
EOF
cd "$K" || exit 1
HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs \
  --senaryo x195 --program /root/destek-ortam/ana-yk/b2 --cikti "$K/cikti" --veri "$K/veri" --paralel 2 > "$K/kos.log" 2>&1
echo "çıkış $?" >> "$K/kos.log"
tail -25 "$K/kos.log"
