"""kc35: d72'ye Y35-11 (SK-63 = C) susması — aktar özetinin beş anahtarı elleYok, belirsiz satırı (ELLE; kâhin koşulmadan)."""
import json
import sys

p = sys.argv[1]
ham = open(p, encoding="utf-8").read()
d = json.loads(ham)
assert json.dumps(d, ensure_ascii=False, indent=1) + "\n" == ham or json.dumps(d, ensure_ascii=False, indent=1) == ham, "biçim farklı"
son_nl = ham.endswith("\n")
d["aciklama"] += " 2.5.2 bakım 35 (§47 Y35-11; SK-63 = C): Tablodan Aktar kartı SK-63 sınıfında → `xta` özetinin beş anahtarı (olusan, tasinanAdet, tasinanTutar, kapsanan, atlanan) SUS; durum ok."
d["dayanak"] += "; §47 Y35-11"
d["elleBeklenen"]["adim:xta:durum"] = "ok"
d["elleYok"] += ["adim:xta:%s" % a for a in ("olusan", "tasinanAdet", "tasinanTutar", "kapsanan", "atlanan")]
d["elleBelirsiz"].append(["xta", "aktar özeti"])
open(p, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=1) + ("\n" if son_nl else ""))
