"""kb1c (cari kâhini bakımı 43) — TAM mutasyon taraması, parçalı (yalnız TZ=UTC koşulur; girdi §2).

Kullanım: python3 -I -B kb1c-tam-mutasyon.py <model.py> <senaryolar klasörü> <uretici.py> <parça no (1..N)> <N>

Mutantlar (MUTASYONLAR, numara sırası) N parçaya dönüşümlü bölünür; bu koşu yalnız kendi parçasını tarar.
(1) Koşucunun kip kuralıyla (kos.mjs eşlemesi — okunup KOŞULMADI): geçersiz senaryo → 2.4.4; dil destekofis-cari/3 → 2.5.0, 2.4.9, 2.4.6, 2.4.5;
    öbür /1 /2 → 2.5.0, 2.4.4. Önce elle senaryolar, sonra öz testin rastgele kümeleri (s1 1–8 × 60, ux18 1–3 × 60, m2 1–3 × 120, c5c 1–5 × 120,
    m28 1–5 × 120, k40 1–20 × 60). İlk yakalayan (senaryo, kip) yazılır.
(2) Bu yolla YAKALANMAYAN mutantta bakım 41'in TAMAMLAYICI taraması: her senaryo × BEŞ kip (2.4.4, 2.4.5, 2.4.6, 2.4.9, 2.5.0).
TAP: 'ok' = (1) ya da (2) yakaladı; 'not ok' = hiçbiri yakalamadı (YAKALANMADI — öz testin SUSMA listesi / BİLİNEN ile ayrıca karşılaştırılır).
"""
import importlib.util
import json
import os
import subprocess
import sys

BES = ("2.4.4", "2.4.5", "2.4.6", "2.4.9", "2.5.0")
RASTGELE = [("s1", t, 60) for t in range(1, 9)] + [("ux18", t, 60) for t in (1, 2, 3)] + [("m2", t, 120) for t in (1, 2, 3)] \
    + [("c5c", t, 120) for t in range(1, 6)] + [("m28", t, 120) for t in range(1, 6)] + [("k40", t, 60) for t in range(1, 21)]


def main(argv):
    spec = importlib.util.spec_from_file_location("kb1b_model", argv[1])
    M = importlib.util.module_from_spec(spec)
    sys.modules["kb1b_model"] = M
    spec.loader.exec_module(M)
    parca, toplam = int(argv[4]), int(argv[5])
    sen = []
    for ad in sorted(os.listdir(argv[2])):
        if ad.endswith(".json"):
            with open(os.path.join(argv[2], ad), encoding="utf-8") as f:
                sen.append((ad, json.load(f)))
    for tur, t, n in RASTGELE:
        r = subprocess.run([sys.executable, "-I", "-B", argv[3], "--tur", tur, "--tohum", str(t), "--islem", str(n)], capture_output=True, check=True)
        sen.append(("rastgele-%s-%d" % (tur, t), json.loads(r.stdout)))

    def kipler(s):
        if M.gecersiz_245(s):
            return ["2.4.4"]
        if s.get("dil") == "destekofis-cari/3":
            return ["2.5.0", "2.4.9", "2.4.6", "2.4.5"]
        return ["2.5.0", "2.4.4"]

    taban = {}

    def tab(i, kip):
        if (i, kip) not in taban:
            try:
                taban[(i, kip)] = M.Model(sen[i][1], 0, kip).kos()["denetimler"]
            except BaseException as e:  # noqa: BLE001 — tabanı çöken (senaryo, kip) mutant denetiminde atlanır, sayılır
                taban[(i, kip)] = ("ÇÖKTÜ", repr(e))
        return taban[(i, kip)]

    def tara(n, kip_fn):
        for i, (ad, s) in enumerate(sen):
            for kip in kip_fn(s):
                t = tab(i, kip)
                if isinstance(t, tuple):
                    continue
                if M._mutant_farkli(s, n, kip, t):
                    return ad, kip
        return None

    hepsi = sorted(int(k) for k in M.MUTASYONLAR)
    benim = [n for j, n in enumerate(hepsi) if j % toplam == parca - 1]
    print("TZ=%s · model %s · parça %d / %d · %d mutant (toplam %d) · %d senaryo (elle + rastgele)" % (os.environ.get("TZ", "?"), argv[1], parca, toplam, len(benim), len(hepsi), len(sen)))
    yak = kac = tamam = 0
    for j, n in enumerate(benim, 1):
        ad = M.MUTASYONLAR[n]
        y = tara(n, kipler)
        if y:
            yak += 1
            print("ok %d - mutant %d YAKALANDI (%s [%s]) — %s" % (j, n, y[0], y[1], ad))
            continue
        y = tara(n, lambda s: BES)
        if y:
            tamam += 1
            print("ok %d - mutant %d YAKALANDI yalnız TAMAMLAYICI taramada (%s [%s]) — %s" % (j, n, y[0], y[1], ad))
        else:
            kac += 1
            print("not ok %d - mutant %d YAKALANMADI (her senaryo × beş kip) — %s" % (j, n, ad))
    cok = sum(1 for v in taban.values() if isinstance(v, tuple))
    print("# tabanı çöken (senaryo, kip): %d" % cok)
    print("1..%d" % len(benim))
    print("# tests %d" % len(benim))
    print("# pass %d" % (yak + tamam))
    print("# fail %d" % kac)
    print("# yakalanan (koşucu kipleri) %d · yalnız tamamlayıcı taramada %d · yakalanmayan %d" % (yak, tamam, kac))
    return 1 if kac else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
