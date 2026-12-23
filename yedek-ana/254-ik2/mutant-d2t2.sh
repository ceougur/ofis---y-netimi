#!/bin/bash
# D2 ikinci tur mutantları: d2t2-eski ağacında (düzeltilmiş dosyalar kopyalanır, tek satır bozulur).
A=/root/destek-ortam/ana-yk/d2t2-eski; Y=/root/destek-ortam/ana-yk/d1t2-254; T=test/d2-yenile-iadeli-fatura-254.test.mjs; O=/root/destek-ortam/254-hazirlik/d1t2/gece/mutant-d2t2.txt
export YER_BEKLE=7000 ONCELIK=4 SURE=600 TZ=Europe/Istanbul
: > $O
for m in iptalli-belge silinmis-cek duran-cek-da ileti-ad ileti-tutar; do
  cp $Y/server/lib/devir/{renew,iletiler}.mjs $A/server/lib/devir/ && cp $Y/$T $A/test/ && python3 -I - "$A" "$m" <<'PY' || exit 1
import io,sys
A,m=sys.argv[1:]
R=A+"/server/lib/devir/renew.mjs"; I=A+"/server/lib/devir/iletiler.mjs"
D={
"iptalli-belge":(R,"""  invoices: " AND status <> 'cancelled'",\n""",""),
"silinmis-cek":(R,"""  cheque_events: " AND EXISTS (SELECT 1 FROM cheques c WHERE c.id = cheque_id AND COALESCE(c.deleted_at, '') = '')",\n""",""),
"duran-cek-da":(R,"""AND COALESCE(c.deleted_at, '') = '')",""","""AND COALESCE(c.deleted_at, '') <> '')","""),
"ileti-ad":(I,"""ilk.tablo === "cheque_events" ? "çek / senet" : """,""),
"ileti-tutar":(I,"""["invoices", "cheque_events"].includes(ilk?.tablo) && !row.bagliMinor""","""["invoices"].includes(ilk?.tablo) && !row.bagliMinor"""),
}
p,a,b=D[m]; s=io.open(p,encoding="utf-8").read(); assert s.count(a)==1,(m,s.count(a)); io.open(p,"w",encoding="utf-8").write(s.replace(a,b))
PY
  bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh $A d2t2-m-$m $T >> $O 2>&1
done
git -C $A checkout -q -- server test; echo BİTTİ >> $O
