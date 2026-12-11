#!/usr/bin/env python3
"""Cari sürücü eşlemesi (kseml): YAPIM-ASAMASI.json kayıtlarını paketine ayırır (yalnız `paket` / `not`; değerlere dokunmaz).

Kullanım: python3 -I etiketle.py <YAPIM-ASAMASI.json> [--yeni-etiketler]
  Varsayılan: yalnız sürücüde (kos.mjs YAPIM_PAKETLER) VAR OLAN etiketler yazılır. Etiketi listede olmayan paketin kayıtları
  "AYRIŞTIRILMADI" kalır, `not` alanına "ÖNERİLEN PAKET: <ad> — <dayanak>" yazılır (BAŞ MİMAR KARARI GEREKİYOR: etiket eklenmeli).
  --yeni-etiketler: ana oturum kos.mjs YAPIM_PAKETLER'e "Değersiz sınırı tur 2", "Kilit paketi", "Cari kâhini 34" ve
  "Mahsup Et sınırı (soru)" etiketlerini ekledikten SONRA — önerilen paketler doğrudan `paket`e yazılır.
Ayrım kuralı (karar kaynakları raporda, docs/devir/2.5.1-DEVAM/kseml-rapor.md §4):
  - Ödeme Hatırlatma alıcı işlevi (kural metninde S-C5C / §43 Y31-) ve SK-56 / 57 / 58 / 59 + S260 (yeni kart sınırı küçük turu) senaryoları
    d38 M14 / d40 Q8 / d63 / d64 / d65 / d68 → "Ç5-C" (Ödeme Hatırlatma tek kod turu; etiket VAR).
  - d66 (madde 28 + S-T4-1 kilit sınırı) Ödeme Hatırlatma dışı kayıtları ve d71 SK carisi (S255 + kilit; kilitsiz varyantta fark yok) → Kilit paketi.
  - d69 (S-DKM2-2) → Değersiz sınırı tur 2 (t251-m2t2 kodunda d69 292/292).
  - d71 M carisi (Mahsup Et MF1 ↔ MA reddi ve türevleri) → KULLANICIYA SORULMALI (Mahsup Et sınırı).
  - d72 xta (SK-63 = C — kâhin bakımı 34 SUSACAK) → Cari kâhini 34.
  - d71 IK carisi (S234 kart küçülmesi; v2.5.0'da da aynı) → "Ç7b" (üreticinin kendi etiketi; §36 Y24-) — raporda BAŞ MİMAR'a.
"""
import json
import re
import sys

yol = sys.argv[1]
YENI = "--yeni-etiketler" in sys.argv
d = json.load(open(yol, encoding="utf8"))
VAR = set(d["paketler"])

def oneri(x):
    s, a, k = x["senaryo"], x["anahtar"], x.get("kural") or ""
    hat = bool(re.search(r"S-C5C|§43 Y31-", k)) or ":hatirlatma:" in a
    if s.startswith("d69-"):
        return "Değersiz sınırı tur 2", "S-DKM2-2 = A; t251-m2t2 kodunda d69 292/292 (kseml-m2t2-d69)"
    if s.startswith("d72-"):
        return "Cari kâhini 34", "SK-63 = C (BAŞ MİMAR KARARI 28.11 02:17) — kâhin bakımı 34 SUSACAK; program değişmez"
    if s.startswith("d71-"):
        m = re.match(r"(?:k\d+:(?:cari|kart|fatura|hareket|takvim|vadeTakip|projeksiyon)(?::(?:fatura|hareket))?:|adim:)([A-Za-z0-9]+)", a)
        ad = m.group(1) if m else ""
        if ad in ("SK", "SKF", "SKF2", "KSK"):
            return "Kilit paketi", "S255 + kilit sınırı (Y33-6 (a), Y32-4 (e), S-T4-1); kilitsiz varyantta fark yok (kseml-v71)"
        if ad in ("KIK", "IK", "IKF", "IKI"):
            return "Ç7b", "S234 kart küçülmesi (§36 Y24-); kilitsiz varyantta ve v2.5.0'da da aynı (kseml-v71, kseml-v71-v250) — BAŞ MİMAR"
        return "Mahsup Et sınırı (soru)", "Mahsup Et MF1 ↔ MA programda 409 'açık tutarını (0,00 TL) aşamaz' — bağsız tahsilatla kapanmış faturaya Mahsup; KULLANICIYA SORULMALI (ders 43)"
    if s.startswith("d66-") and not hat:
        return "Kilit paketi", "madde 28 + S-T4-1 kilit sınırı; t251-kilit-tur1 kodunda bu kayıtların çoğu kapanıyor (kseml-kilit1-d66)"
    if hat or s[:3] in ("d38", "d40", "d63", "d64", "d65", "d68"):
        return "Ç5-C", "Ödeme Hatırlatma tek kod turu (S-C5C, SK-56 / 57 / 58, SK-59 = A, S260 = A yeni kart sınırı küçük turu)"
    return None, None

say = {}
for x in d["kayitlar"]:
    p, neden = oneri(x)
    if p is None:
        continue
    if p in VAR or YENI:
        x["paket"] = p
        x["not"] = f"kseml ayrımı: {neden}"
    else:
        x["paket"] = "AYRIŞTIRILMADI"
        x["not"] = f"ÖNERİLEN PAKET: {p} — {neden} (etiket kos.mjs YAPIM_PAKETLER'de yok: BAŞ MİMAR KARARI GEREKİYOR)"
    say[x["paket"] + ("" if x["paket"] != "AYRIŞTIRILMADI" else f" → {p}")] = say.get(x["paket"] + ("" if x["paket"] != "AYRIŞTIRILMADI" else f" → {p}"), 0) + 1
kalan = [x for x in d["kayitlar"] if x["paket"] == "AYRIŞTIRILMADI" and not str(x.get("not", "")).startswith("ÖNERİLEN PAKET")]
open(yol, "w", encoding="utf8").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(json.dumps({"kayit": len(d["kayitlar"]), "dagilim": dict(sorted(say.items())), "onerisiz_ayristirilmadi": len(kalan)}, ensure_ascii=False, indent=1))
