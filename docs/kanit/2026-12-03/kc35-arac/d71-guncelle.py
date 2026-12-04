"""kc35: d71'in IK bölümü (S234 yolunda kilit — iade kilitten SONRA, asıl fatura kilitli dönemde) S-KLDK-2 = A ile (KARARLAR §47 Y35-13). ELLE hesap (kâhin koşulmadan):
IKF 900 (01.12) Mevcut Borç kartı KIK 900 / 3 taksit (ilk vade 01.02.2027) içine alır; 10.12 bağsız tahsilat 300 → taksit 1; kilit 31.12; 10.01 iade 300 (adet 1) asıl IKF'ye bağlı:
küçülme YOK (kart 900 kalır), IKF'nin L itibarıyla açığı 0 → iade bağsız gibi en eski açık borca: taksit 2 (01.03) → kart kalan 300 (taksit 3), Ödenen 300 (iade ödenen sayılmaz — S158 A),
taksit ödenenleri 300 / 0 / 0; bakiye 900 − 300 − 300 = 300; gecikmiş 0 (bugün 15.01, ilk vade 01.02). k2 (kilit kaldırıldı): Y35-13 (b) — cari IK tanımsız: kart Ödenen / Kalan, taksit
ödenenleri ve gecikmiş SUS; bakiye ve kart toplamı yazılır. k3 (kilit yeniden 31.12): k1 ile aynı. Y24-9 (iv) susması (S234 küçülmesi) artık yok."""
import json
import sys

p = sys.argv[1]
ham = open(p, encoding="utf-8").read()
d = json.loads(ham)
son_nl = ham.endswith("\n")
assert json.dumps(d, ensure_ascii=False, indent=1) + ("\n" if son_nl else "") == ham, "biçim farklı"
E = d["elleBeklenen"]
for k in ("k1", "k2", "k3"):
    E["%s:kart:KIK:toplam" % k] = 90000
    E["%s:cari:IK:bakiye" % k] = 30000
for k in ("k1", "k3"):
    E["%s:kart:KIK:odenen" % k] = 30000
    E["%s:kart:KIK:kalan" % k] = 30000
    E["%s:cari:IK:gecikmis" % k] = 0
    for i, v in ((1, 30000), (2, 0), (3, 0)):
        E["%s:kart:KIK:taksit%d:odenen" % (k, i)] = v
for a in ("k2:kart:KIK:odenen", "k2:kart:KIK:kalan", "k2:cari:IK:gecikmis"):
    E.pop(a)
yok = [x for x in d["elleYok"] if not (x.startswith("k1:kart:KIK:taksit") or x.startswith("k3:kart:KIK:taksit"))]
yok += ["k2:kart:KIK:odenen", "k2:kart:KIK:kalan", "k2:cari:IK:gecikmis"]
d["elleYok"] = yok
d["elleBelirsiz"] = [x for x in d["elleBelirsiz"] if x != ["kart KIK taksit satırları yazılmadı", "Y24-9 (iv)"]] + [["k2", "cari IK", "S-KLDK-2"]]
d["aciklama"] += (" 2.5.2 bakım 35 (§47 Y35-13; S-KLDK-2 = A): IK'nin iadesi kilitten sonra kilitli dönemdeki faturaya bağlı — kart küçülmez (900), iade bağsız gibi taksit 2'yi kapatır;"
                  " kilit kaldırılınca (k2) cari IK SUS.")
d["dayanak"] += "; §47 Y35-13"
open(p, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=1) + ("\n" if son_nl else ""))
