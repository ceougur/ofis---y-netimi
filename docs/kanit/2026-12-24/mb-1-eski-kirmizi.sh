#!/bin/bash
# yeni senaryolar + testler, ESKİ model.py (t255-taban) + YALNIZ okuma raporu `kdv_ozeti` (kural değil; eski kodda rapor adı yok — kırmızının nedeni kural olsun diye)
Y=/root/destek-ortam/mb-1/eski-yeni-test; A=/home/user/ofis---y-netimi/.claude/worktrees/agent-a9346bb34fb5cc999/test/bagimsiz/muhasebe
mkdir -p $Y && cp $A/senaryolar_elle.py $A/test_model.py $A/uretici.py $A/uret_beklenen.py $Y/ && cp /root/destek-ortam/mb-1/eski/test/bagimsiz/muhasebe/model.py $Y/ && cd $Y || exit 9
python3 -I - <<'PY' || exit 9
p="model.py"; s=open(p,encoding="utf-8").read(); e='        elif r == "donem_toplamlari":'
assert s.count(e)==1
s=s.replace(e,'''        elif r == "kdv_ozeti":
            haric = {f.id for f in d.fisler if f.tur == "kdv_mahsup" or (f.tur == "ters" and f.ek.get("kdv"))}
            et = kdv_etiketleri(d, "9999-12-31", haric)
            x = {"ay": o["ay"], "hesaplanan": -et.get(("391", o["ay"]), 0), "indirilecek": et.get(("191", o["ay"]), 0)}
'''+e); open(p,"w",encoding="utf-8").write(s)
PY
exec python3 -I test_model.py -v -k _b23_ -k BakimB23 -k s07 -k s121 -k s129 -k s44 -k s58 -k s69 -k s119 -k s127 -k s30 -k s90
