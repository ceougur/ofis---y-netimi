#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 34: G3 dökümünün sınıflaması — her DEĞİŞEN / KALKAN / YENİ / ETİKET / BELİRSİZ satırı karar numarasına bağlanır; bağlanamayan = BEKLENMEYEN.
  python3 -I docs/kanit/2026-11-28/kc34-arac/g3-sinif.py <g3 dökümü.txt> [--dogrulanmis <g3-neden çıktısı.json>]
Sınıflar (KARARLARA göre G3 koşusundan ÖNCE yazıldı — §46 kural başına yorum tablosu):
  S-M2T2-1 = A (Y34-1): d69 B8 — SK-62 SUS → RET (b8i adımı, B8 carisinin anahtarları; belirsiz kaydı kalkar).
  S-M2T2-2 = A (Y34-2): d69 B12 — SK-61 SUS → RET (b12e adımı, B12 carisinin anahtarları; belirsiz kaydı kalkar).
  S-KSEML-1 = A (Y34-4): d71 M — Mahsup Et (mm) RET; M carisinin kalemleri (MF1 / MF3 / MA / mb) ve göstergeleri.
  SK-63 = C (Y34-5): d72 — yalnız belirsiz metni.
  (S-DKM2T3-1 = A ve S-T4-1-K-İ = A eski senaryolarda beklenmiyor — çıkarsa BEKLENMEYEN sayılır ve elle incelenir.)
  İLK G3 koşusundan SONRA eklendi (açıkça): rastgele s1 tohum 2 / 3 / 5 / 7 / 10'da S-DKM2T3-1 = A çıktı (Değersiz'li caride elle Borç silme RET); bu senaryoların satırları yalnız g3-neden.py'nin neden
  ayrımıyla (eski kâhin, reddedilen adım ve ona başvuran geri yükleme çıkarılınca yeni kâhinle bayt bayt aynı) sınıflanır (`--dogrulanmis`). İlk koşuda ayrıca anahtar ayrıştırması hatalıydı (ilk ":"de kesiyordu).
"""
import json
import re
import sys

SATIR = re.compile(r"^  (YENİ|DEĞİŞEN|KALKAN|ETİKET) (\S+) (\S+?)(?=: |$)")  # anahtarın kendisi ":" içerir — ayırıcı ": " (ilk koşudaki ayrıştırma hatası düzeltildi)


def sinif(senaryo, anahtar):
    seg = set(anahtar.split(":"))
    if senaryo == "d69-c5c-dkm2-2-degersiz-iptal-iade":
        if seg & {"b8i", "B8", "FB8", "b-b8", "t-b8", "b8t"}:  # B8 carisinin kalem adları (ilk koşuda eksikti — sınıf aynı, açıkça)
            return "S-M2T2-1 = A (§46 Y34-1) — d69 B8 SK-62 SUS → RET"
        if seg & {"b12e", "B12", "FB12", "b-b12", "t-b12"}:
            return "S-M2T2-2 = A (§46 Y34-2) — d69 B12 SK-61 SUS → RET"
    if senaryo == "d71-c5c-mahsup-kilit-komsular" and seg & {"mm", "M", "MF1", "MF3", "MA", "mb"}:
        return "S-KSEML-1 = A (§46 Y34-4) — d71 M Mahsup Et RET"
    return None


def main(argv):
    say, beklenmeyen = {}, []
    dogrulanmis = set()
    if "--dogrulanmis" in argv:
        # g3-neden.py: eski kâhin, yeni kâhinin S-DKM2T3-1 ile reddettiği adımlar (ve onlara başvuranlar) çıkarılınca yeni kâhinle bayt bayt aynı olan rastgele senaryolar
        dogrulanmis = set(json.load(open(argv[argv.index("--dogrulanmis") + 1], encoding="utf-8"))["dogrulanan"])
    for satir in open(argv[1], encoding="utf-8").read().splitlines():
        m = re.match(r"^  BELİRSİZ farkı (\S+)$", satir)
        if m:
            ad = {"d69-c5c-dkm2-2-degersiz-iptal-iade": "S-M2T2-1 / S-M2T2-2 = A (§46) — d69 belirsiz kaydı (SK-61 / SK-62 susması kalktı)",
                  "d71-c5c-mahsup-kilit-komsular": "S-KSEML-1 = A (§46 Y34-4) — d71 belirsiz (M carisi)",
                  "d72-c5c-sk63-tablodan-aktar-karti": "SK-63 = C (§46 Y34-5) — d72 belirsiz metni"}.get(m.group(1))
            if ad:
                say[ad] = say.get(ad, 0) + 1
            else:
                beklenmeyen.append(satir)
            continue
        m = SATIR.match(satir)
        if not m:
            continue
        ad = sinif(m.group(2), m.group(3))
        if ad is None and m.group(2) in dogrulanmis:
            ad = "S-DKM2T3-1 = A (§46 Y34-3) — rastgele s1: Değersiz'li caride eksiye götüren elle Borç silme RET ve sonuçları (g3-neden.py ile doğrulandı)"
        if ad:
            say[ad] = say.get(ad, 0) + 1
        else:
            beklenmeyen.append(satir)
    for ad, n in say.items():
        print("  %s: %d" % (ad, n))
    for s in beklenmeyen:
        print("  BEKLENMEYEN:", s)
    print("sınıflanan %d · BEKLENMEYEN %d" % (sum(say.values()), len(beklenmeyen)))
    print("# tests 1")
    print("# pass %d" % (1 if not beklenmeyen else 0))
    print("# fail %d" % (1 if beklenmeyen else 0))
    return 0 if not beklenmeyen else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
