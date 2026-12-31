import sys
f=sys.argv[1]+'/server/lib/bank/doubtful-vat.mjs'; s=open(f,encoding='utf8').read()
a='    const shift = shifted.length ? shiftEffect(party, all, shifted) : "";\n'
assert s.count(a)==1
s=s.replace(a,'''    // Kayıt alındıktan sonra yazılmış borç kaydın borçları arasına girmişse (vadesi daha erken) ve oranlar farklıysa hangi borcun kaydın kendi borcu olduğu sıradan çıkmaz.
    const bornAt = recordsIn(party).find(row => row.id === recordId)?.at || "";
    if (!carried && debts.some(debt => debt.at > bornAt) && shiftEffect(party, all, []) === "rate") return closed0("inserted");
'''+a)
open(f,'w',encoding='utf8').write(s)
